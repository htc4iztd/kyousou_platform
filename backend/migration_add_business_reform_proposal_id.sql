-- Migration: Add business_reform_proposal_id to poc_plans table
-- This fixes the issue where business reform proposals cannot be used as parent plans for PoC plans

BEGIN;

-- Add the new column
ALTER TABLE poc_plans 
ADD COLUMN business_reform_proposal_id INTEGER REFERENCES business_reform_proposals(id);

-- Add XOR constraint to ensure only one parent plan type is selected
ALTER TABLE poc_plans 
ADD CONSTRAINT poc_plans_parent_plan_xor_chk 
CHECK (
    (business_plan_id IS NOT NULL AND business_reform_proposal_id IS NULL) OR
    (business_plan_id IS NULL AND business_reform_proposal_id IS NOT NULL) OR
    (business_plan_id IS NULL AND business_reform_proposal_id IS NULL)
);

-- Add index for performance
CREATE INDEX idx_poc_plans_business_reform_proposal_id ON poc_plans(business_reform_proposal_id);

COMMIT;
