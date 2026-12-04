"""FastAPI application entry point for Phase 1 (data layer only)."""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import router
from app.config import get_settings
from app.sources.arbeitnow import ArbeitnowAdapter
from app.sources.jobicy import JobicyAdapter
from app.sources.remoteok import RemoteOKAdapter
from app.sources.wwr import WWRAdapter
from app.store import JobStore

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
logger = logging.getLogger(__name__)

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    store = JobStore(
        settings,
        [
            JobicyAdapter(settings),
            RemoteOKAdapter(settings),
            WWRAdapter(settings),
            ArbeitnowAdapter(settings),
        ],
    )
    app.state.settings = settings
    app.state.store = store
    try:
        await store.refresh()
    except Exception:
        logger.exception("Initial refresh failed; /api/jobs will retry on request")
    yield


app = FastAPI(
    title="RemoteRouter API",
    version="0.1.0",
    description="Remote technology job discovery — Phase 1 data layer.",
    lifespan=lifespan,
    # Native logging is disabled: the installed opentelemetry-api version has an
    # incompatible get_logger() signature. We don't need request telemetry here.
    telemetry={"tracing": False, "metrics": False, "logs": False},
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.cors_origins),
    allow_methods=["GET"],
    allow_headers=["*"],
)
app.include_router(router, prefix="/api")
