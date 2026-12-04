import copy
from dataclasses import replace

import httpx
import pytest
import respx

from app.sources.base import AdapterError
from app.sources.arbeitnow import ArbeitnowAdapter

URL = "https://www.arbeitnow.com/api/job-board-api"


@respx.mock
async def test_arbeitnow_fixture(settings, arbeitnow_payload):
    respx.get(URL).mock(return_value=httpx.Response(200, json=arbeitnow_payload))

    async with httpx.AsyncClient() as client:
        jobs = await ArbeitnowAdapter(settings).fetch(client)

    assert len(jobs) == 5  # 5 remote technology roles + 1 on-site role
    scientist = next(job for job in jobs if job.id == "arbeitnow:remote-staff-data-scientist-306690")
    assert scientist.title == "Staff Data Scientist"
    assert scientist.company == "Duck Duck Go"
    assert scientist.remote is True
    assert scientist.job_type == "Full Time"
    assert scientist.posted_at is not None
    assert scientist.posted_at.year == 2026
    assert scientist.location == "Remote"
    assert scientist.source_url.startswith("https://www.arbeitnow.com/")
    assert scientist.apply_url == scientist.source_url
    assert scientist.source_tags == ["Data Science"]
    assert scientist.salary is None  # salary is not provided; do not invent it

    assert not any(job.title == "Intern - AI Financial Advisory (m/w/d)" for job in jobs)


@respx.mock
async def test_arbeitnow_empty_data(settings):
    respx.get(URL).mock(return_value=httpx.Response(200, json={"data": []}))

    async with httpx.AsyncClient() as client:
        assert await ArbeitnowAdapter(settings).fetch(client) == []


@respx.mock
async def test_arbeitnow_malformed_payload(settings):
    respx.get(URL).mock(return_value=httpx.Response(200, json={"jobs": []}))

    async with httpx.AsyncClient() as client:
        with pytest.raises(AdapterError, match="no data array"):
            await ArbeitnowAdapter(settings).fetch(client)


@respx.mock
async def test_arbeitnow_http_error_and_timeout(settings):
    no_retry = replace(settings, max_retries=0)

    respx.get(URL).mock(side_effect=httpx.Response(404))
    async with httpx.AsyncClient() as client:
        with pytest.raises(AdapterError, match="HTTP 404"):
            await ArbeitnowAdapter(no_retry).fetch(client)

    respx.reset()
    respx.get(URL).mock(side_effect=httpx.ReadTimeout("slow"))
    async with httpx.AsyncClient() as client:
        with pytest.raises(AdapterError, match="request failed"):
            await ArbeitnowAdapter(no_retry).fetch(client)


@respx.mock
async def test_arbeitnow_rejects_missing_fields_and_expired(settings, arbeitnow_payload):
    payload = copy.deepcopy(arbeitnow_payload)
    payload["data"] = [
        {"slug": "no-title", "company_name": "X", "url": "https://www.arbeitnow.com/x", "remote": True},
        {
            "slug": "expired",
            "title": "Senior Backend Engineer",
            "company_name": "Y",
            "url": "https://www.arbeitnow.com/expired",
            "remote": True,
            "created_at": 1735689600,
            "expiry_date": 1735776000,  # 2025-01-02, in the past
        },
    ]
    respx.get(URL).mock(return_value=httpx.Response(200, json=payload))

    async with httpx.AsyncClient() as client:
        jobs = await ArbeitnowAdapter(settings).fetch(client)

    assert jobs == []


@respx.mock
async def test_arbeitnow_all_non_remote(settings, arbeitnow_payload):
    payload = copy.deepcopy(arbeitnow_payload)
    for row in payload["data"]:
        row["remote"] = False
    respx.get(URL).mock(return_value=httpx.Response(200, json=payload))

    async with httpx.AsyncClient() as client:
        jobs = await ArbeitnowAdapter(settings).fetch(client)

    assert jobs == []
