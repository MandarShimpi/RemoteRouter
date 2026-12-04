import pytest
from httpx import ASGITransport, AsyncClient

from app.main import app
from tests.conftest import StubStore, make_snapshot


@pytest.fixture
async def client(sample_job):
    app.state.store = StubStore(make_snapshot([sample_job]))
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        yield client


async def test_health(client):
    response = await client.get("/api/health")

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["jobs_cached"] == 1
    assert body["embeddings"] is False


async def test_list_jobs(client, sample_job):
    response = await client.get("/api/jobs")

    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 1
    assert body["count"] == 1
    assert body["jobs"][0]["id"] == sample_job.id
    assert body["jobs"][0]["source"] == "Jobicy"
    assert body["sources"][0]["source"] == "Jobicy"
    assert body["stale"] is False


async def test_filter_and_pagination(client, sample_job):
    assert (await client.get("/api/jobs", params={"source": "jobicy"})).json()["total"] == 1
    assert (await client.get("/api/jobs", params={"source": "nope"})).json()["total"] == 0
    assert (await client.get("/api/jobs", params={"category": "Other Technology"})).json()["total"] == 1
    assert (await client.get("/api/jobs", params={"category": "Backend Development"})).json()["total"] == 0

    paged = (await client.get("/api/jobs", params={"offset": 1, "limit": 5})).json()
    assert paged["count"] == 0
    assert paged["total"] == 1
    assert paged["offset"] == 1


async def test_invalid_query_parameters(client):
    response = await client.get("/api/jobs", params={"limit": 0})
    assert response.status_code == 422


async def test_stale_flag_is_exposed(client, sample_job):
    app.state.store = StubStore(make_snapshot([sample_job], stale=True))
    response = await client.get("/api/jobs")
    assert response.status_code == 200
    assert response.json()["stale"] is True
