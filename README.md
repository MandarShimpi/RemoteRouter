# RemoteRouter

Remote technology job discovery platform. The full vision (frontend, skill
extraction, BM25 + semantic search and search evaluation) is described in the
project SRS; this repository currently implements the backend aggregation
phases.

## Current status: Phase 2 — four-source aggregation

Implemented:

- FastAPI backend with Pydantic models and a common `SourceAdapter` protocol
- Four independent adapters: Jobicy, RemoteOK, We Work Remotely (RSS) and
  Arbeitnow
- Normalization, validation, expiry filtering and a rule-based technology
  relevance gate (no LLM, no paid API)
- Cross-source deduplication by canonical URL, then title+company+location,
  then a conservative fuzzy safeguard; all original source links are retained
- In-memory snapshot cache: coalesced refreshes, per-source stale retention,
  fetch durations, fetched/retained counts and error details
- `GET /api/jobs`, `GET /api/health`, plus `/docs`
- 71 offline pytest tests using saved real fixtures

Not implemented yet: frontend, embeddings, BM25, semantic search, skill
extraction, search evaluation dashboard, user accounts and alerts.

## Architecture

```
app/main.py          FastAPI app, CORS, four adapters in the lifespan refresh
app/api/routes.py    thin endpoints
app/store.py         cached snapshot, concurrency control, stale retention
app/sources/         one adapter per provider + shared HTTP retry helper
app/pipeline/        normalize, relevance, dedupe (no NLP yet)
app/models.py        Job, SourceStatus, SourceReference, responses
```

No source logic lives in route handlers. One failing adapter never cancels the
others: `asyncio.gather(..., return_exceptions=True)` plus per-adapter
`try/except`, and a failed source keeps its own last successful listings marked
`stale`.

## Sources, terms and limitations

| Source | Integration | Notes |
|---|---|---|
| Jobicy | `https://jobicy.com/api/jobs` | Free, no key. Cursor pagination, 7-day window, 30 req/s. Credit Jobicy and link to the source listing. |
| RemoteOK | `https://remoteok.com/api` | Free, no key. First array entry is a legal notice. Tags are inconsistent and are kept as source tags only. Terms require a follow link back to RemoteOK; our attribution link has no `nofollow`. |
| We Work Remotely | `https://weworkremotely.com/remote-jobs.rss` | RSS `ttl=60`, so the 1-hour cache respects it. Company is parsed from the `Company: Role` title; region, category, type, publication and expiry are parsed from feed fields. |
| Arbeitnow | `https://www.arbeitnow.com/api/job-board-api` | Free, no key. Only `remote: true` records are accepted; `created_at` is Unix seconds. Missing salary/level fields stay unknown. |

Remotive is not integrated: its notice restricts republishing to third-party
aggregators. Provider terms can change; re-check them before public deployment.

The relevance gate is rule-based and conservative. Ambiguous title words
(`data`, `research`, `test`, `web`, `platform`, `systems`) require at least two
distinct technical terms from the title/description/tags. Non-technology
disciplines (civil, structural, forensic, clinical, marketing, etc.) are
rejected even when a title contains "Engineer" or "AI", unless a narrow
technical-role override applies (e.g. "Sales Engineer", "Statistical
Programming", "Solutions Architecture").

## Local setup

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
.\.venv\Scripts\python -m uvicorn app.main:app --reload --port 8000
```

API: `http://localhost:8000/api/jobs` · docs: `http://localhost:8000/docs`

Configuration is via `RR_*` environment variables; see `backend/.env.example`.
No `.env` loader is used. Cache TTL defaults to 3600 seconds; source URLs,
timeouts and page sizes are configurable.

## Tests

```powershell
cd backend
.\.venv\Scripts\python -m pytest -q
```

71 offline tests cover every adapter (success, empty, malformed, HTTP errors,
timeouts), pagination, normalization, relevance false positives/negatives,
deduplication, expiry, concurrent cache refresh, stale retention and API
endpoints. Tests use saved fixtures in `backend/tests/fixtures/` and never call
live APIs.

To refresh fixtures (one live request per provider, truncated):

```powershell
cd backend
.\.venv\Scripts\python scripts\capture_all_fixtures.py
```

## Live verification (recorded, 2026-12-05)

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

## Known limitations

- Only the free public APIs are used; apply links point to the original source
  listing, not an employer ATS (Jobicy's direct ATS links need a paid key).
- Job posting age is bounded by each provider's feed window (Jobicy ~7 days).
- In-memory state is lost on restart and refetched at startup.
- `description_html` is not stored; only cleaned text is kept.
- FastAPI native telemetry is disabled because the installed
  `opentelemetry-api` version has an incompatible `get_logger()` signature.
- No database, proxy, scraping service, LLM API or paid hosting is required.

## Future work

Skill extraction, categorization refinement, BM25 + sentence-transformer
semantic search with measured hybrid ranking, an evaluation dashboard, saved
jobs, alerts and a Next.js frontend.
