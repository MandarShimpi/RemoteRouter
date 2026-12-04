"""Thread-safe in-memory cache of normalized jobs (Phase 1: no embeddings)."""

from __future__ import annotations

import asyncio
import logging
from typing import Iterable

import httpx

from app.config import Settings
from app.models import JobsSnapshot, SourceResult, SourceStatus, utcnow
from app.sources.base import SourceAdapter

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

    async def _safe_fetch(self, adapter: SourceAdapter, client: httpx.AsyncClient) -> SourceResult:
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
                ),
            )
        return SourceResult(
            source=adapter.name,
            jobs=jobs,
            status=SourceStatus(
                source=adapter.name,
                ok=True,
                job_count=len(jobs),
                fetched_at=utcnow(),
            ),
        )

    async def refresh(self) -> JobsSnapshot:
        async with self._lock:
            timeout = httpx.Timeout(
                connect=self.settings.connect_timeout,
                read=self.settings.read_timeout,
                write=10.0,
                pool=10.0,
            )
            async with httpx.AsyncClient(timeout=timeout) as client:
                gathered = await asyncio.gather(
                    *(
                        self._safe_fetch(adapter, client)
                        for adapter in self.adapters
                    ),
                    return_exceptions=True,
                )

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
                            ),
                        )
                    )
                else:
                    results.append(item)

            all_failed = bool(results) and all(not result.status.ok for result in results)
            if all_failed and self._snapshot is not None:
                snapshot = JobsSnapshot(
                    jobs=self._snapshot.jobs,
                    sources=[result.status for result in results],
                    fetched_at=self._snapshot.fetched_at,
                    stale=True,
                )
            else:
                jobs = [job for result in results for job in result.jobs]
                snapshot = JobsSnapshot(
                    jobs=jobs,
                    sources=[result.status for result in results],
                    fetched_at=utcnow(),
                )

            self._snapshot = snapshot
            logger.info(
                "Snapshot refreshed: %s jobs, %s/%s sources ok, stale=%s",
                len(snapshot.jobs),
                sum(status.ok for status in snapshot.sources),
                len(snapshot.sources),
                snapshot.stale,
            )
            return snapshot

    async def get_snapshot(self, *, force: bool = False) -> JobsSnapshot:
        if self._snapshot is not None and not force:
            age = (utcnow() - self._snapshot.fetched_at).total_seconds()
            if age < self.settings.cache_ttl_seconds:
                return self._snapshot
        return await self.refresh()
