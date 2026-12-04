import asyncio
from datetime import timedelta

from app.models import JobsSnapshot, SourceStatus, utcnow
from app.sources.base import SourceFetchMetrics
from app.store import JobStore
from tests.conftest import make_snapshot


class OkAdapter:
    def __init__(self, jobs, name="Ok"):
        self.jobs = jobs
        self.name = name

    async def fetch(self, client):
        return self.jobs


class FailingAdapter:
    def __init__(self, name="Boom", message="boom"):
        self.name = name
        self.message = message

    async def fetch(self, client):
        raise RuntimeError(self.message)


class MetricsAdapter:
    def __init__(self, jobs, name, fetched_count=None):
        self.jobs = jobs
        self.name = name
        self.last_metrics = SourceFetchMetrics(
            fetched_count=fetched_count if fetched_count is not None else len(jobs),
            retained_count=len(jobs),
        )

    async def fetch(self, client):
        return self.jobs


class CountingAdapter:
    def __init__(self, jobs):
        self.jobs = jobs
        self.name = "Counting"
        self.calls = 0

    async def fetch(self, client):
        self.calls += 1
        await asyncio.sleep(0.01)  # make concurrent callers overlap
        return self.jobs


async def test_one_failing_source_does_not_cancel_others(settings, sample_job):
    store = JobStore(settings, [FailingAdapter(), OkAdapter([sample_job])])

    snapshot = await store.refresh()

    statuses = {status.source: status for status in snapshot.sources}
    assert statuses["Boom"].ok is False
    assert "boom" in (statuses["Boom"].error or "")
    assert statuses["Ok"].ok is True
    assert [job.id for job in snapshot.jobs] == [sample_job.id]
    assert snapshot.stale is False


async def test_all_sources_failing_keeps_last_good_jobs(settings, sample_job):
    previous = make_snapshot([sample_job])
    store = JobStore(settings, [FailingAdapter(name="Jobicy")])
    store._snapshot = previous

    snapshot = await store.refresh(force=True)

    assert snapshot.stale is True
    assert [job.id for job in snapshot.jobs] == [sample_job.id]
    assert snapshot.sources[0].ok is False
    assert snapshot.sources[0].stale is True
    assert snapshot.sources[0].last_success_at == previous.sources[0].last_success_at


async def test_cache_returns_snapshot_until_expired(settings, sample_job):
    store = JobStore(settings, [])
    store._snapshot = make_snapshot([sample_job])

    first = await store.get_snapshot()
    second = await store.get_snapshot()

    assert first is second


async def test_force_refresh_bypasses_cache(settings, sample_job):
    adapter = CountingAdapter([sample_job])
    store = JobStore(settings, [adapter])
    await store.get_snapshot()

    refreshed = await store.get_snapshot(force=True)

    assert adapter.calls == 2
    assert [job.id for job in refreshed.jobs] == [sample_job.id]
    assert refreshed.fetched_at >= sample_job.fetched_at


async def test_concurrent_get_snapshot_refreshes_only_once(settings, sample_job):
    adapter = CountingAdapter([sample_job])
    store = JobStore(settings, [adapter])

    snapshots = await asyncio.gather(*(store.get_snapshot() for _ in range(6)))

    # Every caller sees the stale cache before the lock, but the post-lock
    # freshness check prevents five redundant sequential fetches.
    assert adapter.calls == 1
    assert all(snapshot is snapshots[0] for snapshot in snapshots)


async def test_concurrent_get_snapshot_with_expired_cache_refreshes_once(
    settings, sample_job
):
    adapter = CountingAdapter([sample_job])
    store = JobStore(settings, [adapter])
    expired = make_snapshot([sample_job])
    expired.fetched_at = utcnow() - timedelta(seconds=settings.cache_ttl_seconds + 10)
    store._snapshot = expired

    snapshots = await asyncio.gather(*(store.get_snapshot() for _ in range(4)))

    assert adapter.calls == 1
    assert all(snapshot is snapshots[0] for snapshot in snapshots)
    assert snapshots[0].fetched_at > expired.fetched_at


async def test_failed_source_retains_only_its_own_previous_jobs(settings, sample_job):
    remoteok_job = sample_job.model_copy(
        update={
            "id": "remoteok:1",
            "source": "RemoteOK",
            "source_url": "https://remoteok.com/remote-jobs/1",
        }
    )
    old_jobicy_success = utcnow() - timedelta(hours=3)
    old_remoteok_success = utcnow() - timedelta(hours=2)
    previous = JobsSnapshot(
        jobs=[sample_job, remoteok_job],
        sources=[
            SourceStatus(
                source="Jobicy",
                ok=True,
                job_count=1,
                fetched_at=old_jobicy_success,
                last_success_at=old_jobicy_success,
            ),
            SourceStatus(
                source="RemoteOK",
                ok=True,
                job_count=1,
                fetched_at=old_remoteok_success,
                last_success_at=old_remoteok_success,
            ),
        ],
        fetched_at=old_jobicy_success,
    )
    # Jobicy succeeds with zero jobs; RemoteOK fails and keeps its old listing.
    store = JobStore(
        settings,
        [OkAdapter([], name="Jobicy"), FailingAdapter(name="RemoteOK")],
    )
    store._snapshot = previous

    snapshot = await store.refresh(force=True)

    assert [job.id for job in snapshot.jobs] == [remoteok_job.id]
    statuses = {status.source: status for status in snapshot.sources}
    assert statuses["Jobicy"].ok is True
    assert statuses["Jobicy"].job_count == 0
    assert statuses["Jobicy"].stale is False
    assert statuses["RemoteOK"].ok is False
    assert statuses["RemoteOK"].stale is True
    assert statuses["RemoteOK"].job_count == 1
    assert statuses["RemoteOK"].last_success_at == old_remoteok_success
    assert snapshot.stale is True
    assert snapshot.fetched_at > previous.fetched_at


async def test_failed_source_without_previous_data_is_not_stale(settings):
    store = JobStore(settings, [FailingAdapter(name="UncachedSource")])

    snapshot = await store.refresh()

    assert snapshot.jobs == []
    status = snapshot.sources[0]
    assert status.ok is False
    assert status.stale is False
    assert status.job_count == 0
    assert status.last_success_at is None
    assert snapshot.stale is False


async def test_store_deduplicates_across_sources(settings, sample_job):
    duplicate = sample_job.model_copy(
        update={
            "id": "remoteok:same",
            "source": "RemoteOK",
            "source_url": "https://remoteok.com/remote-jobs/same",
            "apply_url": "https://remoteok.com/remote-jobs/same",
        }
    )
    store = JobStore(
        settings,
        [
            MetricsAdapter([sample_job], "Jobicy"),
            MetricsAdapter([duplicate], "RemoteOK"),
        ],
    )

    snapshot = await store.refresh()

    assert len(snapshot.jobs) == 1
    assert snapshot.duplicates_removed == 1
    assert {ref.source for ref in snapshot.jobs[0].also_sources} == {"Jobicy", "RemoteOK"}


async def test_store_reports_source_observability(settings, sample_job):
    success = MetricsAdapter([sample_job], "Jobicy", fetched_count=20)
    failure = FailingAdapter(name="RemoteOK")
    store = JobStore(settings, [success, failure])

    snapshot = await store.refresh()

    statuses = {status.source: status for status in snapshot.sources}
    assert statuses["Jobicy"].fetched_count == 20
    assert statuses["Jobicy"].retained_count == 1
    assert statuses["Jobicy"].duration_ms is not None
    assert statuses["Jobicy"].last_success_at is not None
    assert statuses["RemoteOK"].ok is False
    assert "boom" in (statuses["RemoteOK"].error or "")
    assert statuses["RemoteOK"].duration_ms is not None


async def test_four_sources_partial_failure_keeps_only_failed_source_stale(settings, sample_job):
    jobs = {
        "Jobicy": sample_job,
        "RemoteOK": sample_job.model_copy(update={"id": "remoteok:1", "source": "RemoteOK", "source_url": "https://remoteok.com/1", "title": "RemoteOK Backend Engineer", "company": "RemoteOK Co"}),
        "We Work Remotely": sample_job.model_copy(update={"id": "wwr:1", "source": "We Work Remotely", "source_url": "https://weworkremotely.com/1", "title": "WWR Frontend Engineer", "company": "WWR Co"}),
        "Arbeitnow": sample_job.model_copy(update={"id": "arbeitnow:1", "source": "Arbeitnow", "source_url": "https://arbeitnow.com/1", "title": "Arbeitnow Data Engineer", "company": "Arbeitnow Co"}),
    }
    previous = JobsSnapshot(
        jobs=list(jobs.values()),
        sources=[
            SourceStatus(source=name, ok=True, job_count=1, fetched_at=utcnow())
            for name in jobs
        ],
        fetched_at=utcnow(),
    )
    store = JobStore(
        settings,
        [
            MetricsAdapter([jobs["Jobicy"]], "Jobicy"),
            FailingAdapter(name="RemoteOK"),
            MetricsAdapter([jobs["We Work Remotely"]], "We Work Remotely"),
            MetricsAdapter([jobs["Arbeitnow"]], "Arbeitnow"),
        ],
    )
    store._snapshot = previous

    snapshot = await store.refresh(force=True)

    statuses = {status.source: status for status in snapshot.sources}
    assert statuses["RemoteOK"].ok is False
    assert statuses["RemoteOK"].stale is True
    assert statuses["RemoteOK"].last_success_at is not None
    assert all(statuses[name].ok for name in ("Jobicy", "We Work Remotely", "Arbeitnow"))
    assert not any(statuses[name].stale for name in ("Jobicy", "We Work Remotely", "Arbeitnow"))
    assert any(job.id == "remoteok:1" for job in snapshot.jobs)
    assert snapshot.stale is True
