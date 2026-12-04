from datetime import datetime, timedelta, timezone
from email.utils import format_datetime

from app.sources.base import parse_retry_after


def test_numeric_retry_after():
    assert parse_retry_after("12") == 12.0
    assert parse_retry_after(" 0.5 ") == 0.5
    assert parse_retry_after("-3") == 0.0
    assert parse_retry_after("") == 1.0
    assert parse_retry_after(None) == 1.0


def test_http_date_retry_after_in_future():
    future = datetime.now(timezone.utc) + timedelta(seconds=30)
    delay = parse_retry_after(format_datetime(future, usegmt=True))
    assert 25 <= delay <= 31


def test_http_date_retry_after_in_past_is_zero():
    past = datetime.now(timezone.utc) - timedelta(seconds=10)
    assert parse_retry_after(format_datetime(past, usegmt=True)) == 0.0


def test_unparseable_retry_after_uses_default():
    assert parse_retry_after("not-a-date", default=2.5) == 2.5
