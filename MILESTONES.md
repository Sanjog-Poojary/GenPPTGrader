# MILESTONES.md — HackGrade Goal Queue

This is the goal queue `AGENTS.md` §2 (The Loop) executes against, one goal at a time, in order. Each goal has a fixed shape: **Depends on / Scope / Exit Criteria**. Do not start a goal until its dependencies are checked off. Do not touch files outside a goal's Scope.

Checkbox convention: `[ ]` not started, `[~]` in progress / blocked, `[x]` done (self-verified per AGENTS.md §3).

---

## M0 — Project Setup

- [x] **Depends on:** nothing
- **Scope:** repo scaffolding only — Next.js app, FastAPI app skeleton, Supabase project + `.env.example`. No business logic.
- **Exit Criteria:**
  - [x] Next.js app builds and runs locally with a placeholder page.
  - [x] FastAPI app runs locally and returns 200 on a `/health` route.
  - [x] Supabase project exists; connection verified from both frontend and backend using env vars only (no hardcoded keys — Core Invariant, AGENTS.md §7).
  - [x] Tables created per `ARCHITECTURE.md` §2.6: `submissions`, `evaluation_runs`, `evaluation_results`, `council_actions`, `calibration_runs`.
  - [x] `PRD.md`, `ARCHITECTURE.md`, `TECH_STACK.md`, `AGENTS.md`, `MILESTONES.md` committed to repo root.

---

## M1 — Core Evaluation Pipeline

- [ ] **Depends on:** M0
- **Scope:** `backend/schema.py` (Pydantic models), `backend/ingestion.py` (PDF extraction), `backend/evaluator.py` (single-pass Gemini call). No aggregation, no triage, no dashboard.
- **Exit Criteria:**
  - [ ] Pydantic models exist for `DeterministicFlags`, `BuzzwordAudit`, `CriterionScore`, `CriteriaBreakdown`, `DeckEvaluationRaw`, matching the schema in `ARCHITECTURE.md` §2.3.
  - [ ] `extract_pdf_slides()` converts a valid PDF to JPEGs at 150 DPI, capped at 12 slides.
  - [ ] `extract_pdf_slides()` raises a clear, catchable error (not a silent empty list) on: encrypted PDF, 0-page PDF, corrupt file.
  - [ ] `evaluate_single_pass_async()` calls Gemini Flash with `response_schema=DeckEvaluationRaw`, `temperature=0.2`, and retries twice with exponential backoff on failure.
  - [ ] Manual trace: run against at least 3 sample PDFs (can be placeholder decks) and confirm valid structured JSON is returned for each, and the retry path is confirmed via one forced-failure test (e.g., temporarily point at a bad model name).
  - [ ] No LLM-computed totals appear anywhere in this module (Core Invariant, AGENTS.md §4) — this file should never sum criteria itself.

---

## M2 — Scoring Aggregator & Triage Router

- [ ] **Depends on:** M1
- **Scope:** `backend/scoring.py` (median aggregation, backend-computed totals), `backend/triage.py` (tier routing). Must not modify `backend/evaluator.py` beyond adding call sites.
- **Exit Criteria:**
  - [ ] `evaluate_submission_consensus()` runs 3 parallel passes per submission and computes **criterion-level medians**, not a single representative pass's totals (this was an explicitly identified defensibility bug — do not reintroduce it).
  - [ ] Feasibility adjustment implemented as `max(0, median_feasibility - median_buzzword_penalty)` in backend code only.
  - [ ] `score_stdev` computed across the 3 raw pass totals.
  - [ ] Triage routing follows the exact rule order in `ARCHITECTURE.md` §2.5 (defect → high variance → shortlist → fast-reject queue → council review), first-match-wins.
  - [ ] `TIER_PROCESSING_ERROR` path tested explicitly: simulate a file-parse failure and a model-inference failure (all 3 passes fail) and confirm the submission is routed here, not dropped.
  - [ ] Unit tests exist for `scoring.py`'s median/penalty math in isolation (per AGENTS.md §6, this logic must be unit-testable, separated from API route handlers).
  - [ ] Manual trace: one full submission run end-to-end (ingest → 3 passes → aggregate → tier assigned), full audit JSON for all 3 passes confirmed present in `evaluation_runs`, not just the representative pass (Core Invariant, AGENTS.md §4).

---

## M3 — Calibration Mode

- [ ] **Depends on:** M2
- **Scope:** `backend/calibration.py`, plus a `calibration_runs` write path. Does not touch triage router logic directly — only produces the cutoff values M2's router will read.
- **Blocking pre-condition (stop-and-ask per AGENTS.md §5):** Before writing any code in this milestone, confirm with the user whether last year's **per-criterion** council scores exist, or only final ranks/shortlist labels (open question, `PRD.md` §8). This changes the approach below — do not assume.
- **Exit Criteria:**
  - [ ] Pipeline runs against 20 historical/early-batch decks using default rubric weights (20/30/25/15/10).
  - [ ] Spearman correlation computed between AI scores and blind council scores.
  - [ ] Top-K shortlist recall computed (AI's Tier A + upper Tier B vs. actual historical top ~20%).
  - [ ] False-reject rate computed (must be reported as exactly 0% or flagged loudly if not — any historical finalist landing in Tier C is a stop-the-line issue, not a warning to log and move past).
  - [ ] Decision documented in this file (below) and in `calibration_runs`: **if** correlation ≥0.80 and false-reject rate = 0%, default weights are locked and `tier_a_cutoff`/`tier_b_low_cutoff` are set from the score distribution — the SLSQP optimizer is *not* invoked. **Else**, the optimizer path is used instead, and this fallback is noted explicitly in the report (per AGENTS.md §2.6), not silently substituted.
  - [ ] Final `tier_a_cutoff` / `tier_b_low_cutoff` values checked into config (not hardcoded inline in `triage.py`).

> **Calibration result (fill in after running):**
> - Correlation: ___
> - False-reject rate: ___
> - Weights used: default / optimized (circle one)
> - `tier_a_cutoff` = ___, `tier_b_low_cutoff` = ___

---

## M4 — Batch Runner

- [ ] **Depends on:** M3
- **Scope:** `backend/batch.py` only.
- **Exit Criteria:**
  - [ ] `process_all_submissions()` implemented with `asyncio.Semaphore(5)` — do not raise this cap without explicit user instruction (Core Invariant, AGENTS.md §7).
  - [ ] Dry run against a batch of ~100 submissions (real or synthetic duplicates) completes without unhandled exceptions.
  - [ ] Every submission in the dry-run batch ends in a valid tier or `TIER_PROCESSING_ERROR` — zero silently dropped (verify by counting inputs vs. outputs, not by eyeballing).
  - [ ] Batch completes in target time (~3–5 min for 100 decks) — report actual time achieved.

---

## M5 — Council Dashboard

- [ ] **Depends on:** M4
- **Scope:** `frontend/app/*` — queue view, detail view, action buttons, dispute view. Backend scope limited to the API routes these views call (`app/api/council-actions/*`).
- **Exit Criteria:**
  - [ ] Queue view: sortable/filterable by tier, track, stdev.
  - [ ] Detail view: rendered slide images alongside full evaluation breakdown (per-criterion strengths/weaknesses/reasoning).
  - [ ] Action buttons (Confirm Shortlist / Confirm Reject / Override / Send to Full Vote) write to `council_actions` via an API route — confirmed no direct client-side Supabase writes for scoring data (Core Invariant, AGENTS.md §6).
  - [ ] Every tier, including Tier A and the fast-reject sub-queue, requires a human click before being treated as final anywhere in the UI — no tier auto-displays as "decided" without a corresponding `council_actions` row (Core Invariant, AGENTS.md §4).
  - [ ] Dispute view: given a submission ID, surfaces `dispute_defense_summary` and full evidence.
  - [ ] Manual trace: a reviewer can go from the queue to a fully confirmed decision for at least one submission per tier without touching the database directly.

---

## M6 — Dry Run & Sign-off

- [ ] **Depends on:** M5
- **Scope:** no new code by default — this is a verification-only goal. Bug fixes found during the dry run are scoped as separate follow-up goals, not folded in silently.
- **Exit Criteria:**
  - [ ] Full run against actual current-year submissions (or a realistic subset) once submissions open.
  - [ ] Council spot-checks a sample from each tier and confirms results feel trustworthy.
  - [ ] Explicit sign-off recorded on final `tier_a_cutoff` / `tier_b_low_cutoff` values, and on who owns that sign-off (open question, `PRD.md` §8 — must be resolved by this point, not left open).

---

## Notes for the Loop

- Goals are executed **in order**. If you believe a later goal should be pulled forward (e.g., dashboard work before calibration), stop and ask — don't silently reorder the queue.
- If a goal's Exit Criteria can't be fully verified in one sitting (e.g., M6 requires real submissions that don't exist yet), mark it `[~]` and report exactly what's blocking it, per AGENTS.md §3.
- Suggested total timeline: ~6–7.5 working days, compressible if M3's calibration data already exists.
