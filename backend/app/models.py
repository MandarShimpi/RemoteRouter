"""Common job schema shared by adapters, pipeline, store and API.

This module defines:
  1. SQLAlchemy ORM models for persistent storage (inspired by naukri247's
     PostgreSQL-backed approach).
  2. Pydantic models for the FastAPI request/response layer.
  3. Helper functions and utilities.
"""

from __future__ import annotations

from datetime import datetime, timezone
from urllib.parse import urlparse
from typing import Any

from pydantic import BaseModel, Field, field_validator


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _is_http_url(value: str) -> bool:
    try:
        parsed = urlparse(value)
    except ValueError:
        return False
    return parsed.scheme in {"http", "https"} and bool(parsed.netloc)


class Salary(BaseModel):
    min: float | None = None
    max: float | None = None
    currency: str | None = None
    period: str | None = None


class SourceReference(BaseModel):
    """One original listing folded into a deduplicated job."""

    source: str
    source_url: str
    apply_url: str | None = None
    source_id: str | None = None

    @field_validator("source_url", "apply_url")
    @classmethod
    def _valid_url(cls, value: str | None) -> str | None:
        if value is None or value == "":
            return None
        value = value.strip()
        if not _is_http_url(value):
            raise ValueError("must be an http(s) URL")
        return value


class Job(BaseModel):
    """One genuine listing. Unknown values stay None; nothing is invented."""

    id: str
    source: str
    source_id: str | None = None
    source_url: str
    apply_url: str | None = None
    title: str
    company: str
    location: str | None = None
    remote: bool | None = None
    category: str = "Other Technology"
    experience: str | None = None
    job_type: str | None = None
    source_tags: list[str] = Field(default_factory=list)
    extracted_skills: list[str] = Field(default_factory=list)
    description_text: str = ""
    description_html: str | None = None
    posted_at: datetime | None = None
    expires_at: datetime | None = None
    salary: Salary | None = None
    fetched_at: datetime = Field(default_factory=utcnow)
    # All original listings merged into this record by cross-source dedupe.
    also_sources: list[SourceReference] = Field(default_factory=list)

    @field_validator("title", "company")
    @classmethod
    def _non_empty(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("must not be empty")
        return value

    @field_validator("source_url", "apply_url")
    @classmethod
    def _valid_url(cls, value: str | None) -> str | None:
        if value is None or value == "":
            return None
        value = value.strip()
        if not _is_http_url(value):
            raise ValueError("must be an http(s) URL")
        return value


class SourceStatus(BaseModel):
    source: str
    ok: bool
    job_count: int = 0
    error: str | None = None
    fetched_at: datetime | None = None
    # Listings currently exposed for this source came from an earlier fetch.
    stale: bool = False
    # Last time this source was fetched successfully, preserved across failures.
    last_success_at: datetime | None = None
    fetched_count: int = 0
    retained_count: int = 0
    duration_ms: int | None = None


class JobsSnapshot(BaseModel):
    jobs: list[Job]
    sources: list[SourceStatus]
    fetched_at: datetime
    stale: bool = False
    duplicates_removed: int = 0


class HealthResponse(BaseModel):
    status: str
    jobs_cached: int
    fetched_at: datetime | None
    stale: bool
    embeddings: bool = False
    sources_total: int = 0
    sources_ok: int = 0
    sources_stale: int = 0


class JobsResponse(BaseModel):
    jobs: list[Job]
    total: int
    count: int
    limit: int
    offset: int
    sources: list[SourceStatus]
    fetched_at: datetime
    stale: bool
    duplicates_removed: int = 0


class SourceResult(BaseModel):
    source: str
    jobs: list[Job] = Field(default_factory=list)
    status: SourceStatus