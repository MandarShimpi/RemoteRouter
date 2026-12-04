import copy
from dataclasses import replace
from datetime import datetime, timedelta, timezone
from email.utils import format_datetime

import httpx
import pytest
import respx

from app.sources.base import AdapterError
from app.sources.jobicy import JobicyAdapter

URL = "https://jobicy.com/api/jobs"


@respx.mock
async def test_fetch_normalizes_real_fixture(settings, jobicy_payload):
    route = respx.get(URL).mock(return_value=httpx.Response(200, json=jobicy_payload))

    async with httpx.AsyncClient() as client:
        jobs = await JobicyAdapter(settings).fetch(client)

    assert route.called
    # The fixture contains 2 brand-design records; only 3 listings are tech.
    assert len(jobs) == 3
    assert not any("designer" in job.title.casefold() for job in jobs)
    job = next(job for job in jobs if job.id == "jobicy:167406")
    assert job.title == "Staff AI Engineer - Grafana AI/ML | United Kingdom | Remote"
    assert job.company == "Grafana Labs"
    assert job.category == "Other Technology"  # ambiguous Software Engineering taxonomy
    assert job.experience == "Senior"
    assert job.salary is not None and job.salary.currency == "GBP"
    assert job.description_text and "<p>" not in job.description_text
    assert job.apply_url == job.source_url


@respx.mock
async def test_invalid_records_are_rejected(settings, jobicy_payload):
    payload = copy.deepcopy(jobicy_payload)
    payload["jobs"] = [
        {"id": 1, "jobTitle": "", "companyName": "X", "url": "https://jobicy.com/jobs/1"},
        {"id": 2, "jobTitle": "Dev", "companyName": "Y", "url": "javascript:alert(1)"},
        {
            "id": 3,
            "jobTitle": "Backend Engineer",
            "companyName": "Z",
            "url": "https://jobicy.com/jobs/3",
            "pubDate": "2026-12-04T10:00:00+00:00",
        },
    ]
    respx.get(URL).mock(return_value=httpx.Response(200, json=payload))

    async with httpx.AsyncClient() as client:
        jobs = await JobicyAdapter(settings).fetch(client)

    assert [job.id for job in jobs] == ["jobicy:3"]


@respx.mock
async def test_retries_on_429_with_retry_after(settings, jobicy_payload):
    retry_settings = replace(settings, max_retries=1)
    route = respx.get(URL).mock(
        side_effect=[
            httpx.Response(429, headers={"Retry-After": "0"}),
            httpx.Response(200, json=jobicy_payload),
        ]
    )

    async with httpx.AsyncClient() as client:
        jobs = await JobicyAdapter(retry_settings).fetch(client)

    assert route.call_count == 2
    assert len(jobs) == 3


@respx.mock
async def test_retries_on_429_with_http_date(settings, jobicy_payload):
    retry_settings = replace(settings, max_retries=1)
    past = format_datetime(datetime.now(timezone.utc) - timedelta(seconds=10), usegmt=True)
    route = respx.get(URL).mock(
        side_effect=[
            httpx.Response(429, headers={"Retry-After": past}),
            httpx.Response(200, json=jobicy_payload),
        ]
    )

    async with httpx.AsyncClient() as client:
        jobs = await JobicyAdapter(retry_settings).fetch(client)

    assert route.call_count == 2
    assert len(jobs) == 3


@respx.mock
async def test_cursor_pagination(settings, jobicy_payload):
    paginated = replace(settings, jobicy_max_pages=2)
    first_page = copy.deepcopy(jobicy_payload)
    first_page["hasMore"] = True
    first_page["nextCursor"] = "next-page"

    second_page = copy.deepcopy(jobicy_payload)
    second_page["jobs"] = [
        {
            "id": 999999,
            "jobTitle": "Staff Python Engineer",
            "companyName": "Example",
            "url": "https://jobicy.com/jobs/999999",
            "jobIndustry": ["Software Engineering"],
            "pubDate": "2026-12-04T09:00:00+00:00",
        }
    ]
    second_page["hasMore"] = False
    second_page["nextCursor"] = None

    route = respx.get(URL).mock(
        side_effect=[
            httpx.Response(200, json=first_page),
            httpx.Response(200, json=second_page),
        ]
    )

    async with httpx.AsyncClient() as client:
        jobs = await JobicyAdapter(paginated).fetch(client)

    assert route.call_count == 2
    assert route.calls[1].request.url.params.get("cursor") == "next-page"
    assert len(jobs) == 4
    assert any(job.id == "jobicy:999999" for job in jobs)


@respx.mock
async def test_invalid_json_raises_adapter_error(settings):
    respx.get(URL).mock(return_value=httpx.Response(200, text="<html>oops</html>"))

    async with httpx.AsyncClient() as client:
        with pytest.raises(AdapterError, match="invalid JSON"):
            await JobicyAdapter(settings).fetch(client)


@respx.mock
async def test_api_error_payload_raises_adapter_error(settings):
    respx.get(URL).mock(return_value=httpx.Response(200, json={"success": False, "error": "bad filter"}))

    async with httpx.AsyncClient() as client:
        with pytest.raises(AdapterError, match="bad filter"):
            await JobicyAdapter(settings).fetch(client)
