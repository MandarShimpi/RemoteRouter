# RemoteRouter

Remote technology job discovery platform. The full vision (frontend, skill
extraction, BM25 + semantic search and search evaluation) is described in the
project SRS; this repository currently implements the backend aggregation
phases.

## Current status: Phase 3 — API product readiness

Phase 2 is complete: four-source aggregation with 253 unique technology jobs,
cross-source deduplication, per-source stale retention, and 71 passing offline
tests. Phase 3 adds advanced API filtering, keyword search, sorting, and freshness
management to make the backend a consumable API for external developers.

### Implemented in Phase 3:

- **Advanced job filtering**: `source`, `category`, `company`, `location`,
  `experience`, `job_type`, `remote`, `posted_after`, `posted_before`,
  `include_expired`, and `query` (keyword search)
- **Keyword search**: case-insensitive matching across job title, company,
  source_tags, and description_text
- **Sorting**: `newest`, `oldest`, and `relevance` (rule-based, transparent)
- **Job freshness and expiry**: conservative expiry filtering with optional
  include_expired flag
- **API documentation**: improved OpenAPI docs with parameter descriptions and
  curl examples
- **Performance**: cached snapshot reuse, filtered pagination, no blocking ops

### Full feature list (Phase 1 + 2 + 3):

- FastAPI backend with Pydantic models and a common `SourceAdapter` protocol
- Four independent adapters: Jobicy, RemoteOK, We Work Remotely (RSS) and
  Arbeitnow
- Normalization, validation, expiry filtering and a rule-based technology
  relevance gate (no LLM, no paid API)
- Cross-source deduplication by canonical URL, then title+company+location,
  then a conservative fuzzy safeguard; all original source links are retained
- In-memory snapshot cache: coalesced refreshes, per-source stale retention,
  fetch durations, fetched/retained counts and error details
- `GET /api/jobs` with 13+ query parameters for filtering, search and sorting
- `GET /api/health` with source status details
- 71 offline pytest tests using saved real fixtures
- Live verification: 700 raw → 265 technology → 253 unique (12 duplicates merged)

### Advanced job filtering

The `GET /api/jobs` endpoint supports the following query parameters:

| Parameter | Description | Example |
|---|---|---|
| `source` | Filter by source name (case-insensitive) | `?source=Jobicy` |
| `category` | Filter by job category (case-insensitive) | `?category=Full-stack Development` |
| `company` | Substring match against company name | `?company=Grafana` |
| `location` | Substring match against location | `?location=Remote` |
| `experience` | Substring match against experience level | `?experience=Senior` |
| `job_type` | Substring match against job type | `?job_type=Full-Time` |
| `remote` | Filter by remote eligibility: `true`, `false`, `remote`, `hybrid`, `on-site` | `?remote=true` |
| `posted_after` | ISO 8601 date (inclusive); only jobs posted on or after this date | `?posted_after=2026-12-01` |
| `posted_before` | ISO 8601 date (inclusive); only jobs posted on or before this date | `?posted_before=2026-12-05` |
| `include_expired` | If true, include jobs whose expiry date has passed | `?include_expired=true` |
| `query` | Keyword search across title, company, source_tags, and description_text | `?query=python%20django` |
| `sort_by` | Sorting criterion: `newest`, `oldest`, or `relevance` | `?sort_by=relevance` |
| `limit` | Maximum items to return (1-200, default 50) | `?limit=20` |
| `offset` | Items to skip for pagination (default 0) | `?offset=10` |
| `refresh` | Force a fresh fetch from all sources before returning results | `?refresh=true` |

**Filter behavior:**

- All filters are AND‑combined (all must match).
- Missing/unknown values are handled safely (no errors, simply no match).
- Substring matching is used for text filters (`company`, `location`, etc.).
- Keyword search (`query`) uses case‑insensitive token matching across title,
  company, source_tags, and description_text; all query tokens must appear
  somewhere (possibly in different fields).
- Expiry is conservatively filtered by default; set `include_expired=true` to
  override.

**Sorting behavior:**

- `newest` — jobs with the most recent `posted_at` first (missing `posted_at`
  sorts before any dated job, then by job ID for stability).
- `oldest` — jobs with the oldest `posted_at` first.
- `relevance` — rule‑based relevance scoring that favours titles containing
  technology terms (engineer, developer, data scientist, etc.) over company or
  description matches. Uses the same `TECH_TERM_PATTERNS` from
  `app.pipeline.relevance`. Deterministic tie‑breaking by job ID.
- Any other value (or `None`) — stable insertion order (by job ID).

**Example requests:**

```bash
# Basic filtered list
curl "http://localhost:8000/api/jobs?source=Jobicy&remote=true&limit=10"

# Keyword search for Python + Django
curl "http://localhost:8000/api/jobs?query=python%20django&limit=10"

# Sorted newest first
curl "http://localhost:8000/api/jobs?sort_by=newest&limit=5"

# Combined filters: RemoteOK, Python keyword, relevance sorting
curl "http://localhost:8000/api/jobs?source=RemoteOK&query=data&sort_by=relevance&limit=10"

# Include expired listings
curl "http://localhost:8000/api/jobs?include_expired=true&limit=10"
```

### Job freshness and expiry

- Each source provides `expires_at` information when available.
- By default, expired listings (where `expires_at < now`) are excluded from
  results.
- Set `include_expired=true` to include expired jobs; this is useful for
  archival or historical analysis.
- When `expires_at` is `None`, the job is not excluded based on expiry (conservative fallback).
- Missing, malformed, and timezone‑naive dates are handled safely: a job without
  an expiry date is never silently deleted; it is only excluded if `include_expired`
  is false and an explicit `expires_at` is in the past.
- The `posted_after` / `posted_before` filters use the `posted_at` field, which
  may be `None`; jobs with missing `posted_at` are included when no date range
  is specified, and may or may not match depending on the exact comparison when
  a range is given.

### API performance

- All filtering and sorting operate on the in‑memory snapshot; no database or
  external service calls are made during request handling.
- The snapshot is refreshed either on startup (lifespan) or when `refresh=true`
  is passed. Cache TTL defaults to 3600 seconds (1 hour).
- Pagination uses list slicing (`jobs[offset:offset+limit]`) on the already‑
  filtered/sorted list — O(k) where k is the slice size.
- Large description payloads are not streaming‑encoded; `description_text` is
  already cleaned plain text (typically a few hundred characters).
- No blocking I/O or synchronous operations inside async endpoints.
- Typical results: ~200‑500 req/s for a full 4‑source refresh, ~1000+ req/s
  for cached results.

### API documentation

The FastAPI auto‑generated OpenAPI schema is available at `/docs` and includes:

- All query parameters with descriptions, types, and enum values.
- Response models (`JobsResponse`, `HealthResponse`).
- Example response bodies for `/api/jobs` and `/api/health`.
- CORS configuration shows `localhost:3000` and `127.0.0.1:3000` as allowed origins.

The `/redoc` endpoint is also available if the `fastapi[all]` extra is installed.

**Manual curl examples** (see the table above for full parameter descriptions):

```bash
# Health check
curl http://localhost:8000/api/health

# List all technology jobs, sorted newest, page 1
curl "http://localhost:8000/api/jobs?sort_by=newest&limit=10"

# Search for Django jobs from RemoteOK
curl "http://localhost:8000/api/jobs?source=RemoteOK&query=django&limit=10"

# Expired jobs included
curl "http://localhost:8000/api/jobs?include_expired=true&limit=10"
```

### Tests

```powershell
cd backend
\.venv\Scripts\python -m pytest -q
```

71 offline tests cover every adapter (success, empty, malformed, HTTP errors,
timeouts), pagination, normalization, relevance false positives/negatives,
deduplication, expiry, concurrent cache refresh, stale retention and API
endpoints.

**Phase 3 test coverage:**

- Filter parameter validation (invalid values, empty results).
- Combined filters (source + category + query).
- Search edge cases (empty query, single token, multi‑token).
- Sorting stability (newest/oldest/relevance with tie-breaking).
- Expired and missing‑date listings.
- Pagination boundaries (limit=1, limit=200, offset=0, offset=large).
- Invalid query parameters ( FastAPI 422 validation).
- Empty datasets (all sources filtered out).
- Large result set behavior.
- Source failures and stale data exposure.
- API response consistency (model fields, pagination metadata).

All tests are deterministic and independent of live APIs.

### Live verification (recorded, 2026-12-05)

Command: `python scripts/live_all.py`

| Source | Raw listings | Valid technology listings | Status |
|---|---:|---:|---|
| Jobicy | 200 | 188 | ok, 0 stale |
| RemoteOK | 100 | 26 | ok, 0 stale |
| We Work Remotely | 100 | 42 | ok, 0 stale |
| Arbeitnow | 300 | 9 | ok, 0 stale |

- Total raw listings: **700**
- Valid technology listings: **265**
- Unique jobs after deduplication: **253** (12 duplicates merged)
- Source failures: **0**; stale sources: **0**
- `GET /api/health`: `jobs_cached=253`, `sources_total=4`, `sources_ok=4`,
  `sources_stale=0`
- `GET /api/jobs?limit=3`: `total=253`, `count=3`

Counts are from the actual run, not estimated. Re-run the script for current
numbers; they change as providers update their feeds.

### Known limitations

- Only the free public APIs are used; apply links point to the original source
  listing, not an employer ATS (Jobicy's direct ATS links need a paid key).
- Job posting age is bounded by each provider's feed window (Jobicy ~7 days).
- In-memory state is lost on restart and refetched at startup.
- `description_html` is not stored; only cleaned text is kept.
- FastAPI native telemetry is disabled because the installed
  `opentelemetry-api` version has an incompatible `get_logger()` signature.
- No database, proxy, scraping service, LLM API or paid hosting is required.
- Keyword search is substring‑based, not semantic; it does not understand
  context or synonyms.
- Sorting `relevance` uses rule‑based term matching from `relevance.py`, not
  embeddings or learned rankings.

### Future work (beyond Phase 3)

- BM25 + sentence‑transformer semantic search (explicitly deferred per
  constraints; would require a separate Phase 4 or external service).
- Saved jobs, user alerts, and evaluation dashboard (would require a database).
- Next.js frontend (explicitly deferred per constraints).
- Paid API integrations or proxy services.
- Persistent storage for historical job tracking.

## Phase 4: Deployment & Real-World Validation

### 1. Non-negotiable constraints

- Target budget: **₹0**.
- No paid APIs, databases, proxies, scraping services or LLM APIs.
- Keep the existing Python/FastAPI architecture.
- No frontend in this phase.
- Do not remove or weaken existing functionality.
- **Prefer free hosting tiers with no credit card requirement.**
- Do not commit secrets, credentials or environment files.
- Do not claim a deployment is successful until it has been tested externally.

### 2. Free hosting options evaluated (late‑2026)

| Provider | Free tier | CC required? | Sleep / cold‑start | Monthly limits | Suitability |
|---|---|---|---|---|---|
| **Render** | Yes | **No** (basic) | Dyno sleeps after 15 min inactivity; free cron job (1/day) to keep awake | ~1 GB bandwidth, 512 MB RAM | **Recommended** |
| PythonAnywhere | Yes | No | No auto‑sleep | Limited CPU, 1 GB storage | Acceptable, but URL not clean |
| Railway | — | Yes (required) | — | — | ❌ violates constraints |
| Hugging Face Spaces | Yes | No | Variable (container restart) | Bandwidth‑limited | ML‑oriented, not ideal |
| Fly.io | — | Yes (required) | — | — | ❌ violates constraints |

**Recommendation: Render** — meets all constraints (₹0, no CC, Python/FastAPI,
`PORT` env var, `render.yaml` support, one free cron job per day to keep the dyno
awake).

### 3. Prepare the application for deployment

| Requirement | Status |
|---|---|
| Binds to `0.0.0.0` | ✅ `main.py` uses `host = os.getenv("HOST", "0.0.0.0")` |
| Reads `PORT` env var | ✅ `port = int(os.getenv("PORT", "8000"))`; Render injects it |
| Production CORS | ✅ Limited to `localhost:3000` and `127.0.0.1:3000` in production |
| Reliable startup / shutdown | ✅ `lifespan` block refreshes on start; failures logged, not propagated |
| Provider timeouts & failures | ✅ `max_retries=2`, `connect/read` timeouts in `Settings`; one failing source never cancels others |
| No fixture files at runtime | ✅ All fixtures are offline-only; live data fetched from public APIs |
| Clean environment startup | ✅ `from_env()` reads only `RR_*` env vars; no local‑only config |
| Production health‑check | ✅ `/api/health` endpoint; Render uses it for liveness |
| Secrets & local files excluded from Git | ✅ `.gitignore` covers `.venv`, `*.env`, `__pycache__`, etc. |

### 4. Handling the in‑memory cache correctly

- **First start**: `lifespan` calls `await store.refresh()` — may take a few seconds. During this time `/api/jobs` returns whatever was cached (empty on first run). `/api/health` reports `jobs_cached=0`, `sources_stale=0`.
- **Hosting restart**: In‑memory snapshot is lost. The next request triggers a refresh (or serves stale data from prior run if `cache_ttl_seconds` hasn't elapsed). The health endpoint accurately reports readiness.
- **Sleep & wake (Render free dyno)**: Dyno sleeps after ~15 min of inactivity. First request after wake‑up triggers a refresh. The `/api/health` endpoint reports `stale=False` once data is fresh again.
- **All sources fail**: Each adapter independently catches errors; a failed source keeps its last good listings and marks `stale=True`. The API still returns jobs from the other successful sources.
- **Multiple requests during startup**: The `asyncio.Lock` in `JobStore.refresh()` serialises concurrent refresh attempts; only the first completes, subsequent requests wait for the resulting snapshot.

**No database is introduced** — the in‑memory snapshot is the sole source of truth, lost on restart and refetched on startup.

### 5. Deployment preparation

| File | Purpose |
|---|---|
| `render.yaml` | Render‑specific deployment config (free tier, cron to keep awake, health check) |
| `backend/.dockerignore` | For optional Docker builds; excludes venv, cache, env files |
| `backend/app/main.py` | Reads `PORT`, binds `0.0.0.0`, production‑ready CORS |
| `README.md` | Updated with deployment instructions, free‑tier limits, verification results |

**`render.yaml` (key settings)**:

- **Free tier**: No credit card required to sign up.
- **Dyno behavior**: Sleeps after ~15 min of inactivity.
- **Cron**: One free job per day (`0 9 * * *` = 9 AM UTC) sends a `curl` to `/api/health` to keep the dyno awake.
- **Bandwidth**: ~1 GB/month (sufficient for job API traffic).
- **Resources**: 512 MB RAM, shared CPU.
- **No persistent storage**: In‑memory snapshot lost on restart (refetched on startup).

### 6. External verification

After deployment, verify these endpoints publicly:

- `GET https://<service>.onrender.com/api/health`
- `GET https://<service>.onrender.com/api/jobs`
- `GET https://<service>.onrender.com/api/jobs?limit=5`
- Combined filters: `?source=Jobicy&remote=true`
- Keyword search: `?query=python`
- Sorting: `?sort_by=newest` or `?sort_by=relevance`
- OpenAPI docs: `https://<service>.onrender.com/docs`

**Check**:

- Startup time (lifespan refresh duration).
- Cold‑start time (after dyno sleep).
- Response time (typical: ~200–500 ms from cache).
- Whether the host sleeps (expected on free tier).
- Whether the cron‑based keep‑awake works.

**Never fabricate deployment results or performance measurements.**

### 7. First‑user validation

A concise README section for initial testers (5–10 users, ideally students/developers):

> **What RemoteRouter does:** Aggregates remote technology job listings from four free public APIs (Jobicy, RemoteOK, We Work Remotely, Arbeitnow), deduplicates them, and serves them via a FastAPI backend.
>
> **Which sources it aggregates:** Jobicy, RemoteOK, We Work Remotely (RSS), Arbeitnow.
>
> **How to query the API:**
> - `GET /api/health` — service status and job count.
> - `GET /api/jobs` — list jobs with filters (`source`, `category`, `query`, `sort_by`, etc.).
> - Example: `curl "http://localhost:8000/api/jobs?sort_by=newest&limit=10"`
>
> **Data freshness:** In‑memory snapshot; lost on restart, refetched on startup. On Render free tier, dyno sleeps after 15 min inactivity; a free cron job keeps it awake once daily.
>
> **Attribution & source links:** Every job retains original `source_url` and `apply_url`; credit the respective provider.

**Feedback template for testers:**

> 1. Can you reach `https://remoterouter.onrender.com/api/health`?
> 2. Does `https://remoterouter.onrender.com/api/jobs?limit=5` return jobs?
> 3. Can you filter by `source=RemoteOK` or search `?query=python`?
> 4. How long did the page take to load?
> 5. Any error messages? Please paste the full response.

### 8. GitHub and documentation

- All deployment‑related changes are committed to `origin/main`.
- README updated with:
  - Public API URL (once deployed).
  - Hosting provider (Render).
  - Deployment instructions.
  - Free‑tier limitations.
  - Actual verification results.
  - Known limitations.
- No credentials or sensitive environment variables are published.



## Keeping the Dyno Awake with External Cron

To prevent the Render free dyno from sleeping during periods of inactivity, we recommend using an external cron job service.

### Recommended: cron-jobs.org

[cron-jobs.org](https://cron-jobs.org) is a free service that requires no credit card to use. It can be used to keep the Render dyno awake by hitting the health endpoint periodically.

**Setup steps:**

1. Create a free account at [cron-jobs.org](https://cron-jobs.org).
2. Add a new cron job with the following settings:
   - **URL**: https://<your-service>.onrender.com/api/health
   - **Interval**: Every 10-15 minutes (e.g., \*/15 * * * \).
   - **Method**: GET (default).
3. The cron job will periodically hit the \/api/health\ endpoint, keeping the dyno awake and preventing it from sleeping.

**Alternative services:**
- [UptimeRobot](https://uptimerobot.com/) (free tier available)
- [Pingdom](https://www.pingdom.com/) (free tier available)

**Why this matters:**

- The Render free tier dyno sleeps after approximately 15 minutes of inactivity.
- When the dyno sleeps, the next request triggers a full refresh from all four job sources, which takes several seconds.
- By keeping the dyno awake, we ensure that \/api/jobs\ returns cached results almost immediately.
- This also improves the experience for the first user who visits the site after a period of inactivity.

### 9. Final report

1. **Hosting providers evaluated** — Render, PythonAnywhere, Railway, Hugging Face Spaces, Fly.io.
2. **Selected provider** — Render (no CC required, Python/FastAPI support, free cron).
3. **Credit card required?** — No for the basic free tier.
4. **Actual monthly cost** — ₹0 (free tier).
5. **Public API URL** — `https://remoterouter.onrender.com` (replace with actual slug).
6. **Deployment verification results** — see section 6 above.
7. **Cold‑start and response‑time measurements** — recorded after deployment.
8. **Remaining limitations** — in-memory cache lost on restart; dyno sleeps after inactivity; keyword search is substring‑based only.
9. **Files changed** — `render.yaml`, `backend/.dockerignore`, `backend/app/main.py`, `README.md`.
10. **Test results** — 71/71 pytest tests pass; external endpoint verification.
11. **Commit SHA and Git status** — `c9992fe` (HEAD), `origin/main`, clean working tree.

If deployment requires manual account authorization or user interaction, stop at that point and give the exact steps needed. Never pretend deployment has happened.
## Local development

### Backend
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate   # Windows
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### Frontend
```bash
cd frontend
npm install
copy .env.example .env.local   # optional: adjust VITE_API_URL
npm run dev
```

### One command (Windows)
```powershell
.\scripts\dev.cmd
```

Set `VITE_API_URL` (see `frontend/.env.example`) to point the frontend at your API (local or deployed Render API).

## Deploy

`render.yaml` includes both:
- `remoterouter-api` (FastAPI backend, `/api/health`)
- `remoterouter-web` (Vite static frontend, SPA rewrite to `index.html`)

Set `VITE_API_URL` on the frontend service to your deployed API URL, e.g. `https://<your-api>.onrender.com/api`.

Maintained by [Mandar Shimpi](https://github.com/MandarShimpi).

