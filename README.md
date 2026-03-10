# Backend Engineering Take-Home Assessment

This repository contains two standalone services:

- **python-service** — FastAPI + Python: Mini Briefing Report Generator (Part A)
- **ts-service** — NestJS + TypeScript: Candidate Document Intake + Async Summary (Part B)

## Prerequisites

- **Python 3.11+** (for python-service)
- **Node.js 18+** and npm (for ts-service)
- **PostgreSQL** (both services; default ports 5432 for briefings, 5433 for candidates — or set via env)
- **Redis** (for ts-service queue/worker; default port 6379)

## Setup

### 1. Python service (Part A)

```bash
cd python-service
python3 -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -e .
```

Create a database and set the connection URL (optional; default below):

```bash
export DATABASE_URL=postgresql+asyncpg://postgres:postgres@localhost:5432/briefings
```

### 2. TypeScript service (Part B)

```bash
cd ts-service
npm install
```

Create a database for candidates and set environment variables (optional):

```bash
export DB_HOST=localhost
export DB_PORT=5433
export DB_USER=postgres
export DB_PASSWORD=postgres
export DB_NAME=candidates
export REDIS_HOST=localhost
export REDIS_PORT=6379
```

For **summary generation (LLM)** you must set:

```bash
export GEMINI_API_KEY=your_gemini_api_key
```

Get a free API key from [Google AI Studio](https://aistudio.google.com/). Do not commit this key.

### LLM provider (Part B summary generation)

- **Provider used:** Google Gemini (via `@google/generative-ai`). The app uses the **Gemini API**; you can use a free key from [Google AI Studio](https://aistudio.google.com/).
- **How to configure locally:** Set `GEMINI_API_KEY` in your environment (or in a `.env` file in `ts-service/`). Optional: `GEMINI_MODEL` (default `gemini-1.5-flash`).
- **Assumptions / limitations:** Summary generation runs only when Redis and the Nest app are running; the worker shares the same process. Malformed or invalid LLM JSON is caught and stored as a failed summary with `errorMessage`. Tests use a fake provider and do not call the real API.

## How to run both services

### Python service (Part A)

```bash
cd python-service
source .venv/bin/activate
# Run migrations first (see below)
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

API base: `http://localhost:8000`

### TypeScript service (Part B)

```bash
cd ts-service
npm run start:dev
```

API base: `http://localhost:3001`

**Note:** Summary generation runs in a background worker. The Nest app and the worker run in the same process; ensure Redis is running so the queue can process jobs.

## How to run migrations

### Python service (Alembic)

```bash
cd python-service
source .venv/bin/activate
# Ensure PostgreSQL is running and DATABASE_URL is set
alembic upgrade head
```

To create a new migration:

```bash
alembic revision --autogenerate -m "description"
```

### TypeScript service (TypeORM)

Build first, then run migrations:

```bash
cd ts-service
npm run build
npx typeorm migration:run -d dist/data-source.js
```

Or with ts-node (if configured):

```bash
npx ts-node -r tsconfig-paths/register ./node_modules/typeorm/cli.js migration:run -d src/data-source.ts
```

**Initial setup for Part B:** After migrations, create a workspace and a candidate so you can upload documents and request summaries:

```bash
# Create workspace
curl -X POST http://localhost:3001/setup/workspaces -H "Content-Type: application/json" -d '{"name":"My Workspace"}'
# Use the returned workspace id (e.g. w1)
curl -X POST http://localhost:3001/setup/workspaces/WORKSPACE_ID/candidates
# Use the returned candidate id for POST /candidates/:candidateId/documents and summary endpoints
```

All candidate endpoints require the header: `x-workspace-id: WORKSPACE_ID`.

## How to run tests

### Python service

```bash
cd python-service
source .venv/bin/activate
pytest
```

Uses in-memory SQLite; no PostgreSQL required for tests.

### TypeScript service

```bash
cd ts-service
npm test
```

Tests use mocks; no live LLM or Redis required.

## API overview

### Part A — Briefing Report (Python)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/briefings` | Create a briefing (JSON body: companyName, ticker, sector, analystName, summary, recommendation, keyPoints, risks, metrics) |
| GET | `/briefings/{id}` | Get briefing by id |
| POST | `/briefings/{id}/generate` | Generate report and mark as generated |
| GET | `/briefings/{id}/html` | Get rendered HTML report (must have been generated first) |

### Part B — Candidate Documents & Summaries (TypeScript)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/candidates/:candidateId/documents` | Upload a document (body: documentType, fileName, storageKey, rawText). Header: `x-workspace-id` |
| POST | `/candidates/:candidateId/summaries/generate` | Queue summary generation (202 Accepted). Header: `x-workspace-id` |
| GET | `/candidates/:candidateId/summaries` | List summaries. Header: `x-workspace-id` |
| GET | `/candidates/:candidateId/summaries/:summaryId` | Get one summary. Header: `x-workspace-id` |

## Assumptions and tradeoffs

- **Part A:** No starter repo was provided; project layout (FastAPI, SQLAlchemy, Alembic, Jinja2) was chosen to match the spec. Request body uses camelCase as in the spec; response uses snake_case.
- **Part B:** No starter repo was provided; NestJS, TypeORM, BullMQ, and a single Gemini-based provider were implemented. Workspace/candidate creation is done via minimal `/setup` endpoints so the app is runnable without seed scripts. Access control is enforced via `x-workspace-id` header and a guard that ensures the candidate belongs to that workspace.
- **LLM:** Only Gemini is implemented. Provider is abstracted so a different LLM can be swapped in. Tests use a fake provider (no live API calls).
- **Databases:** Python and TypeScript use separate DBs by default (ports 5432 and 5433) to avoid clashes when running locally.

## Verification checklist

- **Part A:** Run `pytest` in python-service (uses in-memory SQLite). With PostgreSQL and migrations applied, create a briefing via POST /briefings, then POST .../generate and GET .../html to confirm HTML is returned.
- **Part B:** Run `npm test` in ts-service. With PostgreSQL, Redis, and migrations applied, create a workspace and candidate via /setup, then POST a document, POST .../summaries/generate, and poll GET .../summaries until status is completed (requires GEMINI_API_KEY for real LLM) or use the fake provider in tests.
- **Access control:** For Part B, omit or change `x-workspace-id` to get 403 when the candidate belongs to another workspace.
