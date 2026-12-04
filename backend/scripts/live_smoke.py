"""Manual live smoke test: fetch real Jobicy listings through the adapter."""

import asyncio
import sys
from pathlib import Path

import httpx

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.config import get_settings  # noqa: E402
from app.sources.jobicy import JobicyAdapter  # noqa: E402


async def main() -> None:
    settings = get_settings()
    timeout = httpx.Timeout(
        connect=settings.connect_timeout, read=settings.read_timeout, write=10, pool=10
    )
    async with httpx.AsyncClient(timeout=timeout) as client:
        jobs = await JobicyAdapter(settings).fetch(client)
    print(f"Fetched {len(jobs)} real Jobicy jobs")
    for job in jobs[:5]:
        print(f"- {job.title} @ {job.company} | {job.category} | {job.source_url}")


if __name__ == "__main__":
    asyncio.run(main())
