from app.models import utcnow
from app.store import JobStore
from tests.conftest import StubStore, make_snapshot


class OkAdapter:
    name = "Ok"

    def __init__(self, jobs):
        self.jobs = jobs

    async def fetch(self, client):
        return self.jobs


class BoomAdapter:
    name = "Boom"

    async def fetch(self, client):
        raise RuntimeError("boom")


async def test_one_failing_source_does_not_cancel_others(settings, sample_job):
    store = JobStore(settings, [BoomAdapter(), OkAdapter([sample_job])])

    snapshot = await store.refresh()

    statuses = {status.source: status for status in snapshot.sources}
    assert statuses["Boom"].ok is False
    assert "boom" in (statuses["Boom"].error or "")
    assert statuses["Ok"].ok is True
    assert [job.id for job in snapshot.jobs] == [sample_job.id]
    assert snapshot.stale is False


async def test_all_sources_failing_keeps_last_good_jobs(settings, sample_job):
    store = JobStore(settings, [BoomAdapter()])
    store._snapshot = make_snapshot([sample_job])

    snapshot = await store.refresh()

    assert snapshot.stale is True
    assert [job.id for job in snapshot.jobs] == [sample_job.id]
    assert snapshot.sources[0].ok is False


async def test_cache_returns_snapshot_until_expired(settings, sample_job):
    store = JobStore(settings, [])
    store._snapshot = make_snapshot([sample_job])

    first = await store.get_snapshot()
    second = await store.get_snapshot()

    assert first is second


async def test_force_refresh_bypasses_cache(settings, sample_job):
    store = JobStore(settings, [OkAdapter([sample_job])])
    await store.refresh()

    refreshed = await store.get_snapshot(force=True)

    assert refreshed is not None
    assert [job.id for job in refreshed.jobs] == [sample_job.id]
    assert refreshed.fetched_at >= sample_job.fetched_at
