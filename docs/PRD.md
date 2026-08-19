# PRD — HackGrade (AI-Assisted Hackathon PPT Triage System)

## 1. Problem Statement

QuestIT's hackathon receives 100+ PPT/PDF submissions in Round 1. These are currently graded manually by the council, which creates three compounding problems:

- **Load**: 100+ decks manually reviewed = 10–20+ hours of council time under deadline pressure.
- **Subjectivity/fatigue drift**: A deck reviewed at 2 AM is not judged by the same bar as deck #3 on Friday evening.
- **No audit trail**: If a team disputes their score, there's no structured justification to point to.

## 2. Goal

Build an AI-assisted triage system that pre-screens all submissions against a fixed rubric, sorts them into three review tiers, and gives the council a dashboard to confirm/override — reducing manual review load to only the decks that genuinely need human judgment.

**Non-goal:** Full autonomous grading. The system never issues a final rejection or final shortlist without a human confirming it (see §5, Zero Automated Rejection Policy).

## 3. Users

- **Council reviewers** (primary): Review Tier B queue, confirm/override Tier A and Tier C.
- **Admin/organizer** (you): Uploads submissions, runs calibration, sets thresholds, exports final results.
- **Participants** (indirect): Receive consistent, defensible scoring; may see feedback summary post-event.

## 4. Core Features

### 4.1 Ingestion
- Bulk upload of PDF submissions (PDF-only, enforced at submission portal level — see Tech Stack for rationale).
- Per-file validation: page count, encryption check, corrupt file detection.
- Hard cap: 12 slides per deck (configurable).

### 4.2 Evaluation Engine
- Multimodal (vision) LLM evaluation per deck, per rubric (see Architecture doc for schema).
- 3-pass consensus scoring per deck (temperature 0.2), criterion-level median aggregation.
- Deterministic backend-computed scoring (LLM never self-totals).
- Buzzword audit: isolates unjustified tech-stack claims into a separate, backend-applied penalty.

### 4.3 Triage
- **Tier A — Shortlist candidate**: High score, no red flags. Council does a fast spot-check.
- **Tier B — Council Review**: Borderline scores, high inter-pass variance, or low scores (fast-reject sub-queue). Always requires human action.
- **Tier C — Deterministic Defect**: Missing mandatory slides / unreadable file. Requires 5-second human sanity check before defect notice is sent.
- **Processing Error**: File failed to parse or model failed after retries — routed to manual review, never silently dropped.

### 4.4 Dashboard
- Sortable/filterable table: score, tier, stdev, track tag.
- Side-by-side view: rendered slide images + AI evaluation (strengths/weaknesses/reasoning per criterion).
- One-click actions: Confirm Shortlist / Confirm Reject / Override Score / Send to Full Council Vote.
- Dispute mode: pull up `dispute_defense_summary` + evidence for any submission on request.

### 4.5 Calibration Mode
- Run pipeline on 20 historical or early-batch decks.
- Compare AI scores against blind council manual scores.
- Surface Spearman correlation + Top-K shortlist recall + false-reject rate (must be 0%).
- Adjust Tier A/C cutoffs based on this comparison before processing the full batch.

## 5. Zero Automated Rejection Policy (Hard Requirement)

The algorithm **never** issues a final decision. Every tier — including low-score and defect flags — terminates in a human one-click confirmation. This is a hard product requirement, not a nice-to-have: it is what makes the system defensible if a team disputes a result.

## 6. Success Metrics

- Council manual review time reduced by ≥70% (only Tier B decks get full manual read).
- Spearman correlation ≥0.80 between AI scores and blind council scores on calibration set.
- Zero historical finalists (from calibration set) land in Tier C.
- Full 100-deck batch processed in under 10 minutes.
- Zero submissions silently dropped (all failures route to manual review).

## 7. Out of Scope (v1)

- Automated final-round / demo-day judging (this is Round 1 PPT screening only).
- PPTX direct upload (PDF-only enforced to avoid LibreOffice rendering drift).
- Public-facing feedback delivery to participants (internal council tool only, for now).
- Cross-year historical trend analytics.

## 8. Open Questions

- Do we have last year's per-criterion council scores, or only final ranks/shortlist decisions? (Affects calibration approach — see Milestones M3.)
- Who owns final threshold sign-off before live grading starts — you, or full council vote?
