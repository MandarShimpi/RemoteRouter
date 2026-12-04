from datetime import datetime, timezone

from app.pipeline.normalize import (
    clean_text,
    html_to_text,
    is_valid_http_url,
    normalize_jobicy,
    parse_datetime,
)
from app.models import utcnow


def test_clean_text_handles_entities_and_whitespace():
    assert clean_text("  Hello&nbsp;&amp;\n\n world \t") == "Hello & world"
    assert clean_text(None) == ""


def test_html_to_text_strips_markup_and_scripts():
    html = "<div><script>bad()</script><p>Python &amp; FastAPI</p><ul><li>Docker</li></ul></div>"
    text = html_to_text(html)
    assert "Python & FastAPI" in text
    assert "Docker" in text
    assert "script" not in text
    assert "<p>" not in text


def test_parse_datetime_variants():
    assert parse_datetime("2026-12-04T10:31:44+00:00") == datetime(
        2026, 12, 4, 10, 31, 44, tzinfo=timezone.utc
    )
    assert parse_datetime("2026-12-04T10:31:44Z") == datetime(
        2026, 12, 4, 10, 31, 44, tzinfo=timezone.utc
    )
    assert parse_datetime("Fri, 04 Dec 2026 17:20:04 +0000") == datetime(
        2026, 12, 4, 17, 20, 4, tzinfo=timezone.utc
    )
    assert parse_datetime(1796398808) == datetime(
        2026, 12, 4, 15, 40, 8, tzinfo=timezone.utc
    )
    assert parse_datetime("not a date") is None
    assert parse_datetime(None) is None


def test_url_validation():
    assert is_valid_http_url("https://jobicy.com/jobs/1")
    assert is_valid_http_url("http://example.com")
    assert not is_valid_http_url("javascript:alert(1)")
    assert not is_valid_http_url("not-a-url")


def test_normalize_jobicy_maps_source_facts(jobicy_payload):
    raw = jobicy_payload["jobs"][0]
    job = normalize_jobicy(raw, fetched_at=utcnow())

    assert job is not None
    assert job.id == "jobicy:167420"
    assert job.source == "Jobicy"
    assert job.source_id == "167420"
    assert job.title == "Senior Brand Designer, Systems & AI"
    assert job.company == "Paddle"
    assert job.location == "Canada"
    assert job.remote is True
    assert job.category == "Other Technology"  # ambiguous taxonomy, no inference
    assert job.experience == "Director"
    assert job.job_type == "Full-Time"
    assert job.salary is not None
    assert job.salary.min == 125000
    assert job.salary.max == 136000
    assert job.salary.currency == "CAD"
    assert job.salary.period == "yearly"
    assert job.posted_at is not None and job.posted_at.tzinfo is not None
    assert job.expires_at is not None and job.expires_at.tzinfo is not None
    assert job.description_text
    assert "<" not in job.description_text
    assert job.description_html is None
    assert job.extracted_skills == []
    assert job.source_tags == []


def test_normalize_jobicy_rejects_incomplete_records():
    fetched_at = utcnow()
    assert normalize_jobicy(
        {"id": 1, "jobTitle": "", "companyName": "X", "url": "https://jobicy.com/jobs/1"},
        fetched_at=fetched_at,
    ) is None
    assert normalize_jobicy(
        {"id": 2, "jobTitle": "Dev", "companyName": "Y", "url": "javascript:alert(1)"},
        fetched_at=fetched_at,
    ) is None
