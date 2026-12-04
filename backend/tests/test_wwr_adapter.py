from dataclasses import replace

import httpx
import pytest
import respx

from app.sources.base import AdapterError
from app.sources.wwr import WWRAdapter

URL = "https://weworkremotely.com/remote-jobs.rss"


def rss_item(title: str, link: str, expires: str = "Sun, 03 Jan 2027 18:00:00 +0000") -> str:
    return f"""
    <item>
      <title>{title}</title>
      <link>{link}</link>
      <guid>{link}</guid>
      <pubDate>Fri, 04 Dec 2026 17:00:00 +0000</pubDate>
      <expires_at>{expires}</expires_at>
      <category>Full-Stack Programming</category>
      <region>USA Only</region>
      <type>Full-Time</type>
      <description>&lt;p&gt;Python and Kubernetes engineer&lt;/p&gt;</description>
    </item>"""


def rss_with(*items: str) -> str:
    return '<?xml version="1.0"?><rss version="2.0"><channel>' + "".join(items) + "</channel></rss>"


@respx.mock
async def test_wwr_fixture(settings, wwr_xml):
    respx.get(URL).mock(return_value=httpx.Response(200, text=wwr_xml, headers={"Content-Type": "application/rss+xml"}))

    async with httpx.AsyncClient() as client:
        jobs = await WWRAdapter(settings).fetch(client)

    # The fixture holds 5 technology roles and 1 sales role.
    assert len(jobs) == 5
    engineer = next(job for job in jobs if job.title == "Data Platform Engineer")
    assert engineer.company == "Climavision"
    assert engineer.location == "USA Only"
    assert engineer.job_type == "Full-Time"
    assert engineer.category == "Full-stack Development"
    assert engineer.source_url.startswith("https://weworkremotely.com/remote-jobs/")
    assert engineer.apply_url == engineer.source_url
    assert engineer.posted_at is not None and engineer.posted_at.tzinfo is not None
    assert engineer.expires_at is not None and engineer.expires_at.tzinfo is not None
    assert "Python" in engineer.description_text
    assert "Kubernetes" in engineer.description_text
    assert engineer.source == "We Work Remotely"

    anywhere = next(job for job in jobs if job.title == "Senior .NET Developer")
    assert anywhere.company == "Lemon.io"
    assert anywhere.location == "Anywhere in the World"


@respx.mock
async def test_wwr_empty_feed(settings):
    respx.get(URL).mock(return_value=httpx.Response(200, text=rss_with()))

    async with httpx.AsyncClient() as client:
        assert await WWRAdapter(settings).fetch(client) == []


@respx.mock
async def test_wwr_malformed_feed(settings):
    respx.get(URL).mock(return_value=httpx.Response(200, text="<html>not rss</html>"))

    async with httpx.AsyncClient() as client:
        with pytest.raises(AdapterError, match="invalid RSS"):
            await WWRAdapter(settings).fetch(client)


@respx.mock
async def test_wwr_empty_response(settings):
    respx.get(URL).mock(return_value=httpx.Response(200, text=""))

    async with httpx.AsyncClient() as client:
        with pytest.raises(AdapterError, match="empty RSS response"):
            await WWRAdapter(settings).fetch(client)


@respx.mock
async def test_wwr_http_error(settings):
    no_retry = replace(settings, max_retries=0)
    respx.get(URL).mock(return_value=httpx.Response(500))

    async with httpx.AsyncClient() as client:
        with pytest.raises(AdapterError, match="HTTP 500"):
            await WWRAdapter(no_retry).fetch(client)


@respx.mock
async def test_wwr_rejects_missing_company_and_expired(settings):
    xml = rss_with(
        rss_item("Software Engineer with No Company", "https://weworkremotely.com/a"),
        rss_item("Expired: Backend Engineer", "https://weworkremotely.com/b", expires="Sun, 01 Jan 2023 00:00:00 +0000"),
    )
    respx.get(URL).mock(return_value=httpx.Response(200, text=xml))

    async with httpx.AsyncClient() as client:
        jobs = await WWRAdapter(settings).fetch(client)

    assert jobs == []


@respx.mock
async def test_wwr_deduplicates_repeated_links(settings):
    item = rss_item("Localize: Software Engineer", "https://weworkremotely.com/same")
    respx.get(URL).mock(return_value=httpx.Response(200, text=rss_with(item, item)))

    adapter = WWRAdapter(settings)
    async with httpx.AsyncClient() as client:
        jobs = await adapter.fetch(client)

    assert len(jobs) == 1
    assert adapter.last_metrics.fetched_count == 2
    assert adapter.last_metrics.retained_count == 1
