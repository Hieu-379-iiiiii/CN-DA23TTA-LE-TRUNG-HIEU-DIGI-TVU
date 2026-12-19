-- Apply this script to existing databases to enable per-option partial-credit scores.
ALTER TABLE skill_assessment_options
    ADD COLUMN IF NOT EXISTS score INT NOT NULL DEFAULT 0;

UPDATE skill_assessment_options
SET score = 1
WHERE is_correct = TRUE AND score = 0;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'skill_assessment_options_score_nonnegative'
    ) THEN
        ALTER TABLE skill_assessment_options
            ADD CONSTRAINT skill_assessment_options_score_nonnegative CHECK (score >= 0);
    END IF;
END $$;