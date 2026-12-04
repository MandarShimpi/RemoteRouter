# RemoteRouter

Remote technology job discovery platform. The full vision (FastAPI + Next.js +
NLP-powered hybrid search) is described in the project SRS; this repository is
being built in phases.

## Current status: Phase 1 — FastAPI + Jobicy data layer

Implemented:

- Python environment and pytest setup
- Common Pydantic `Job` schema
- Jobicy public API adapter with timeouts, `Retry-After` handling and cursor pagination
- Normalization of source-provided facts (no inference)
- In-memory snapshot cache with source health and stale-on-failure behavior
- `GET /api/jobs` and `GET /api/health`
- Offline unit tests using a saved, real Jobicy response

Not implemented yet: frontend, embeddings, BM25, skill extraction, deduplication
across sources, other source adapters, search endpoints and evaluation dashboard.

## Local setup

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
.\.venv\Scripts\python -m uvicorn app.main:app --reload --port 8000
```

API: `http://localhost:8000/api/jobs` · docs: `http://localhost:8000/docs`

Configuration is via `RR_*` environment variables; see `backend/.env.example`.
No `.env` loader is used in Phase 1.

## Tests

```powershell
cd backend
.\.venv\Scripts\python -m pytest -q
```

Tests use saved response fixtures and never call live APIs. `pytest.ini` sets
`asyncio_mode = auto`.

## Manual checks (live API, not part of CI)

```powershell
cd backend
.\.venv\Scripts\python scripts\capture_fixture.py   # refresh the saved fixture
.\.venv\Scripts\python scripts\live_smoke.py        # fetch real listings
```

## Phase 1 verification (recorded)

- `pytest -q`: **21 passed** — adapter, normalization, store isolation, API.
- `scripts/live_smoke.py`: **200 real Jobicy jobs** fetched over 2 cursor pages.
- Live server: `GET /api/health` → `jobs_cached=200`, `stale=false`;
  `GET /api/jobs?limit=3` → `total=200`, source `Jobicy` ok with 200 jobs.
- Saved fixture `backend/tests/fixtures/jobicy_sample.json` contains 5 real
  listings captured from the public API and is used by offline tests.

## Data-source terms

Jobicy's public API requires clear attribution and a link back to the source
listing. Its free tier returns the Jobicy listing URL rather than the employer
ATS URL, so `apply_url` points to the original listing. Remotive is deliberately
not integrated: its notice restricts republishing to third-party aggregators.
Source terms can change; re-check them before any public deployment.

## Known Phase 1 limitations

- Only Jobicy is integrated; one source means no cross-source deduplication yet.
- Unknown fields remain `None` or `Other Technology` — the SRS forbids inference.
- The in-memory snapshot is lost on restart and refetched at startup.
- `description_html` is intentionally not stored in Phase 1; only cleaned text is.
- CORS allows only localhost origins; configure `cors_origins` for deployment later.
- FastAPI native telemetry is disabled (`:165`) because the installed
  `opentelemetry-api` has an incompatible `get_logger()` signature. No request
  metrics are needed at this stage.
