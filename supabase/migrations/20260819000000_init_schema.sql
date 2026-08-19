-- =============================================================================
-- HackGrade: Initial Database Schema
-- Matches ARCHITECTURE.md §2.6
-- =============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. SUBMISSIONS TABLE
-- Stores uploaded submission metadata and processing lifecycle status
CREATE TABLE IF NOT EXISTS submissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    team_name TEXT NOT NULL,
    track TEXT NOT NULL,
    file_url TEXT NOT NULL,
    file_name TEXT,
    slide_count INTEGER,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (
        status IN ('pending', 'processing', 'evaluated', 'error', 'finalized')
    ),
    error_message TEXT,
    uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_submissions_status ON submissions(status);
CREATE INDEX IF NOT EXISTS idx_submissions_track ON submissions(track);
CREATE INDEX IF NOT EXISTS idx_submissions_uploaded_at ON submissions(uploaded_at DESC);

-- 2. EVALUATION RUNS TABLE (Audit Trail)
-- Retains raw structured JSON from all 3 passes per submission (PRD §5 / Architecture §2.6)
CREATE TABLE IF NOT EXISTS evaluation_runs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    submission_id UUID NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
    pass_number INTEGER NOT NULL CHECK (pass_number BETWEEN 1 AND 5),
    raw_json JSONB NOT NULL,
    model_name TEXT NOT NULL DEFAULT 'gemini-2.5-flash',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_evaluation_runs_submission_id ON evaluation_runs(submission_id);

-- 3. EVALUATION RESULTS TABLE
-- Stores backend-aggregated scoring medians, stdev, buzzword penalties, and assigned triage tier
CREATE TABLE IF NOT EXISTS evaluation_results (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    submission_id UUID NOT NULL UNIQUE REFERENCES submissions(id) ON DELETE CASCADE,
    criterion_medians JSONB NOT NULL,
    final_score NUMERIC(5, 2) NOT NULL,
    stdev NUMERIC(5, 2) NOT NULL,
    tier TEXT NOT NULL CHECK (
        tier IN (
            'TIER_A_SHORTLIST',
            'TIER_B_HIGH_VARIANCE_REVIEW',
            'TIER_B_COUNCIL_REVIEW',
            'TIER_B_FAST_REJECT_QUEUE',
            'TIER_C_DETERMINISTIC_DEFECT',
            'TIER_PROCESSING_ERROR'
        )
    ),
    missing_elements JSONB DEFAULT '[]'::jsonb,
    buzzword_penalty NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
    dispute_defense_summary TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_evaluation_results_submission_id ON evaluation_results(submission_id);
CREATE INDEX IF NOT EXISTS idx_evaluation_results_tier ON evaluation_results(tier);
CREATE INDEX IF NOT EXISTS idx_evaluation_results_final_score ON evaluation_results(final_score DESC);

-- 4. COUNCIL ACTIONS TABLE (Human Decision Log)
-- Every confirm, override, or reject action is logged here non-destructively (Zero Automated Rejection Policy)
CREATE TABLE IF NOT EXISTS council_actions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    submission_id UUID NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
    reviewer_id TEXT NOT NULL,
    action TEXT NOT NULL CHECK (
        action IN (
            'confirm_shortlist',
            'confirm_reject',
            'override_score',
            'override_tier',
            'send_to_vote'
        )
    ),
    original_tier TEXT,
    target_tier TEXT,
    original_score NUMERIC(5, 2),
    override_score NUMERIC(5, 2),
    notes TEXT,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_council_actions_submission_id ON council_actions(submission_id);
CREATE INDEX IF NOT EXISTS idx_council_actions_reviewer_id ON council_actions(reviewer_id);
CREATE INDEX IF NOT EXISTS idx_council_actions_timestamp ON council_actions(timestamp DESC);

-- 5. CALIBRATION RUNS TABLE
-- Retains correlation calibration data for threshold tuning (PRD §4.5 / Architecture §2.6)
CREATE TABLE IF NOT EXISTS calibration_runs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    dataset_label TEXT NOT NULL,
    submission_id UUID REFERENCES submissions(id) ON DELETE SET NULL,
    ai_score NUMERIC(5, 2) NOT NULL,
    human_score NUMERIC(5, 2) NOT NULL,
    judge_id TEXT,
    spearman_result JSONB,
    weights_used JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_calibration_runs_dataset ON calibration_runs(dataset_label);
