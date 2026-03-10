# Design and Implementation Notes

## Design decisions

### Part A (FastAPI / Briefing Report)

- **Data model:** One `briefings` table plus `briefing_points`, `briefing_risks`, and `briefing_metrics` with foreign keys and indexes. Points and risks use an `ord` column for display order; metrics enforce unique names per briefing via a unique index.
- **Validation:** All rules (required fields, min key points/risks, unique metric names, ticker normalization) are implemented in Pydantic schemas so validation is consistent and returns clear 422 responses.
- **Report generation:** A dedicated formatter builds a view model from DB entities (title, sections, generated timestamp). The HTML template uses Jinja2 with autoescaping; no raw string concatenation. Generation is marked by setting `generated_at` on the briefing.
- **API:** Request body uses camelCase (companyName, keyPoints, etc.) to match the spec; responses use snake_case. All four required endpoints are implemented.

### Part B (NestJS / Candidate Intake + Summary)

- **Data model:** `workspaces`, `candidates` (with workspace_id), `candidate_documents`, and `candidate_summaries`. Summary status is `pending` | `completed` | `failed` with optional score, strengths, concerns, summary, recommendedDecision, provider, promptVersion, and errorMessage.
- **Access control:** Recruiters are scoped by workspace. The API expects an `x-workspace-id` header; `WorkspaceGuard` ensures the requested candidate belongs to that workspace and returns 403 otherwise.
- **Async flow:** Requesting a summary creates a pending summary record and enqueues a job. A BullMQ processor loads the candidate’s documents, calls the summarization provider, validates the structured output, and updates the summary to completed or failed. No LLM call is made in the request cycle.
- **Provider abstraction:** `SummarizationProvider` interface with `generateCandidateSummary(input)`. The Gemini implementation is in a separate class; tests inject a `FakeSummarizationProvider`. Invalid or malformed LLM output is caught and stored as a failed summary with an error message.

## Schema decisions

- **Part A:** `briefing_points` has `is_risk` for possible reuse; in this scope only key points use it as false. Metrics are stored as separate rows for flexibility and unique naming per briefing.
- **Part B:** Summaries store provider and prompt version for traceability. JSONB is used for strengths/concerns to keep the schema simple while allowing variable-length arrays.

## What I would improve with more time

- **Part A:** Optional list endpoints (e.g. GET /briefings), pagination, and storing the rendered HTML in the DB or cache for GET /briefings/{id}/html to avoid re-rendering every time.
- **Part B:** Proper auth (JWT or session) and workspace membership instead of a single header; retries and dead-letter handling for the summary queue; rate limiting for LLM calls; more robust parsing and validation of Gemini output (e.g. Zod schema).
- **General:** Docker Compose for PostgreSQL and Redis; CI for tests and migrations; structured logging and request IDs.
