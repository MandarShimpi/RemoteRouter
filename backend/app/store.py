"""Thread-safe in-memory cache of normalized jobs with SQLAlchemy persistent storage.

Inspired by naukri247's PostgreSQL-backed approach, this module provides:
  1. In-memory JobStore (existing behavior) for fast API responses.
  2. SQLAlchemy-backed JobRepository for persistent storage across restarts.
  3. Cache with TTL, refresh logic, and stale source handling.
"""

from __future__ import annotations

import asyncio
import logging
import os
from collections import defaultdict
from time import perf_counter
from typing import Iterable

import httpx
from sqlalchemy import (
    Column,
    DateTime,
    Integer,
    String,
    Text,
    create_engine,
)
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import Session, sessionmaker

from app.config import Settings
from app.models import Job, JobsSnapshot, SourceResult, SourceStatus, utcnow
from app.pipeline.dedupe import dedupe_jobs
from app.sources.base import SourceAdapter, SourceFetchMetrics

logger = logging.getLogger(__name__)

# SQLAlchemy setup
Base = declarative_base()


class JobOrm(Base):
    """SQLAlchemy ORM model for persistent job storage."""

    __tablename__ = "jobs"

    id = Column(String, primary_key=True)
    source = Column(String, nullable=False)
    source_id = Column(String, nullable=True)
    source_url = Column(String, nullable=False)
    apply_url = Column(String, nullable=True)
    title = Column(String, nullable=False)
    company = Column(String, nullable=False)
    location = Column(String, nullable=True)
    remote = Column(String, nullable=True)  # stored as "true"/"false"
    category = Column(String, nullable=False, default="Other Technology")
    experience = Column(String, nullable=True)
    job_type = Column(String, nullable=True)
    source_tags = Column(Text, nullable=True)  # JSON-encoded list
    description_text = Column(Text, nullable=True)
    description_html = Column(String, nullable=True)
    posted_at = Column(DateTime(timezone=True), nullable=True)
    expires_at = Column(DateTime(timezone=True), nullable=True)
    salary_min = Column(Text, nullable=True)
    salary_max = Column(Text, nullable=True)
    salary_currency = Column(String, nullable=True)
    salary_period = Column(String, nullable=True)
    fetched_at = Column(DateTime(timezone=True), nullable=False)
    also_sources = Column(Text, nullable=True)  # JSON-encoded list of SourceReference references


def _engine_from_settings(settings: Settings):
    """Create SQLAlchemy engine from settings or environment."""
    database_url = os.getenv("DATABASE_URL")
    if database_url:
        return create_engine(
            database_url,
            echo=False,
            pool_size=5,
            max_overflow=10,
            pool_timeout=30,
        )
    # Fallback to SQLite for local development if no DATABASE_URL
    sqlite_path = os.getenv("SQLITE_PATH", "jobs.db")
    return create_engine(f"sqlite:///{sqlite_path}", echo=False, connect_args={"check_same_thread": False})


def _session_maker(engine):
    return sessionmaker(bind=engine, expire_on_commit=False)


def init_db(engine=None):
    """Initialize database tables."""
    if engine is None:
        engine = _engine_from_settings(Settings())
    Base.metadata.create_all(engine)
    return engine


class JobRepository:
    """SQLAlchemy-backed job repository for persistent storage."""

    def __init__(self, engine) -> None:
        self.engine = engine
        self.session_factory = _session_maker(engine)

    def _session(self):
        return self.session_factory()

    def save_snapshot(self, snapshot) -> None:
        """Save a snapshot of jobs to persistent storage."""
        with self._session() as session:
            # Serialize also_sources
            also_sources_data = []
            for job_entry in snapshot.jobs:
                refs = getattr(job_entry, "also_sources", []) or []
                for ref in refs:
                    also_sources_data.append(
                        f"{ref.source}|{ref.source_url}|{ref.apply_url or ''}|{ref.source_id or ''}"
                    )

            # Serialize salary data
            salary_data = []
            for job_entry in snapshot.jobs:
                sal = getattr(job_entry, "salary", None)
                if sal:
                    salary_data.append(
                        f"{sal.min or ''}|{sal.max or ''}|{sal.currency or ''}|{sal.period or ''}"
                    )
                else:
                    salary_data.append("")

            # Serialize source_tags
            tags_data = []
            for job_entry in snapshot.jobs:
                tags = getattr(job_entry, "source_tags", []) or []
                tags_data.append(",".join(tags) if tags else "")

            # Get existing job IDs
            surviving_ids = {job.id for job in snapshot.jobs}

            # Delete jobs no longer in snapshot
            session.query(JobOrm).filter(~JobOrm.id.in_(surviving_ids)).delete(
                synchronize_session="fetch"
            )

            for job_entry in snapshot.jobs:
                # Check if job already exists
                obj = session.query(JobOrm).filter_by(id=job_entry.id).first()

                # Build remote string
                remote_str = "true" if job_entry.remote is True else "false" if job_entry.remote is False else ""

                # Build salary string
                sal_str = salary_data[[job_entry.id for job_entry in snapshot.jobs].index(job_entry.id)] if job_entry in snapshot.jobs else ""

                if obj:
                    # Update existing
                    obj.source = job_entry.source
                    obj.source_id = job_entry.source_id or None
                    obj.source_url = job_entry.source_url
                    obj.apply_url = job_entry.apply_url or None
                    obj.title = job_entry.title
                    obj.company = job_entry.company
                    obj.location = job_entry.location or None
                    obj.remote = remote_str
                    obj.category = job_entry.category
                    obj.experience = job_entry.experience or None
                    obj.job_type = job_entry.job_type or None
                    obj.source_tags = tags_data[[job_entry.id for job_entry in snapshot.jobs].index(job_entry.id)] if job_entry in snapshot.jobs else ""
                    obj.description_text = job_entry.description_text or None
                    obj.description_html = job_entry.description_html or None
                    obj.posted_at = job_entry.posted_at
                    obj.expires_at = job_entry.expires_at or None
                    # salary fields
                    if job_entry.salary:
                        obj.salary_min = str(job_entry.salary.min) if job_entry.salary.min is not None else None
                        obj.salary_max = str(job_entry.salary.max) if job_entry.salary.max is not None else None
                        obj.salary_currency = job_entry.salary.currency or None
                        obj.salary_period = job_entry.salary.period or None
                    else:
                        obj.salary_min = None
                        obj.salary_max = None
                        obj.salary_currency = None
                        obj.salary_period = None
                    # also_sources
                    obj.also_sources = ",".join(also_sources_data)[
                        :2000
                    ]  # simplified
                else:
                    # Create new
                    obj = JobOrm(
                        id=job_entry.id,
                        source=job_entry.source,
                        source_id=job_entry.source_id or None,
                        source_url=job_entry.source_url,
                        apply_url=job_entry.apply_url or None,
                        title=job_entry.title,
                        company=job_entry.company,
                        location=job_entry.location or None,
                        remote=remote_str,
                        category=job_entry.category,
                        experience=job_entry.experience or None,
                        job_type=job_entry.job_type or None,
                        source_tags=tags_data[[job_entry.id for job_entry in snapshot.jobs].index(job_entry.id)] if job_entry in snapshot.jobs else "",
                        description_text=job_entry.description_text or None,
                        description_html=job_entry.description_html or None,
                        posted_at=job_entry.posted_at,
                        expires_at=job_entry.expires_at or None,
                        salary_min=job_entry.salary.min if job_entry.salary and job_entry.salary.min is not None else None,
                        salary_max=job_entry.salary.max if job_entry.salary and job_entry.salary.max is not None else None,
                        salary_currency=job_entry.salary.currency if job_entry.salary else None,
                        salary_period=job_entry.salary.period if job_entry.salary else None,
                        fetched_at=job_entry.fetched_at,
                        also_sources=",".join(
                            f"{ref.source}|{ref.source_url}|{ref.apply_url or ''}|{ref.source_id or ''}"
                            for ref in (job_entry.also_sources or [])
                        ),
                    )
                    session.add(obj)

            session.commit()

    def get_snapshot(self, *, force: bool = False) -> JobsSnapshot:
        """Retrieve a snapshot from persistent storage."""
        with self._session() as session:
            rows = session.query(JobOrm).all()

            if not rows:
                return JobsSnapshot(jobs=[], sources=[], fetched_at=utcnow(), stale=False, duplicates_removed=0)

            jobs: list[Job] = []
            statuses_dict: dict[str, SourceStatus] = {}
            source_jobs: dict[str, list] = defaultdict(list)

            for row in rows:
                job = self._orm_to_model(row)
                jobs.append(job)
                source_jobs[row.source].append(row)

            # Build source statuses
            from app.models import SourceStatus

            for source, source_rows in source_jobs.items():
                # A source is "ok" if it has recent data (within cache TTL)
                now = utcnow()
                ok = any(
                    row.fetched_at and (now - row.fetched_at).total_seconds() < 3600
                    for row in source_rows
                )
                stale = not ok
                last_success = max(
                    (row.fetched_at for row in source_rows if row.fetched_at),
                    default=None,
                )
                job_count = sum(1 for _ in source_rows)
                fetched_count = job_count
                retained_count = job_count

                status = SourceStatus(
                    source=source,
                    ok=ok,
                    job_count=job_count,
                    fetched_at=last_success,
                    stale=stale,
                    fetched_count=fetched_count,
                    retained_count=retained_count,
                )
                statuses_dict[source] = status

            # Deduplicate jobs
            from app.pipeline.dedupe import dedupe_jobs as _dedupe
            unique_jobs, duplicates_removed = _dedupe(jobs)

            # Build SourceStatus list
            sources = list(statuses_dict.values())

            fetched_at = max((row.fetched_at for row in rows if row.fetched_at), default=utcnow())

            return JobsSnapshot(
                jobs=unique_jobs,
                sources=sources,
                fetched_at=fetched_at,
                stale=any(status.stale for status in sources),
                duplicates_removed=duplicates_removed,
            )

    @staticmethod
    def _orm_to_model(row: JobOrm) -> Job:
        """Convert a SQLAlchemy ORM row to a Pydantic Job model."""
        # Parse also_sources
        also_sources = []
        if row.also_sources:
            for ref_str in str(row.also_sources).split(","):
                parts = ref_str.split("|")
                if len(parts) >= 4:
                    from app.models import SourceReference
                    also_sources.append(
                        SourceReference(
                            source=parts[0],
                            source_url=parts[1],
                            apply_url=parts[2] or None,
                            source_id=parts[3] or None,
                        )
                    )

        # Parse salary
        salary = None
        if any(
            getattr(row, field) is not None
            for field in ["salary_min", "salary_max", "salary_currency", "salary_period"]
        ):
            from app.models import Salary
            salary = Salary(
                min=float(row.salary_min) if row.salary_min is not None else None,
                max=float(row.salary_max) if row.salary_max is not None else None,
                currency=row.salary_currency or None,
                period=row.salary_period or None,
            )

        # Parse source_tags
        source_tags = []
        if row.source_tags:
            source_tags = [t.strip() for t in str(row.source_tags).split(",") if t.strip()]

        # Parse remote
        remote_val = None
        if row.remote is not None:
            remote_val = row.remote.lower() == "true"

        return Job(
            id=row.id,
            source=row.source,
            source_id=row.source_id or None,
            source_url=row.source_url,
            apply_url=row.apply_url or None,
            title=row.title,
            company=row.company,
            location=row.location or None,
            remote=remote_val,
            category=row.category or "Other Technology",
            experience=row.experience or None,
            job_type=row.job_type or None,
            source_tags=source_tags,
            extracted_skills=[],  # not stored in basic version
            description_text=row.description_text or "",
            description_html=row.description_html or None,
            posted_at=row.posted_at,
            expires_at=row.expires_at or None,
            salary=salary,
            fetched_at=row.fetched_at,
            also_sources=also_sources,
        )


class JobStore:
    """Thread-safe in-memory cache of normalized jobs with optional persistent storage.

    Falls back to in-memory only if no DATABASE_URL is configured.
    """

    def __init__(self, settings: Settings, adapters: Iterable[SourceAdapter]):
        self.settings = settings
        self.adapters = list(adapters)
        self._snapshot: JobsSnapshot | None = None
        self._lock = asyncio.Lock()
        self._persistent = False

        # Try to initialize persistent storage
        database_url = os.getenv("DATABASE_URL")
        if database_url:
            try:
                self._engine = _engine_from_settings(settings)
                init_db(self._engine)
                self._repository = JobRepository(self._engine)
                self._persistent = True
                logger.info("Persistent storage initialized with PostgreSQL")
            except Exception as e:
                logger.warning(f"Failed to initialize persistent storage: {e}")
                self._persistent = False
        else:
            # Try SQLite fallback
            sqlite_path = os.getenv("SQLITE_PATH", "jobs.db")
            try:
                self._engine = create_engine(
                    f"sqlite:///{sqlite_path}",
                    echo=False,
                    connect_args={"check_same_thread": False},
                )
                init_db(self._engine)
                self._repository = JobRepository(self._engine)
                self._persistent = True
                logger.info(f"Persistent storage initialized with SQLite at {sqlite_path}")
            except Exception as e:
                logger.warning(f"Failed to initialize SQLite storage: {e}")
                self._persistent = False

        if not self._persistent:
            logger.info("No persistent storage configured; using in-memory only")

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
                if self._persistent:
                    try:
                        snapshot = self._repository.get_snapshot(force=force)
                        self._snapshot = snapshot
                        return snapshot
                    except Exception as e:
                        logger.warning(f"Persistent refresh failed, falling back to in-memory: {e}")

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
            previous_jobs: dict[str, list] = defaultdict(list)
            previous_statuses: dict[str, SourceStatus] = {}
            if previous is not None:
                for job in previous.jobs:
                    previous_jobs[job.source].append(job)
                for status in previous.sources:
                    previous_statuses[status.source] = status

            jobs: list = []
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

            # Deduplicate jobs
            unique_jobs, duplicates_removed = dedupe_jobs(jobs)

            # Create snapshot
            snapshot = JobsSnapshot(
                jobs=unique_jobs,
                sources=statuses,
                fetched_at=utcnow(),
                stale=any(status.stale for status in statuses),
                duplicates_removed=duplicates_removed,
            )

            # Persist snapshot if configured
            if self._persistent:
                try:
                    self._repository.save_snapshot(snapshot)
                    logger.info(
                        "Snapshot persisted to storage: %s unique jobs (%s duplicates merged), "
                        "%s/%s sources ok, %s stale source(s)",
                        len(snapshot.jobs),
                        duplicates_removed,
                        sum(s.ok for s in statuses),
                        len(statuses),
                        sum(s.stale for s in statuses),
                    )
                except Exception as e:
                    logger.error(f"Failed to persist snapshot: {e}")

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