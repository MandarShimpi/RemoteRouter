"""Thin HTTP layer: no NLP, fetching or normalization logic belongs here."""

from __future__ import annotations

from fastapi import APIRouter, Query, Request

from app.models import HealthResponse, JobsResponse
from app.store import JobStore

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
async def health(request: Request) -> HealthResponse:
    store: JobStore = request.app.state.store
    snapshot = store.snapshot
    return HealthResponse(
        status="ok",
        jobs_cached=len(snapshot.jobs) if snapshot else 0,
        fetched_at=snapshot.fetched_at if snapshot else None,
        stale=snapshot.stale if snapshot else False,
        embeddings=False,  # enabled in Phase 3
        sources_total=len(snapshot.sources) if snapshot else 0,
        sources_ok=sum(status.ok for status in snapshot.sources) if snapshot else 0,
        sources_stale=sum(status.stale for status in snapshot.sources) if snapshot else 0,
    )


@router.get("/jobs", response_model=JobsResponse)
async def list_jobs(
    request: Request,
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    source: str | None = Query(None, description="Filter by source name, e.g. Jobicy"),
    category: str | None = Query(None, description="Filter by job category"),
    refresh: bool = Query(False, description="Force a refetch from sources"),
) -> JobsResponse:
    store: JobStore = request.app.state.store
    snapshot = await store.get_snapshot(force=refresh)

    jobs = snapshot.jobs
    if source:
        jobs = [job for job in jobs if job.source.casefold() == source.casefold()]
    if category:
        jobs = [job for job in jobs if job.category.casefold() == category.casefold()]

    total = len(jobs)
    return JobsResponse(
        jobs=jobs[offset : offset + limit],
        total=total,
        count=len(jobs[offset : offset + limit]),
        limit=limit,
        offset=offset,
        sources=snapshot.sources,
        fetched_at=snapshot.fetched_at,
        stale=snapshot.stale,
        duplicates_removed=snapshot.duplicates_removed,
    )
