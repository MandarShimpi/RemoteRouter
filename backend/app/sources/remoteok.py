"""RemoteOK public JSON API adapter (no API key).

RemoteOK returns an array whose first element is a legal notice, not a job.
Its tags are inconsistent, so they are kept as source tags only and never used
as a category or experience claim.
"""

from __future__ import annotations

import hashlib
import logging

import httpx

from app.config import Settings
from app.models import Job, Salary, utcnow
from app.pipeline.normalize import (
    clean_text,
    html_to_text,
    is_expired,
    is_valid_http_url,
    parse_datetime,
)
from app.pipeline.relevance import is_technology_relevant
from app.sources.base import SourceFetchMetrics, fetch_json_with_retry

logger = logging.getLogger(__name__)

# RemoteOK asks for normal browser-style requests and discourages frequent polls.
BROWSER_UA = "Mozilla/5.0 (compatible; RemoteRouter/0.1; +job discovery)"


def _salary(raw: dict) -> Salary | None:
    try:
        minimum = float(raw.get("salary_min") or 0)
        maximum = float(raw.get("salary_max") or 0)
    except (TypeError, ValueError):
        return None
    if not minimum and not maximum:
        return None
    return Salary(min=minimum or None, max=maximum or None)


class RemoteOKAdapter:
    name = "RemoteOK"

    def __init__(self, settings: Settings):
        self.settings = settings
        self.last_metrics = SourceFetchMetrics()

    def _normalize(self, raw: dict, *, fetched_at) -> Job | None:
        title = clean_text(raw.get("position") or raw.get("title"))
        company = clean_text(raw.get("company"))
        source_url = clean_text(raw.get("url") or raw.get("apply_url"))
        if not title or not company or not is_valid_http_url(source_url):
            logger.warning("Rejected RemoteOK record id=%s (missing required field)", raw.get("id"))
            return None

        source_id = clean_text(raw.get("id"))
        job_id = f"remoteok:{source_id}" if source_id else (
            "remoteok:" + hashlib.sha1(source_url.encode("utf-8")).hexdigest()[:16]
        )
        apply_url = clean_text(raw.get("apply_url")) or source_url
        if not is_valid_http_url(apply_url):
            apply_url = source_url
        tags = [tag for tag in (clean_text(value) for value in raw.get("tags") or []) if tag]

        return Job(
            id=job_id,
            source=self.name,
            source_id=source_id or None,
            source_url=source_url,
            apply_url=apply_url,
            title=title,
            company=company,
            location=clean_text(raw.get("location")) or None,
            remote=True,  # RemoteOK is a remote-only board
            category="Other Technology",  # Phase 3 will do fine-grained categorization
            experience=None,
            job_type=None,
            source_tags=tags,
            description_text=html_to_text(raw.get("description")),
            posted_at=parse_datetime(raw.get("date")) or parse_datetime(raw.get("epoch")),
            expires_at=None,
            salary=_salary(raw),
            fetched_at=fetched_at,
        )

    async def fetch(self, client: httpx.AsyncClient) -> list[Job]:
        data = await fetch_json_with_retry(
            client,
            self.settings.remoteok_api_url,
            settings=self.settings,
            expected_type=list,
            extra_headers={"User-Agent": BROWSER_UA},
        )

        jobs: list[Job] = []
        seen: set[str] = set()
        fetched_count = 0
        rejected = 0
        for raw in data:
            if not isinstance(raw, dict):
                continue
            if "legal" in raw or "apiVersion" in raw:
                continue  # legal notice / metadata, not a listing
            fetched_count += 1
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
            "RemoteOK adapter kept %s/%s listings (%s rejected by relevance)",
            len(jobs), fetched_count, rejected,
        )
        return jobs
