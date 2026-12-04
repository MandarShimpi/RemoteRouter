"""Shared fixtures. Unit tests never call live APIs."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from app.config import Settings
from app.models import JobsSnapshot, SourceStatus, utcnow
from app.pipeline.normalize import normalize_jobicy


@pytest.fixture
def jobicy_payload() -> dict:
    path = Path(__file__).parent / "fixtures" / "jobicy_sample.json"
    return json.loads(path.read_text(encoding="utf-8"))


@pytest.fixture
def settings() -> Settings:
    return Settings(
        jobicy_api_url="https://jobicy.com/api/jobs",
        jobicy_industries="engineering,data-science",
        jobicy_count=5,
        jobicy_max_pages=1,
        page_delay_seconds=0.0,
        max_retries=0,
    )


@pytest.fixture
def remoteok_payload() -> list:
    path = Path(__file__).parent / "fixtures" / "remoteok_sample.json"
    return json.loads(path.read_text(encoding="utf-8"))


@pytest.fixture
def arbeitnow_payload() -> dict:
    path = Path(__file__).parent / "fixtures" / "arbeitnow_sample.json"
    return json.loads(path.read_text(encoding="utf-8"))


@pytest.fixture
def wwr_xml() -> str:
    return (Path(__file__).parent / "fixtures" / "wwr_sample.xml").read_text(encoding="utf-8")


@pytest.fixture
def sample_job(jobicy_payload: dict):
    # Use a genuine technology listing rather than the brand-design records
    # that the relevance gate now rejects.
    raw = next(row for row in jobicy_payload["jobs"] if row["id"] == 167406)
    job = normalize_jobicy(raw, fetched_at=utcnow())
    assert job is not None
    return job


def make_snapshot(jobs, *, stale: bool = False) -> JobsSnapshot:
    now = utcnow()
    return JobsSnapshot(
        jobs=list(jobs),
        sources=[
            SourceStatus(
                source="Jobicy",
                ok=True,
                job_count=len(jobs),
                fetched_at=now,
                last_success_at=now,
            )
        ],
        fetched_at=now,
        stale=stale,
    )


class StubStore:
    """Minimal store for route tests; avoids lifespan and network."""

    def __init__(self, snapshot: JobsSnapshot):
        self.snapshot = snapshot

    async def get_snapshot(self, *, force: bool = False) -> JobsSnapshot:
        return self.snapshot
