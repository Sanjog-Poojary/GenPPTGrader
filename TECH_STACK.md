# Tech Stack — HackGrade

## Frontend
- **Next.js** (App Router) — council dashboard, admin views, calibration UI.
- **Tailwind CSS** — styling, consistent with QuestIT's existing design conventions.
- **shadcn/ui** — table, tabs, dialog components for the review queue.
- Dark UI (glassmorphic panels, neon-blue accents) — consistent with your established design language across QuestIT/Atmos projects. No purple.

## Backend
- **FastAPI** (Python) — evaluation pipeline orchestration, ingestion endpoints.
  - Chosen over Next.js server actions because the PDF rendering (PyMuPDF) and async batch evaluation logic are Python-native and benefit from `asyncio.gather` + semaphore-based concurrency control.
- **Pydantic** — strict schema contracts for LLM structured output (`response_schema`) and for internal data validation.

## AI / Evaluation
- **Gemini 2.5 Flash** (multimodal) via `google-genai` SDK.
  - Chosen for cost (~$0.25 for 100 decks × 3 passes) and native structured JSON output support.
  - `temperature=0.2` for scoring consistency across passes.
- Alternative considered: GPT-4o-mini / Claude Haiku — viable swaps if you want provider redundancy later; schema is provider-agnostic (standard JSON schema), only the SDK call changes.

## Document Processing
- **PyMuPDF (`fitz`)** — PDF → JPEG image rendering at 150 DPI (zoom matrix 2.0).
- **PDF-only submission policy** — explicitly does NOT use LibreOffice headless PPTX conversion in production (font/layout/SVG rendering drift degrades vision model input quality). Enforce PDF export at the submission portal level (standard on Devfolio/Unstop-style forms).

## Storage & Database
- **Supabase** (Postgres + Storage + Auth)
  - Storage: original submission PDFs.
  - Postgres: submissions, evaluation_runs, evaluation_results, council_actions, calibration_runs (see Architecture doc §2.6).
  - Auth: council reviewer login (magic link or QuestIT SSO if available).

## Calibration & Analytics
- **NumPy / SciPy** (`scipy.optimize`, `scipy.stats.spearmanr`) — only invoked if default rubric weights fail the correlation/recall check in Calibration Mode (see PRD §4.5). Not part of the default runtime path.
- **statistics** (Python stdlib) — median/stdev aggregation in the core scoring pipeline.

## Infra / Ops
- Deployment: Vercel (frontend) + a lightweight Python host (Railway/Render/Fly.io) for the FastAPI evaluation service, or Supabase Edge Functions if migrating off a standalone backend.
- Concurrency control: `asyncio.Semaphore(5)` for batch evaluation runs, tuned to Gemini API tier RPM limits.
- Secrets: Gemini API key, Supabase service role key — environment variables only, never committed (see AGENTS.md safety guardrails).

## Explicitly Rejected / Deferred
- **python-pptx (text-only extraction)** — rejected as primary parser; misses architecture diagrams and visual content, which carries significant rubric signal (Implementation Depth criterion).
- **LibreOffice headless PPTX→PDF conversion** — rejected for production; PDF-only submission sidesteps this entirely.
- **Fully autonomous grading (no human-in-loop)** — rejected per Zero Automated Rejection Policy (PRD §5).
