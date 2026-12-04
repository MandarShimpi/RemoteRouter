"""Arbeitnow public JSON API adapter.

Arbeitnow mixes remote and on-site listings: only records with remote=true are
accepted. Timestamps are Unix seconds, and missing fields stay unknown.
"""

from __future__ import annotations

import hashlib
import logging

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
from app.sources.base import AdapterError, SourceFetchMetrics, fetch_json_with_retry

logger = logging.getLogger(__name__)


class ArbeitnowAdapter:
    name = "Arbeitnow"

    def __init__(self, settings: Settings):
        self.settings = settings
        self.last_metrics = SourceFetchMetrics()

    def _normalize(self, raw: dict, *, fetched_at) -> Job | None:
        title = clean_text(raw.get("title"))
        company = clean_text(raw.get("company_name"))
        source_url = clean_text(raw.get("url"))
        if not title or not company or not is_valid_http_url(source_url):
            logger.warning("Rejected Arbeitnow record slug=%s (missing required field)", raw.get("slug"))
            return None

        slug = clean_text(raw.get("slug"))
        job_id = f"arbeitnow:{slug}" if slug else (
            "arbeitnow:" + hashlib.sha1(source_url.encode("utf-8")).hexdigest()[:16]
        )
        tags = [tag for tag in (clean_text(value) for value in raw.get("tags") or []) if tag]
        job_types = [value for value in (clean_text(t) for t in raw.get("job_types") or []) if value]

        return Job(
            id=job_id,
            source=self.name,
            source_id=slug or None,
            source_url=source_url,
            apply_url=source_url,
            title=title,
            company=company,
            location=clean_text(raw.get("location")) or None,
            remote=True,
            category="Other Technology",  # Phase 3 categorization
            experience=None,
            job_type=job_types[0] if job_types else None,
            source_tags=tags,
            description_text=html_to_text(raw.get("description")),
            posted_at=parse_datetime(raw.get("created_at")),
            expires_at=parse_datetime(raw.get("expiry_date") or raw.get("expires_at")),
            fetched_at=fetched_at,
        )

    async def fetch(self, client: httpx.AsyncClient) -> list[Job]:
        data = await fetch_json_with_retry(
            client, self.settings.arbeitnow_api_url, settings=self.settings
        )
        if "data" not in data or not isinstance(data["data"], list):
            raise AdapterError("Arbeitnow response has no data array")

        jobs: list[Job] = []
        seen: set[str] = set()
        fetched_count = 0
        rejected = 0
        for raw in data["data"]:
            if not isinstance(raw, dict):
                continue
            fetched_count += 1
            if raw.get("remote") is not True:
                rejected += 1
                continue  # on-site/hybrid roles are out of scope
            job = self._normalize(raw, fetched_at=utcnow())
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
            "Arbeitnow adapter kept %s/%s listings (%s rejected: non-remote/irrelevant)",
            len(jobs), fetched_count, rejected,
        )
        return jobs
