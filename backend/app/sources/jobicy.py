"""Jobicy public Jobs API adapter (no API key required)."""

from __future__ import annotations

import asyncio
import logging
from typing import Any

import httpx

from app.config import Settings
from app.models import Job, utcnow
from app.pipeline.normalize import is_expired, normalize_jobicy
from app.pipeline.relevance import is_technology_relevant
from app.sources.base import AdapterError, SourceFetchMetrics, fetch_json_with_retry

logger = logging.getLogger(__name__)


class JobicyAdapter:
    name = "Jobicy"

    def __init__(self, settings: Settings):
        self.settings = settings
        self.last_metrics = SourceFetchMetrics()

    async def fetch(self, client: httpx.AsyncClient) -> list[Job]:
        jobs: list[Job] = []
        seen: set[str] = set()
        rejected = 0
        fetched_count = 0
        cursor: str | None = None
        max_pages = max(1, self.settings.jobicy_max_pages)
        count = min(max(1, self.settings.jobicy_count), 100)

        for page in range(max_pages):
            params: dict[str, Any] = {
                "count": count,
                "industry": self.settings.jobicy_industries,
            }
            if cursor:
                params["cursor"] = cursor

            data = await fetch_json_with_retry(
                client, self.settings.jobicy_api_url, params=params, settings=self.settings
            )
            if data.get("success") is False:
                raise AdapterError(str(data.get("error") or "Jobicy API returned an error"))

            fetched_at = utcnow()
            for raw in data.get("jobs") or []:
                if not isinstance(raw, dict):
                    continue
                fetched_count += 1
                job = normalize_jobicy(raw, fetched_at=fetched_at)
                if job is None or job.id in seen:
                    continue
                if not is_technology_relevant(job.title, job.description_text, job.source_tags):
                    rejected += 1
                    logger.info("Filtered non-technology listing: %s", job.title[:100])
                    continue
                if is_expired(job):
                    rejected += 1
                    logger.info("Filtered expired Jobicy listing: %s", job.title[:100])
                    continue
                seen.add(job.id)
                jobs.append(job)

            cursor = data.get("nextCursor")
            if not cursor or not data.get("hasMore", False):
                break
            if page < max_pages - 1:
                # Jobicy asks integrations to space out cursor requests.
                await asyncio.sleep(self.settings.page_delay_seconds)

        self.last_metrics = SourceFetchMetrics(
            fetched_count=fetched_count, retained_count=len(jobs)
        )
        logger.info(
            "Jobicy adapter returned %s technology jobs from %s page(s) (%s rejected)",
            len(jobs),
            page + 1,
            rejected,
        )
        return jobs
