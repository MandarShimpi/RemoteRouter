"""We Work Remotely RSS adapter.

The feed exposes company in the title prefix ("Company: Role"), plus custom
region/category/type/expires_at elements. All original listing URLs are kept.
"""

from __future__ import annotations

import hashlib
import logging

import feedparser
import httpx

from app.config import Settings
from app.models import Job, utcnow
from app.pipeline.normalize import (
    clean_text,
    html_to_text,
    is_expired,
    is_valid_http_url,
    parse_datetime,
)
from app.pipeline.relevance import is_technology_relevant
from app.sources.base import AdapterError, SourceFetchMetrics, fetch_text_with_retry

logger = logging.getLogger(__name__)


class WWRAdapter:
    name = "We Work Remotely"

    def __init__(self, settings: Settings):
        self.settings = settings
        self.last_metrics = SourceFetchMetrics()

    def _normalize(self, entry, *, fetched_at) -> Job | None:
        raw_title = clean_text(entry.get("title"))
        company, separator, role = raw_title.partition(":")
        company = clean_text(company)
        title = clean_text(role) if separator else ""
        source_url = clean_text(entry.get("link") or entry.get("guid"))
        if not company or not title or not is_valid_http_url(source_url):
            logger.warning("Rejected WWR entry without company/title/link: %s", raw_title[:80])
            return None

        job_id = "wwr:" + hashlib.sha1(source_url.encode("utf-8")).hexdigest()[:16]
        from app.pipeline.normalize import map_source_category

        return Job(
            id=job_id,
            source=self.name,
            source_id=clean_text(entry.get("guid")) or job_id,
            source_url=source_url,
            apply_url=source_url,  # WWR link is the original listing
            title=title,
            company=company,
            location=clean_text(entry.get("region")) or None,
            remote=True,
            category=map_source_category(entry.get("category")),
            experience=None,
            job_type=clean_text(entry.get("type")) or None,
            source_tags=[],
            description_text=html_to_text(entry.get("description") or entry.get("summary")),
            posted_at=parse_datetime(entry.get("published") or entry.get("pubDate")),
            expires_at=parse_datetime(entry.get("expires_at")),
            fetched_at=fetched_at,
        )

    async def fetch(self, client: httpx.AsyncClient) -> list[Job]:
        text = await fetch_text_with_retry(
            client, self.settings.wwr_rss_url, settings=self.settings
        )
        if not text.strip():
            raise AdapterError("empty RSS response")
        if "<rss" not in text.lower() and "<feed" not in text.lower():
            raise AdapterError("invalid RSS feed: missing rss/feed root")

        feed = feedparser.parse(text)
        if feed.bozo and not feed.entries:
            raise AdapterError(f"invalid RSS feed: {getattr(feed, 'bozo_exception', 'parse error')}")

        jobs: list[Job] = []
        seen: set[str] = set()
        fetched_count = 0
        rejected = 0
        for entry in feed.entries:
            fetched_count += 1
            job = self._normalize(entry, fetched_at=utcnow())
            if job is None or job.id in seen:
                continue
            if not is_technology_relevant(job.title, job.description_text, job.source_tags):
                rejected += 1
                continue
            if is_expired(job):
                rejected += 1
                continue
            seen.add(job.id)
            jobs.append(job)

        self.last_metrics = SourceFetchMetrics(
            fetched_count=fetched_count, retained_count=len(jobs)
        )
        logger.info(
            "WWR adapter kept %s/%s entries (%s rejected by relevance)",
            len(jobs), fetched_count, rejected,
        )
        return jobs