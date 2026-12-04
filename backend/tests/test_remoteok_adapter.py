import copy
from dataclasses import replace

import httpx
import pytest
import respx

from app.sources.base import AdapterError
from app.sources.remoteok import RemoteOKAdapter

URL = "https://remoteok.com/api"


@respx.mock
async def test_remoteok_fixture(settings, remoteok_payload):
    route = respx.get(URL).mock(return_value=httpx.Response(200, json=remoteok_payload))

    adapter = RemoteOKAdapter(settings)
    async with httpx.AsyncClient() as client:
        jobs = await adapter.fetch(client)

    assert route.called
    # One legal notice + 5 listings; 3 are genuine technology roles.
    assert len(jobs) == 3
    assert {job.id for job in jobs} == {
        "remoteok:1138515",
        "remoteok:1138500",
        "remoteok:1138498",
    }
    assert all(job.source == "RemoteOK" for job in jobs)
    assert all(job.apply_url == job.source_url for job in jobs)
    scientist = next(job for job in jobs if job.id == "remoteok:1138515")
    assert scientist.title == "Applied Scientist"
    assert scientist.company == "ONE"
    assert scientist.posted_at is not None
    assert scientist.source_tags == ["programming"]
    assert scientist.extracted_skills == []

    assert adapter.last_metrics.fetched_count == 5
    assert adapter.last_metrics.retained_count == 3


@respx.mock
async def test_remoteok_empty_feed(settings):
    respx.get(URL).mock(return_value=httpx.Response(200, json=[]))

    async with httpx.AsyncClient() as client:
        assert await RemoteOKAdapter(settings).fetch(client) == []


@respx.mock
async def test_remoteok_malformed_json(settings):
    respx.get(URL).mock(return_value=httpx.Response(200, text="not json"))

    async with httpx.AsyncClient() as client:
        with pytest.raises(AdapterError, match="invalid JSON"):
            await RemoteOKAdapter(settings).fetch(client)


@respx.mock
async def test_remoteok_http_error(settings):
    no_retry = replace(settings, max_retries=0)
    respx.get(URL).mock(return_value=httpx.Response(503))

    async with httpx.AsyncClient() as client:
        with pytest.raises(AdapterError, match="HTTP 503"):
            await RemoteOKAdapter(no_retry).fetch(client)


@respx.mock
async def test_remoteok_timeout_is_isolated(settings):
    no_retry = replace(settings, max_retries=0)
    respx.get(URL).mock(side_effect=httpx.ReadTimeout("timed out"))

    async with httpx.AsyncClient() as client:
        with pytest.raises(AdapterError, match="request failed"):
            await RemoteOKAdapter(no_retry).fetch(client)


@respx.mock
async def test_remoteok_ignores_inconsistent_tags_for_title(settings, remoteok_payload):
    payload = copy.deepcopy(remoteok_payload)
    for row in payload[1:]:
        if row.get("position") == "Applied Scientist":
            row["tags"] = ["sales", "marketing"]
    respx.get(URL).mock(return_value=httpx.Response(200, json=payload))

    async with httpx.AsyncClient() as client:
        jobs = await RemoteOKAdapter(settings).fetch(client)

    scientist = next(job for job in jobs if job.id == "remoteok:1138515")
    assert scientist.source_tags == ["sales", "marketing"]
    assert scientist.category == "Other Technology"  # tags are not a category claim
