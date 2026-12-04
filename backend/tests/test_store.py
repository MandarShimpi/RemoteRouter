import asyncio
from datetime import timedelta

from app.models import JobsSnapshot, SourceStatus, utcnow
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
