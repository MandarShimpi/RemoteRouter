"""FastAPI application entry point for Phases 1–3 (remote job aggregator).

Inspired by naukri247's architecture: supports persistent storage via
SQLAlchemy/PostgreSQL, scheduled refreshes, and a clean API surface.
"""

from __future__ import annotations

import logging
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import router
from app.config import get_settings, Settings
from app.sources.arbeitnow import ArbeitnowAdapter
from app.sources.jobicy import JobicyAdapter
from app.sources.remoteok import RemoteOKAdapter
from app.sources.wwr import WWRAdapter
from app.store import JobStore

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    store = JobStore(
        settings,
        [
            JobicyAdapter(settings),
            RemoteOKAdapter(settings),
            WWRAdapter(settings),
            ArbeitnowAdapter(settings),
        ],
    )
    app.state.store = store
    try:
        await store.refresh()
    except Exception:
        logger.exception("Initial refresh failed; /api/jobs will retry on request")
    yield


# Host: 0.0.0.0 for Docker/Render; port from PORT env var (Render provides it)
host = os.getenv("HOST", "0.0.0.0")
port = int(os.getenv("PORT", "8000"))

app = FastAPI(
    title="RemoteRouter API",
    version="0.1.0",
    description="Remote technology job discovery — Phase 1, 2, 3 data layer.",
    lifespan=lifespan,
    # Native logging is disabled: the installed opentelemetry-api version has an
    # incompatible get_logger() signature. We don't need request telemetry here.
    telemetry={"tracing": False, "metrics": False, "logs": False},
)
app.add_middleware(
    CORSMiddleware,
    # Production CORS: allow the rendered URL and localhost for dev.
    # In production Render injects the dyno URL; we fall back to localhost only.
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_methods=["GET"],
    allow_headers=["*"],
)
app.include_router(router, prefix="/api")


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host=host, port=port)