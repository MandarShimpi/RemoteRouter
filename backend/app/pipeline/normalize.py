"""Shared cleaning and field-mapping helpers.

Phase 1 only normalizes source-provided facts. It does not extract skills,
infer experience, or guess missing values.
"""

from __future__ import annotations

import hashlib
import html as html_module
import logging
import re
from datetime import datetime, timezone
from typing import Any
from urllib.parse import urlparse

from bs4 import BeautifulSoup

from app.models import Job, Salary, utcnow

logger = logging.getLogger(__name__)

MOJIBAKE_MARKERS = ("Ã", "Â", "â€", "â\x80", "\x80", "\x93", "\x94")


def fix_mojibake(text: str) -> str:
    """Repair common UTF-8-as-Latin-1 corruption seen in RemoteOK feeds."""
    if not any(marker in text for marker in MOJIBAKE_MARKERS):
        return text
    try:
        fixed = text.encode("latin-1", "ignore").decode("utf-8", "ignore")
    except (UnicodeEncodeError, UnicodeDecodeError):
        return text
    before = sum(text.count(marker) for marker in MOJIBAKE_MARKERS)
    after = sum(fixed.count(marker) for marker in MOJIBAKE_MARKERS)
    return fixed if fixed and after < before else text


def clean_text(value: Any) -> str:
    if value is None:
        return ""
    text = fix_mojibake(html_module.unescape(str(value)))
    text = text.replace("\xa0", " ").replace("\u200b", "")
    return re.sub(r"\s+", " ", text).strip()


def html_to_text(value: Any) -> str:
    if not value:
        return ""
    soup = BeautifulSoup(str(value), "html.parser")
    for tag in soup(["script", "style", "noscript"]):
        tag.decompose()
    return clean_text(soup.get_text(separator=" "))


def is_valid_http_url(value: str) -> bool:
    try:
        parsed = urlparse(value)
    except ValueError:
        return False
    return parsed.scheme in {"http", "https"} and bool(parsed.netloc)


def parse_datetime(value: Any) -> datetime | None:
    """Parse ISO 8601, RFC 822, or unix seconds into an aware UTC datetime."""
    if isinstance(value, datetime):
        return value if value.tzinfo else value.replace(tzinfo=timezone.utc)
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        try:
            return datetime.fromtimestamp(value, tz=timezone.utc)
        except (OverflowError, OSError, ValueError):
            return None
    if not isinstance(value, str) or not value.strip():
        return None

    raw = value.strip()
    if raw.endswith("Z"):
        raw = raw[:-1] + "+00:00"
    try:
        parsed = datetime.fromisoformat(raw)
    except ValueError:
        parsed = None
        for fmt in ("%Y-%m-%dT%H:%M:%S", "%Y-%m-%d", "%a, %d %b %Y %H:%M:%S %z"):
            try:
                parsed = datetime.strptime(raw, fmt)
                break
            except ValueError:
                continue
        if parsed is None:
            return None
    return parsed if parsed.tzinfo else parsed.replace(tzinfo=timezone.utc)


# Direct taxonomy mappings only. Ambiguous display names stay "Other Technology"
# until the categorization stage in Phase 3.
SOURCE_CATEGORY_MAP = {
    "data science & analytics": "Data Science",
    "data science": "Data Science",
    "devops & infrastructure": "DevOps / Cloud",
    "devops": "DevOps / Cloud",
    "cybersecurity": "Cybersecurity",
    "qa & testing": "QA / Testing",
    "full-stack programming": "Full-stack Development",
    "backend programming": "Backend Development",
    "frontend programming": "Frontend Development",
}

# Kept for compatibility with Phase 1 imports/tests.
JOBICY_CATEGORY_MAP = SOURCE_CATEGORY_MAP

JOBICY_LEVEL_MAP = {
    "entry-level": "Entry level",
    "junior": "Junior",
    "midweight": "Mid-level",
    "senior": "Senior",
    "director": "Director",
    "any": None,
    "": None,
}


def map_source_category(raw: Any) -> str:
    """Map a source taxonomy label directly; never guess an ambiguous role."""
    for name in raw if isinstance(raw, list) else [raw]:
        key = clean_text(name).lower()
        if key in SOURCE_CATEGORY_MAP:
            return SOURCE_CATEGORY_MAP[key]
    return "Other Technology"


_map_category = map_source_category


def is_expired(job: Job, *, now: datetime | None = None) -> bool:
    if job.expires_at is None:
        return False
    return job.expires_at < (now or utcnow())


def _map_experience(raw: Any) -> str | None:
    value = clean_text(raw)
    if not value:
        return None
    return JOBICY_LEVEL_MAP.get(value.lower(), value)


def _map_salary(raw: dict[str, Any]) -> Salary | None:
    minimum = raw.get("salaryMin")
    maximum = raw.get("salaryMax")
    try:
        minimum = float(minimum) if minimum is not None else None
        maximum = float(maximum) if maximum is not None else None
    except (TypeError, ValueError):
        return None
    if not minimum and not maximum:
        return None
    return Salary(
        min=minimum,
        max=maximum,
        currency=clean_text(raw.get("salaryCurrency")) or None,
        period=clean_text(raw.get("salaryPeriod")) or None,
    )


def normalize_jobicy(raw: dict[str, Any], *, fetched_at: datetime) -> Job | None:
    """Map one Jobicy record to the common schema, or reject it."""
    title = clean_text(raw.get("jobTitle"))
    company = clean_text(raw.get("companyName"))
    source_url = clean_text(raw.get("url"))

    if not title or not company or not is_valid_http_url(source_url):
        logger.warning("Rejected Jobicy record with id=%s (missing required field)", raw.get("id"))
        return None

    source_id = clean_text(raw.get("id"))
    job_id = f"jobicy:{source_id}" if source_id else (
        "jobicy:" + hashlib.sha1(source_url.encode("utf-8")).hexdigest()[:16]
    )
    job_types = raw.get("jobType")
    job_type = clean_text(job_types[0]) if isinstance(job_types, list) and job_types else None

    return Job(
        id=job_id,
        source="Jobicy",
        source_id=source_id or None,
        source_url=source_url,
        # The free API exposes the source listing URL, not an employer ATS URL.
        apply_url=source_url,
        title=title,
        company=company,
        location=clean_text(raw.get("jobGeo")) or None,
        # Jobicy's public feed is a remote-jobs feed; jobGeo is eligibility.
        remote=True,
        category=_map_category(raw.get("jobIndustry")),
        experience=_map_experience(raw.get("jobLevel")),
        job_type=job_type or None,
        source_tags=[],  # No skill tags in the public API; Phase 3 extracts skills.
        extracted_skills=[],
        description_text=html_to_text(raw.get("jobDescription") or raw.get("jobExcerpt")),
        description_html=None,
        posted_at=parse_datetime(raw.get("pubDate")),
        expires_at=parse_datetime(raw.get("expiryDate")),
        salary=_map_salary(raw),
        fetched_at=fetched_at,
    )
