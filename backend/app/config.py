"""Runtime configuration loaded from environment variables."""

from __future__ import annotations

import os
from dataclasses import dataclass


def _int_env(name: str, default: int) -> int:
    value = os.getenv(name)
    if value is None or value.strip() == "":
        return default
    try:
        return int(value)
    except ValueError:
        return default


def _float_env(name: str, default: float) -> float:
    value = os.getenv(name)
    if value is None or value.strip() == "":
        return default
    try:
        return float(value)
    except ValueError:
        return default


@dataclass(frozen=True)
class Settings:
    # Source API endpoints
    jobicy_api_url: str = "https://jobicy.com/api/jobs"
    remoteok_api_url: str = "https://remoteok.com/api"
    wwr_rss_url: str = "https://weworkremotely.com/remote-jobs.rss"
    arbeitnow_api_url: str = "https://www.arbeitnow.com/api/job-board-api"

    # Jobicy configuration
    jobicy_industries: str = "engineering,data-science,admin,cybersecurity,qa-testing"
    jobicy_count: int = 100
    jobicy_max_pages: int = 2
    page_delay_seconds: float = 1.0
    connect_timeout: float = 5.0
    read_timeout: float = 15.0
    max_retries: int = 2
    cache_ttl_seconds: int = 3600
    user_agent: str = "RemoteRouter/0.1 (job discovery; local development)"

    @classmethod
    def from_env(cls) -> "Settings":
        return cls(
            jobicy_api_url=os.getenv("RR_JOBICY_API_URL", cls.jobicy_api_url),
            remoteok_api_url=os.getenv("RR_REMOTEOK_API_URL", cls.remoteok_api_url),
            wwr_rss_url=os.getenv("RR_WWR_RSS_URL", cls.wwr_rss_url),
            arbeitnow_api_url=os.getenv("RR_ARBEITNOW_API_URL", cls.arbeitnow_api_url),
            jobicy_industries=os.getenv("RR_JOBICY_INDUSTRIES", cls.jobicy_industries),
            jobicy_count=_int_env("RR_JOBICY_COUNT", cls.jobicy_count),
            connect_timeout=_float_env("RR_CONNECT_TIMEOUT", cls.connect_timeout),
            read_timeout=_float_env("RR_READ_TIMEOUT", cls.read_timeout),
            max_retries=_int_env("RR_MAX_RETRIES", cls.max_retries),
            cache_ttl_seconds=_int_env("RR_CACHE_TTL_SECONDS", cls.cache_ttl_seconds),
            user_agent=os.getenv("RR_USER_AGENT", cls.user_agent),
        )


def get_settings() -> Settings:
    return Settings.from_env()