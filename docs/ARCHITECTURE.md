# Architecture — HackGrade

## 1. System Overview

```
[Submission Portal]
        │  (PDF upload, metadata: team name, track)
        ▼
[Ingestion Service] ──► validate (encrypted? blank? >12 slides?)
        │
        ▼
[PDF → Image Renderer] (PyMuPDF, 150 DPI, capped at 12 slides)
        │
        ▼
[Evaluation Engine] ──► 3x parallel Gemini Flash vision calls (temp 0.2)
        │                    │
        │                    └─► Structured JSON per pass (Pydantic-validated)
        ▼
[Backend Scoring Aggregator]
        │  - criterion-level median across 3 passes
        │  - buzzword penalty applied post-hoc (never LLM-summed)
        │  - stdev computed per submission
        ▼
[Triage Router] ──► Tier A / Tier B / Tier C / Processing Error
        │
        ▼
[Postgres/Supabase] (submissions, scores, audit trail, council overrides)
        │
        ▼
[Council Dashboard] (Next.js) ──► human confirm/override on every tier
```

## 2. Component Breakdown

### 2.1 Ingestion Service
- Accepts PDF only (enforced client-side + server-side re-validation).
- Rejects: non-PDF, >12 slides (configurable), encrypted, 0-byte/corrupt.
- Stores original file in object storage (Supabase Storage), returns `submission_id`.

### 2.2 PDF → Image Renderer
- Library: PyMuPDF (`fitz`).
- Zoom matrix `2.0` → ~150 DPI, JPEG output.
- Runs synchronously per file at upload time (not at grading time) to decouple rendering failures from evaluation failures.

### 2.3 Evaluation Engine
- Model: `gemini-2.5-flash` (multimodal).
- 3 parallel passes per deck, `temperature=0.2`.
- Structured output via `response_schema` (Pydantic model — see `SCHEMA.md` equivalent embedded in code, not duplicated here).
- Retry: 2 retries with exponential backoff per pass; a pass that still fails after retries does not silently drop — the whole submission routes to `TIER_PROCESSING_ERROR`.
- Concurrency capped at 5 parallel requests batch-wide (rate-limit safety).

### 2.4 Backend Scoring Aggregator
Rules (hard-coded, not LLM-controlled):
- Per criterion: `median(pass_1, pass_2, pass_3)`.
- Feasibility adjustment: `max(0, median_feasibility - median_buzzword_penalty)`.
- Total score = sum of adjusted criterion medians (backend-computed, not LLM-computed).
- `score_stdev` computed across the 3 raw pass totals (not the per-criterion medians) — used for variance-based escalation.

### 2.5 Triage Router
Deterministic rule order (evaluated top to bottom, first match wins):
1. `missing_mandatory_elements` non-empty → `TIER_C_DETERMINISTIC_DEFECT`
2. `score_stdev >= 4.5` → `TIER_B_HIGH_VARIANCE_REVIEW`
3. `final_score >= tier_a_cutoff AND not is_circular_or_unsubstantiated` → `TIER_A_SHORTLIST`
4. `final_score <= tier_b_low_cutoff` → `TIER_B_FAST_REJECT_QUEUE` (still requires human click)
5. else → `TIER_B_COUNCIL_REVIEW`

`tier_a_cutoff` and `tier_b_low_cutoff` are runtime-configurable (set via Calibration Mode, not hardcoded).

### 2.6 Data Layer
Core tables:
- `submissions` — id, team_name, track, file_url, uploaded_at, status
- `evaluation_runs` — id, submission_id, pass_number, raw_json, created_at
- `evaluation_results` — id, submission_id, criterion_medians (jsonb), final_score, stdev, tier, missing_elements, buzzword_penalty
- `council_actions` — id, submission_id, reviewer_id, action (confirm/override/reject), notes, timestamp
- `calibration_runs` — id, dataset_label, ai_score, human_score, judge_id, spearman_result

### 2.7 Council Dashboard
- Next.js + Tailwind.
- Views: Queue (filterable by tier/track/stdev), Detail (slide images + full evaluation JSON rendered as strengths/weaknesses/reasoning), Calibration (correlation charts, threshold sliders).
- All state-changing actions (confirm, override, reject) write to `council_actions` — nothing is destructive/silent.

## 3. Data Flow Guarantees

- **No silent failures**: every submission ends in one of {Tier A, Tier B (3 sub-types), Tier C, Processing Error} — never unprocessed with no trace.
- **No LLM-computed final scores**: all arithmetic happens in the backend aggregator.
- **No automated final rejection**: every tier terminates in a required human action before a result is "final" (see PRD §5).
- **Audit trail**: raw JSON from all 3 passes is retained per submission, not just the representative/median pass — full traceability for disputes.

## 4. Scaling Notes (for future rounds)
- Current design targets 100–150 decks/run. At current sizing (~$0.25, ~3–4 min for 100 decks at concurrency=5), this comfortably re-runs if thresholds are adjusted post-calibration.
- If submission volume grows 5–10x, move ingestion + evaluation to a queue (e.g., Supabase Edge Functions + a job queue) rather than a synchronous batch script.
