# AGENTS.md — HackGrade

This file governs how AI coding agents (Antigravity IDE) operate on this repository. Read this in full before generating or modifying any code, and re-read §2 (The Loop) before starting each new milestone.

## 1. Project Context

HackGrade is an AI-assisted triage system for hackathon PPT/PDF submissions. It scores decks via a multimodal LLM against a fixed rubric and routes them into human-reviewed tiers. **It never issues a final rejection or shortlist without human confirmation.** This constraint is load-bearing — see §4.

Reference docs (read in this order for full context):
1. `docs/PRD.md` — what this system does and why.
2. `docs/ARCHITECTURE.md` — how components fit together.
3. `docs/TECH_STACK.md` — what to build with, and what's explicitly rejected.
4. `docs/MILESTONES.md` — the goal queue this loop executes against.

---

## 2. The Loop (Goal-Based Execution)

Antigravity does not free-run across the whole codebase. It operates **one goal at a time**, pulled from `MILESTONES.md`, using this exact loop:

```
1. SELECT GOAL
   → Read the next unchecked goal in MILESTONES.md, in order.
   → Do not skip ahead, even if a later goal looks easier or more interesting.
   → Do not start a goal whose "Depends on" milestones aren't marked complete.

2. RESTATE
   → Before writing code, restate the goal's Exit Criteria in your own words.
   → If the Exit Criteria are ambiguous or you're inferring unstated scope,
     stop and ask rather than guessing — see §5.

3. PLAN
   → List the files you'll create/touch and why, mapped to the goal's Scope.
   → Check the plan against §4 (Core Invariants) — flag any conflict before writing code.

4. EXECUTE
   → Implement in the smallest reviewable increments that satisfy the goal.
   → Do not touch files outside the goal's declared Scope (see MILESTONES.md
     per-goal "Scope" field). Out-of-scope fixes get noted, not made —
     surface them as a suggested follow-up goal instead.

5. SELF-VERIFY
   → Run the goal's Exit Criteria as literal checks (tests, manual trace,
     or explicit reasoning if no test exists yet).
   → If a check fails, fix within the same goal — do not mark it done and move on.
   → If a check can't be verified without something only the user can provide
     (an API key, a real dataset, a live Supabase project), say so explicitly
     and mark the goal BLOCKED, not DONE.

6. REPORT & CHECKPOINT
   → Summarize: what changed, which Exit Criteria passed, what's still open.
   → Commit using Conventional Commits (§6), scoped to this goal only.
   → Mark the goal complete in MILESTONES.md (check the box) only after
     self-verification passes.

7. STOP
   → Do not automatically proceed to the next goal in the same turn unless
     explicitly told to run the full queue. Default is one goal per turn,
     so the user can review before the next one starts.
```

**Why this shape:** the project's core risk isn't "the code doesn't work," it's "the agent silently drifts past a defensibility requirement while chasing a feature." The loop forces a checkpoint at every goal boundary specifically so drift gets caught early, not at the end of a 6-day build.

---

## 3. Definition of Done

A goal is **DONE** only if all of the following are true:
- Every line item in that goal's Exit Criteria (in `MILESTONES.md`) is verified, not assumed.
- No Core Invariant (§4) was violated to get there.
- Nothing outside the goal's declared Scope was modified.
- The commit(s) for this goal are scoped and use Conventional Commits format.

A goal is **BLOCKED** if it cannot be verified without user-provided input (credentials, real data, a manual decision documented as an Open Question in `PRD.md`). Blocked goals are reported, not faked past with mocked data left in place silently — if mock data is used to make progress, it must be clearly flagged as temporary in the report.

---

## 4. Core Invariants (Do Not Violate — Checked at PLAN and SELF-VERIFY)

These are non-negotiable constraints derived from the product's defensibility requirements. Any agent-generated code that would violate these must be flagged at the PLAN step, not written and caught later:

- **No LLM-computed final scores.** The LLM outputs raw per-criterion scores + buzzword penalty. All arithmetic (medians, penalty subtraction, totals) happens in backend Python code. Never trust or propagate an LLM-self-reported total.
- **No automated final rejection.** Every triage tier (including `TIER_C_DETERMINISTIC_DEFECT` and `TIER_B_FAST_REJECT_QUEUE`) must terminate in a required human action before being treated as final. Do not add a code path that auto-finalizes a rejection or disqualification.
- **No silent failures.** Every submission must end in one of: Tier A, Tier B (any subtype), Tier C, or `TIER_PROCESSING_ERROR`. A submission must never be dropped without a trace. Wrap all file parsing and model calls in explicit try/except with a fallback tier.
- **PDF-only ingestion.** Do not add PPTX-to-PDF conversion (e.g., LibreOffice headless) to the production pipeline — this was explicitly evaluated and rejected (see `TECH_STACK.md`, "Explicitly Rejected"). Enforce PDF-only at the ingestion validation layer.
- **Full audit trail retained.** Store raw JSON from all evaluation passes per submission, not just the representative/median one. Disputes must be traceable back to actual model output.

## 5. What Triggers a Stop-and-Ask (Not a Guess)

The loop's RESTATE step (§2.2) exists to catch these before code gets written. Stop and ask the user rather than proceeding on an assumption when:
- The goal's Exit Criteria depend on a decision flagged as open in `PRD.md` §8 (e.g., whether last year's per-criterion scores exist) and it hasn't been resolved yet.
- A change would touch triage cutoff logic (`tier_a_cutoff`, `tier_b_low_cutoff`) — these are calibration outputs, not constants to invent.
- A new LLM call would produce a score or decision directly, rather than raw evidence the backend aggregates — this must follow the existing "LLM proposes, backend computes" pattern; if it can't cleanly fit that pattern, ask before building around it.
- A change would alter the slide cap (12) or DPI (150) — these were sized against cost/latency/quality tradeoffs in `ARCHITECTURE.md` §4.
- Two goals in `MILESTONES.md` appear to conflict, or a goal's Scope seems to require touching a file explicitly owned by a different, not-yet-reached milestone.

## 6. Coding Conventions

- **Python (backend/evaluation engine):**
  - Pydantic models for all LLM structured output and internal data contracts — no untyped dicts passed between pipeline stages.
  - `async`/`await` for all Gemini API calls; batch operations go through a bounded `asyncio.Semaphore`, never unbounded `asyncio.gather`.
  - All aggregation math (median, stdev, penalty application) lives in a clearly separated module (e.g., `scoring.py`), not inline in the API route handler — keep it unit-testable, since Exit Criteria in later milestones will assume this separation.

- **TypeScript/Next.js (dashboard):**
  - Server components by default; client components only where interactivity requires it (filters, confirm/override buttons).
  - No direct Supabase writes from client components for scoring data — council actions go through an API route that logs to `council_actions`.

- **Commits:** Conventional Commits format, strictly, one goal per commit (or commit series) where practical:
  - `feat(evaluation): add criterion-level median aggregation`
  - `fix(ingestion): reject encrypted PDFs before rendering`
  - `docs(prd): clarify tier B sub-queue behavior`
  - `chore(deps): bump google-genai sdk`
  - Scope should map to the component in `ARCHITECTURE.md` §2 (ingestion, evaluation, aggregator, triage, dashboard, calibration).

## 7. Safety Guardrails for Agent-Generated Code

- **Secrets:** Never hardcode or print API keys (Gemini, Supabase service role). Read from environment only. If an agent needs a key to test locally, it must ask the user to set it in `.env.local` — never generate a placeholder key that looks real, and never mark a goal DONE if it silently substituted a fake key to get tests passing.
- **Destructive operations:** Any migration or script that drops/truncates a table (`submissions`, `evaluation_results`, `council_actions`) requires an explicit human confirmation step in the script itself (a `--confirm` flag or interactive prompt) — never auto-run destructively.
- **Rate limits:** Do not remove or raise the `asyncio.Semaphore(5)` concurrency cap without explicit instruction — this is tuned to Gemini API tier limits and protects against cascading 429s mid-batch on hackathon day.
- **Scope discipline:** Enforced structurally by the loop (§2.4) — if you notice an unrelated bug while executing a goal, note it as a suggested follow-up in your report (§2.6), don't fix it inline.
- **Schema changes:** Changes to the Pydantic evaluation schema (`DeckEvaluationRaw` and nested models) must be reflected in `ARCHITECTURE.md` §2.3 as part of the same goal — schema and docs must not drift, and this drift check is part of that goal's Exit Criteria, not optional cleanup.
