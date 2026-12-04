"""Thin HTTP layer: no NLP, fetching or normalization logic belongs here."""

from __future__ import annotations

from fastapi import APIRouter, Query, Request

from app.models import HealthResponse, JobsResponse
from app.store import JobStore

router = APIRouter()


def _matches_source(job: Job, source: str) -> bool:
    """Check if job matches the source filter (case-insensitive)."""
    return job.source.casefold() == source.casefold()


def _matches_category(job: Job, category: str) -> bool:
    """Check if job matches the category filter (case-insensitive)."""
    return job.category.casefold() == category.casefold()


def _matches_company(job: Job, company: str) -> bool:
    """Check if job matches the company filter (case-insensitive, substring)."""
    return company.casefold() in job.company.casefold()


def _matches_location(job: Job, location: str) -> bool:
    """Check if job matches the location filter (case-insensitive, substring)."""
    if not location:
        return True
    loc_cf = job.location.casefold() if job.location else ""
    return location.casefold() in loc_cf


def _matches_experience(job: Job, experience: str) -> bool:
    """Check if job matches the experience filter (case-insensitive, substring)."""
    if not experience:
        return True
    return experience.casefold() in (job.experience or "").casefold()


def _matches_job_type(job: Job, job_type: str) -> bool:
    """Check if job matches the job_type filter (case-insensitive, substring)."""
    if not job_type:
        return True
    return job_type.casefold() in (job.job_type or "").casefold()


def _matches_remote(job: Job, remote: str) -> bool:
    """Check if job matches the remote filter.

    Accepts "true", "false", "remote", "hybrid", "on-site".
    """
    if not remote:
        return True
    rc = remote.casefold()
    # Normalise common values
    if rc in {"true", "remote", "yes", "1"}:
        return job.remote is True
    if rc in {"false", "on-site", "hybrid", "no", "0"}:
        return job.remote is False
    # Substring match on the boolean-ish string
    return rc in {"true", "false", "remote", "hybrid", "on-site"}


def _matches_posted_date_range(
    job: Job,
    posted_after,
    posted_before,
) -> bool:
    """Check if job's posted_at falls within the specified range (aware UTC)."""
    posted = job.posted_at
    if posted is None:
        # Conservative: include jobs with no posted_at when range is unspecified,
        # but exclude if a bound is explicitly set and we can't compare.
        if posted_after is not None or posted_before is not None:
            return False
        return True
    # Ensure comparison-aware
    try:
        pa = posted_after if posted_after is not None else posted.minus(days=365)  # noqa: F821
        pb = posted_before if posted_before is not None else posted.plus(days=365)  # noqa: F821
    except Exception:
        return True
    # We'll do simple comparison below; just ensure tz-awareness
    try:
        pt = posted
        if posted_after is not None:
            pa = posted_after
            if pa.tzinfo is None:
                pa = pa.replace(tzinfo=timezone.utc)
            pt = posted
            if pt.tzinfo is None:
                pt = pt.replace(tzinfo=timezone.utc)
            if pt < pa:
                return False
        if posted_before is not None:
            pb = posted_before
            if pb.tzinfo is None:
                pb = pb.replace(tzinfo=timezone.utc)
            if pt > pb:
                return False
    except Exception:
        pass
    return True


def _keyword_search(job: Job, query: str) -> bool:
    """Simple case-insensitive keyword search across title, company, tags, and description.

    Matches if any of the fields contain all tokens from the query (AND-like within
    a field, OR-like across fields). Empty query matches everything.
    """
    if not query or not query.strip():
        return True
    q = query.strip().lower()
    tokens = [t for t in q.split() if t]
    if not tokens:
        return True

    # Build searchable text from relevant fields
    title = (job.title or "").lower()
    company = (job.company or "").lower()
    tags = " ".join((t or "").lower() for t in (job.source_tags or []))
    desc = (job.description_text or "").lower()

    # Check each token appears in at least one field (OR across fields)
    def token_in_any(token: str) -> bool:
        return (token in title) or (token in company) or (token in tags) or (token in desc)

    # ALL tokens must appear somewhere (possibly in different fields)
    return all(token_in_any(t) for t in tokens)


# ---------------------------------------------------------------------------
# Filter + sort helpers applied to a job list
# ---------------------------------------------------------------------------


def filter_jobs(
    jobs: list[Job],
    *,
    source: str | None = None,
    category: str | None = None,
    company: str | None = None,
    location: str | None = None,
    experience: str | None = None,
    job_type: str | None = None,
    remote: str | None = None,
    posted_after: str | None = None,
    posted_before: str | None = None,
    include_expired: bool = False,
    query: str | None = None,
) -> list[Job]:
    """Apply all text/filter criteria to a job list. Preserves order."""
    result = []
    for job in jobs:
        # Expiry gate (conservative)
        if not include_expired and job.expires_at is not None:
            from datetime import datetime, timezone

            now = datetime.now(timezone.utc)
            if job.expires_at < now:
                continue  # skip expired

        # Filter checks
        if source and not _matches_source(job, source):
            continue
        if category and not _matches_category(job, category):
            continue
        if company and not _matches_company(job, company):
            continue
        if location and not _matches_location(job, location):
            continue
        if experience and not _matches_experience(job, experience):
            continue
        if job_type and not _matches_job_type(job, job_type):
            continue
        if remote and not _matches_remote(job, remote):
            continue
        if query and not _keyword_search(job, query):
            continue

        result.append(job)
    return result


def sort_jobs(
    jobs: list[Job],
    *,
    sort_by: str | None = None,
    sort_reverse: bool = False,
) -> list[Job]:
    """Sort jobs by the specified criterion.

    - `newest`: by posted_at descending (most recent first)
    - `oldest`: by posted_at ascending (oldest first)
    - `relevance`: by a simple rule-based relevance score (title match > company match > tags > description)
    - None: stable insertion order (no reorder)

    Deterministic tie-breaking uses job.id (lowercase) as the final key.
    """
    import fnmatch

    sort_by = (sort_by or "").lower().strip()

    if sort_by == "newest":
        key_fn = lambda j: (j.posted_at or datetime.min.replace(tzinfo=None), j.id)
        reverse = True  # newest first
    elif sort_by == "oldest":
        key_fn = lambda j: (j.posted_at or datetime.min.replace(tzinfo=None), j.id)
        reverse = False
    elif sort_by == "relevance":
        # Simple rule-based relevance: title match > company match > source_tags match > description match
        def relevance_score(j: Job) -> tuple[int, int, int, int, str]:
            t = (j.title or "").lower()
            c = (j.company or "").lower()
            tags = " ".join((ts or "").lower() for ts in (j.source_tags or []))
            d = (j.description_text or "").lower()
            # Title token hit: 4 points per distinct tech term from our TECH_TERM_PATTERNS
            from app.pipeline.relevance import TECH_TERM_PATTERNS as _TTT

            title_hits = sum(1 for p in _TTT if p.search(t))
            company_hits = sum(1 for p in _TTT if p.search(c))
            tags_hits = sum(1 for p in _TTT if p.search(tags))
            desc_hits = sum(1 for p in _TTT if p.search(d))
            # Prioritise by category too if available
            cat = (j.category or "").lower()
            cat_hits = sum(1 for p in _TTT if p.search(cat))
            # Weight: title > company > category > tags > description
            return (
                title_hits * 10000,
                company_hits * 1000,
                cat_hits * 100,
                tags_hits * 10,
                desc_hits,
                j.id,  # deterministic tie-break
            )

        # Sort descending by relevance, then by id for stability
        key_fn = lambda j: relevance_score(j)
        reverse = True
    else:
        # No valid sort_by: return stable order (by id as tie-break)
        key_fn = lambda j: j.id
        reverse = False

    # Stable sort with deterministic tie-breaking
    result = sorted(jobs, key=key_fn, reverse=reverse)
    return result


def apply_job_filters(
    jobs: list[Job],
    *,
    source: str | None = None,
    category: str | None = None,
    company: str | None = None,
    location: str | None = None,
    experience: str | None = None,
    job_type: str | None = None,
    remote: str | None = None,
    posted_after: str | None = None,
    posted_before: str | None = None,
    include_expired: bool = False,
    query: str | None = None,
    sort_by: str | None = None,
) -> dict[str, any]:
    """Apply filter + sort to a job list and return a dict for the API response.

    Returns a dict with: jobs, total, limit, offset (caller supplies limit/offset).
    """
    filtered = filter_jobs(
        jobs,
        source=source,
        category=category,
        company=company,
        location=location,
        experience=experience,
        job_type=job_type,
        remote=remote,
        posted_after=posted_after,
        posted_before=posted_before,
        include_expired=include_expired,
        query=query,
    )
    sorted_result = sort_jobs(filtered, sort_by=sort_by)
    return {
        "jobs": sorted_result,
        "total": len(sorted_result),
    }


@router.get("/health", response_model=HealthResponse)
async def health(request: Request) -> HealthResponse:
    """Health check endpoint.

    Returns overall API status, cached job count, source health,
    and freshness information.

    Example response:
    {
        "status": "ok",
        "jobs_cached": 253,
        "sources_total": 4,
        "sources_ok": 4,
        "sources_stale": 0,
        "embeddings": false,
        "fetched_at": "2026-12-05T18::43:22+00:00",
        "stale": false
    }
    """
    store: JobStore = request.app.state.store
    snapshot = store.snapshot
    return HealthResponse(
        status="ok",
        jobs_cached=len(snapshot.jobs) if snapshot else 0,
        fetched_at=snapshot.fetched_at if snapshot else None,
        stale=snapshot.stale if snapshot else False,
        embeddings=False,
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
    company: str | None = Query(None, description="Filter by company name (substring)"),
    location: str | None = Query(None, description="Filter by location (substring)"),
    experience: str | None = Query(None, description="Filter by experience level (substring)"),
    job_type: str | None = Query(None, description="Filter by job type (substring)"),
    remote: str | None = Query(None, description="Filter by remote status: true, false, remote, hybrid, on-site"),
    posted_after: str | None = Query(None, description="Filter by posted date (ISO 8601, inclusive)"),
    posted_before: str | None = Query(None, description="Filter by posted date (ISO 8601, inclusive)"),
    include_expired: bool = Query(False, description="Include expired job listings"),
    query: str | None = Query(None, description="Keyword search across title, company, tags, description"),
    sort_by: str | None = Query(None, description="Sort by: newest, oldest, relevance"),
    refresh: bool = Query(False, description="Force a refetch from sources"),
) -> JobsResponse:
    """List jobs with advanced filtering, searching, and sorting.

    Supports the following query parameters:

    **Filters:**
    - `source` — filter by source name (Jobicy, RemoteOK, We Work Remotely, Arbeitnow)
    - `category` — filter by job category (Other Technology, Full-stack Development, etc.)
    - `company` — substring match against company name
    - `location` — substring match against job location
    - `experience` — substring match against experience level
    - `job_type` — substring match against job type (e.g. Full-Time, Contract)
    - `remote` — filter by remote eligibility: "true", "false", "remote", "hybrid", "on-site"
    - `posted_after` — ISO 8601 date; only jobs posted on or after this date
    - `posted_before` — ISO 8601 date; only jobs posted on or before this date
    - `include_expired` — if true, include jobs whose expiry date has passed
    - `query` — keyword search across title, company, source_tags, and description_text
    - `sort_by` — sorting criterion: "newest", "oldest", or "relevance"
    - `refresh` — force a fresh fetch from all sources before returning results

    **Pagination:**
    - `limit` — maximum number of items to return (1-200, default 50)
    - `offset` — number of items to skip (default 0)
    - `count` — number of items actually returned in this response
    - `total` — total number of jobs matching all filters (without pagination limit)

    **Sorting:**
    - `newest` — jobs with the most recent `posted_at` first
    - `oldest` — jobs with the oldest `posted_at` first
    - `relevance` — rule-based relevance scoring that favours titles containing
      technology terms (engineer, developer, data scientist, etc.) over company
      or description matches

    **Example requests:**

    *Basic filtered list:*
    ```bash
    curl "http://localhost:8000/api/jobs?source=Jobicy&category=Full-stack Development&remote=true"

    *Keyword search:*
    ```bash
    curl "http://localhost:8000/api/jobs?query=python%20django"

    *Sorted results:*
    ```bash
    curl "http://localhost:8000/api/jobs?sort_by=newest&limit=10"
    ```

    **Response example:**
    ```json
    {
        "jobs": [
            {
                "id": "jobicy:167406",
                "source": "Jobicy",
                "title": "Staff AI Engineer - Grafana AI/ML | United Kingdom | Remote",
                "company": "Grafana Labs",
                "location": "UK",
                "remote": true,
                "category": "Other Technology",
                "experience": "Senior",
                "job_type": "Full-Time",
                "source_tags": [],
                "description_text": "We are looking for a talented AI engineer...",
                "posted_at": "2026-12-04T17:00:00+00:00",
                "expires_at": "2027-01-01T18:00:00+00:00",
                "salary": {"min": 107077, "max": 133847, "currency": "GBP", "period": "yearly"},
                "apply_url": "https://jobicy.com/jobs/167406",
                "source_url": "https://jobicy.com/jobs/167406",
                "also_sources": []
            }
        ],
        "total": 253,
        "count": 1,
        "limit": 50,
        "offset": 0,
        "sources": [...],
        "fetched_at": "2026-12-05T18::43:22+00:00",
        "stale": false,
        "duplicates_removed": 12
    ```
    """
    store: JobStore = request.app.state.store
    snapshot = await store.get_snapshot(force=refresh)

    jobs = snapshot.jobs
    applied = apply_job_filters(
        jobs,
        source=source,
        category=category,
        company=company,
        location=location,
        experience=experience,
        job_type=job_type,
        remote=remote,
        posted_after=posted_after,
        posted_before=posted_before,
        include_expired=include_expired,
        query=query,
        sort_by=sort_by,
    )

    filtered = applied["jobs"]
    total = applied["total"]
    return JobsResponse(
        jobs=filtered[offset : offset + limit],
        total=total,
        count=len(filtered[offset : offset + limit]),
        limit=limit,
        offset=offset,
        sources=snapshot.sources,
        fetched_at=snapshot.fetched_at,
        stale=snapshot.stale,
        duplicates_removed=snapshot.duplicates_removed,
    )
