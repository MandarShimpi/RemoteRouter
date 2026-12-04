"""Adapter contract and shared HTTP retry logic."""

from __future__ import annotations

import asyncio
import logging
from typing import Any, Protocol

import httpx

from app.config import Settings
from app.models import Job

logger = logging.getLogger(__name__)


class AdapterError(RuntimeError):
    """Raised when a source cannot be fetched or parsed."""


class SourceAdapter(Protocol):
    name: str

    async def fetch(self, client: httpx.AsyncClient) -> list[Job]: ...


async def fetch_json_with_retry(
    client: httpx.AsyncClient,
    url: str,
    *,
    params: dict[str, Any],
    settings: Settings,
) -> dict[str, Any]:
    """GET JSON with bounded retries; honor Retry-After for 429/5xx."""
    headers = {"Accept": "application/json", "User-Agent": settings.user_agent}

    for attempt in range(settings.max_retries + 1):
        try:
            response = await client.get(url, params=params, headers=headers)
        except httpx.HTTPError as exc:
            if attempt >= settings.max_retries:
                raise AdapterError(f"request failed: {exc}") from exc
            await asyncio.sleep(0.5 * (attempt + 1))
            continue

        if response.status_code == 429 or response.status_code >= 500:
            if attempt >= settings.max_retries:
                raise AdapterError(f"HTTP {response.status_code} after {attempt + 1} attempts")
            retry_after = response.headers.get("Retry-After", "")
            try:
                delay = float(retry_after)
            except ValueError:
                delay = float(attempt + 1)
            await asyncio.sleep(min(max(delay, 0.0), 5.0))
            continue

        if not response.is_success:
            raise AdapterError(f"HTTP {response.status_code}")

        try:
            data = response.json()
        except ValueError as exc:
            raise AdapterError(f"invalid JSON: {exc}") from exc
        if not isinstance(data, dict):
            raise AdapterError("JSON response is not an object")
        return data

    raise AdapterError("fetch exhausted retries")
