"""Manual live verification of all four providers (not part of CI)."""

import asyncio
import sys
from pathlib import Path

import httpx
from httpx import ASGITransport

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.config import get_settings  # noqa: E402
from app.main import app  # noqa: E402
from app.sources.arbeitnow import ArbeitnowAdapter  # noqa: E402
from app.sources.jobicy import JobicyAdapter  # noqa: E402
from app.sources.remoteok import RemoteOKAdapter  # noqa: E402
from app.sources.wwr import WWRAdapter  # noqa: E402
from app.store import JobStore  # noqa: E402


async def main() -> None:
    settings = get_settings()
    adapters = [
        JobicyAdapter(settings),
        RemoteOKAdapter(settings),
        WWRAdapter(settings),
        ArbeitnowAdapter(settings),
    ]
    store = JobStore(settings, adapters)
    app.state.store = store

    snapshot = await store.refresh(force=True)

    print("=== Per-source live results ===")
    for adapter in adapters:
        metrics = adapter.last_metrics
        status = next(s for s in snapshot.sources if s.source == adapter.name)
        print(
            f"{adapter.name}: raw={metrics.fetched_count} "
            f"retained={metrics.retained_count} ok={status.ok} "
            f"stale={status.stale} duration_ms={status.duration_ms} "
            f"error={status.error}"
        )

    print("=== Aggregated ===")
    print(f"unique_jobs={len(snapshot.jobs)} duplicates_merged={snapshot.duplicates_removed}")
    print(f"stale_sources={sum(s.stale for s in snapshot.sources)}")
    print(f"failed_sources={sum(not s.ok for s in snapshot.sources)}")

    async with httpx.AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        health = (await client.get("/api/health")).json()
        jobs = (await client.get("/api/jobs?limit=3")).json()
    print("=== API ===")
    print(
        "health:",
        {
            "status": health["status"],
            "jobs_cached": health["jobs_cached"],
            "sources_total": health["sources_total"],
            "sources_ok": health["sources_ok"],
            "sources_stale": health["sources_stale"],
        },
    )
    print("jobs: total=", jobs["total"], "count=", jobs["count"])
    for job in jobs["jobs"]:
        print(f" - {job['source']}: {job['title']} @ {job['company']}")


if __name__ == "__main__":
    asyncio.run(main())
