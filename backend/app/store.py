"""Thread-safe in-memory cache of normalized jobs (Phase 1: no embeddings)."""

from __future__ import annotations

import asyncio
import logging
from collections import defaultdict
from time import perf_counter
from typing import Iterable

import httpx

from app.config import Settings
from app.models import Job, JobsSnapshot, SourceResult, SourceStatus, utcnow
from app.pipeline.dedupe import dedupe_jobs
from app.sources.base import SourceAdapter, SourceFetchMetrics

logger = logging.getLogger(__name__)


class JobStore:
    def __init__(self, settings: Settings, adapters: Iterable[SourceAdapter]):
        self.settings = settings
        self.adapters = list(adapters)
        self._snapshot: JobsSnapshot | None = None
        self._lock = asyncio.Lock()

    @property
    def snapshot(self) -> JobsSnapshot | None:
        return self._snapshot

    def _is_fresh(self) -> bool:
        if self._snapshot is None:
            return False
        age = (utcnow() - self._snapshot.fetched_at).total_seconds()
        return age < self.settings.cache_ttl_seconds

    async def _safe_fetch(self, adapter: SourceAdapter, client: httpx.AsyncClient) -> SourceResult:
        started = perf_counter()
        try:
            jobs = await adapter.fetch(client)
        except Exception as exc:  # one bad source must not cancel the others
            logger.exception("Source %s failed", adapter.name)
            return SourceResult(
                source=adapter.name,
                status=SourceStatus(
                    source=adapter.name,
                    ok=False,
                    error=f"{type(exc).__name__}: {exc}",
                    fetched_at=utcnow(),
                    duration_ms=int((perf_counter() - started) * 1000),
                ),
            )

        metrics: SourceFetchMetrics | None = getattr(adapter, "last_metrics", None)
        fetched_count = metrics.fetched_count if metrics else len(jobs)
        return SourceResult(
            source=adapter.name,
            jobs=jobs,
            status=SourceStatus(
                source=adapter.name,
                ok=True,
                job_count=len(jobs),
                fetched_at=utcnow(),
                fetched_count=fetched_count,
                retained_count=len(jobs),
                duration_ms=int((perf_counter() - started) * 1000),
            ),
        )

    async def refresh(self, *, force: bool = False) -> JobsSnapshot:
        async with self._lock:
            # The freshness check must be repeated after acquiring the lock:
            # concurrent callers may have refreshed while we were waiting.
            if not force and self._is_fresh():
                return self._snapshot  # type: ignore[return-value]

            timeout = httpx.Timeout(
                connect=self.settings.connect_timeout,
                read=self.settings.read_timeout,
                write=10.0,
                pool=10.0,
            )
            async with httpx.AsyncClient(timeout=timeout) as client:
                refresh_started = perf_counter()
                gathered = await asyncio.gather(
                    *(
                        self._safe_fetch(adapter, client)
                        for adapter in self.adapters
                    ),
                    return_exceptions=True,
                )
                total_duration_ms = int((perf_counter() - refresh_started) * 1000)

            results: list[SourceResult] = []
            for item in gathered:
                if isinstance(item, BaseException):
                    logger.error("Unexpected adapter task failure: %s", item)
                    results.append(
                        SourceResult(
                            source="unknown",
                            status=SourceStatus(
                                source="unknown",
                                ok=False,
                                error=f"{type(item).__name__}: {item}",
                                fetched_at=utcnow(),
                                duration_ms=total_duration_ms,
                            ),
                        )
                    )
                else:
                    results.append(item)

            previous = self._snapshot
            previous_jobs: dict[str, list[Job]] = defaultdict(list)
            previous_statuses: dict[str, SourceStatus] = {}
            if previous is not None:
                for job in previous.jobs:
                    previous_jobs[job.source].append(job)
                for status in previous.sources:
                    previous_statuses[status.source] = status

            jobs: list[Job] = []
            statuses: list[SourceStatus] = []
            for result in results:
                status = result.status
                if status.ok:
                    jobs.extend(result.jobs)
                    status.last_success_at = status.fetched_at
                else:
                    # Retain this source's last good listings instead of dropping
                    # them; keep its status honest about being stale.
                    retained = previous_jobs.get(result.source, [])
                    if retained:
                        jobs.extend(retained)
                        status.stale = True
                        status.job_count = len(retained)
                        status.retained_count = len(retained)
                    else:
                        status.job_count = 0
                        status.retained_count = 0
                    old = previous_statuses.get(result.source)
                    if old is not None:
                        status.last_success_at = old.last_success_at or (
                            old.fetched_at if old.ok else None
                        )
                statuses.append(status)

            unique_jobs, duplicates_removed = dedupe_jobs(jobs)
            snapshot = JobsSnapshot(
                jobs=unique_jobs,
                sources=statuses,
                fetched_at=utcnow(),
                stale=any(status.stale for status in statuses),
                duplicates_removed=duplicates_removed,
            )

            self._snapshot = snapshot
            logger.info(
                "Snapshot refreshed: %s unique jobs (%s duplicates merged), "
                "%s/%s sources ok, %s stale source(s)",
                len(snapshot.jobs),
                duplicates_removed,
                sum(status.ok for status in statuses),
                len(statuses),
                sum(status.stale for status in statuses),
            )
            return snapshot

    async def get_snapshot(self, *, force: bool = False) -> JobsSnapshot:
        if not force and self._is_fresh():
            return self._snapshot  # type: ignore[return-value]
        return await self.refresh(force=force)
