-- ===================================================================
-- Creative Hack App - Unified Schema (PostgreSQL)
-- ===================================================================

BEGIN;

-- ---------- Cleanup (tables then types) ----------
-- Drop tables (order matters; CASCADE for safety on rebuild)
DROP TABLE IF EXISTS asset_relations CASCADE;
DROP TABLE IF EXISTS assets CASCADE;
DROP TABLE IF EXISTS comments CASCADE;
DROP TABLE IF EXISTS email_verification_tokens CASCADE;
DROP TABLE IF EXISTS user_login_history CASCADE;
DROP TABLE IF EXISTS user_sessions CASCADE;
DROP TABLE IF EXISTS password_reset_tokens CASCADE;
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS team_members CASCADE;
DROP TABLE IF EXISTS poc_plans CASCADE;
DROP TABLE IF EXISTS votes CASCADE;
DROP TABLE IF EXISTS business_reform_proposals CASCADE;
DROP TABLE IF EXISTS business_plans CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Drop ENUM type after dependent tables are gone
DROP TYPE IF EXISTS userrole;

-- ---------- Types ----------
CREATE TYPE userrole AS ENUM ('user', 'admin');

-- ---------- Core tables ----------
-- users
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR NOT NULL UNIQUE,
    username VARCHAR NOT NULL UNIQUE,
    keycloak_sub VARCHAR UNIQUE,
    hashed_password VARCHAR,
    full_name VARCHAR,
    department VARCHAR,
    division VARCHAR,
    role userrole DEFAULT 'user',
    is_active BOOLEAN DEFAULT TRUE,
    is_email_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ
);

-- business_plans
CREATE TABLE business_plans (
    id SERIAL PRIMARY KEY,
    title VARCHAR,
    description TEXT,
    problem_statement TEXT,
    solution TEXT,
    target_market TEXT,
    business_model TEXT,
    competition TEXT,
    implementation_plan TEXT,
    creator_name TEXT,
    creator_id INTEGER REFERENCES users(id),
    is_selected BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ
);

-- business_reform_proposals (業務改革案)
CREATE TABLE business_reform_proposals (
    id SERIAL PRIMARY KEY,
    title VARCHAR,
    description TEXT,
    current_situation TEXT,
    problem_analysis TEXT,
    proposed_solution TEXT,
    expected_benefits TEXT,
    implementation_approach TEXT,
    required_resources TEXT,
    timeline TEXT,
    risk_assessment TEXT,
    success_metrics TEXT,
    creator_name TEXT,
    creator_id INTEGER REFERENCES users(id),
    is_selected BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ
);

-- poc_plans
CREATE TABLE poc_plans (
    id SERIAL PRIMARY KEY,
    title VARCHAR,
    description TEXT,
    technical_requirements TEXT,
    implementation_details TEXT,
    timeline TEXT,
    resources_needed TEXT,
    expected_outcomes TEXT,
    creator_name TEXT,
    creator_id INTEGER REFERENCES users(id),
    business_plan_id INTEGER REFERENCES business_plans(id),
    business_reform_proposal_id INTEGER REFERENCES business_reform_proposals(id),
    is_technical_only BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ,
    CONSTRAINT poc_plans_parent_plan_xor_chk 
    CHECK (
        (business_plan_id IS NOT NULL AND business_reform_proposal_id IS NULL) OR
        (business_plan_id IS NULL AND business_reform_proposal_id IS NOT NULL) OR
        (business_plan_id IS NULL AND business_reform_proposal_id IS NULL)
    )
);

-- votes: support business_plan OR poc_plan OR business_reform_proposal (XOR)
CREATE TABLE votes (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    business_plan_id INTEGER REFERENCES business_plans(id),
    poc_plan_id INTEGER REFERENCES poc_plans(id) ON DELETE CASCADE,
    business_reform_proposal_id INTEGER REFERENCES business_reform_proposals(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT now(),
    CONSTRAINT votes_plan_xor_chk
      CHECK ( 
        (business_plan_id IS NOT NULL AND poc_plan_id IS NULL AND business_reform_proposal_id IS NULL) OR
        (business_plan_id IS NULL AND poc_plan_id IS NOT NULL AND business_reform_proposal_id IS NULL) OR
        (business_plan_id IS NULL AND poc_plan_id IS NULL AND business_reform_proposal_id IS NOT NULL)
      )
);

-- team_members: support poc_plan OR business_plan OR business_reform_proposal (XOR)
CREATE TABLE team_members (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    poc_plan_id INTEGER REFERENCES poc_plans(id),
    business_plan_id INTEGER REFERENCES business_plans(id) ON DELETE CASCADE,
    business_reform_proposal_id INTEGER REFERENCES business_reform_proposals(id) ON DELETE CASCADE,
    role VARCHAR,
    created_at TIMESTAMPTZ DEFAULT now(),
    CONSTRAINT team_members_plan_xor_chk
      CHECK ( 
        (poc_plan_id IS NOT NULL AND business_plan_id IS NULL AND business_reform_proposal_id IS NULL) OR
        (poc_plan_id IS NULL AND business_plan_id IS NOT NULL AND business_reform_proposal_id IS NULL) OR
        (poc_plan_id IS NULL AND business_plan_id IS NULL AND business_reform_proposal_id IS NOT NULL)
      )
);

-- notifications
CREATE TABLE notifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    title VARCHAR,
    message TEXT,
    is_read BOOLEAN DEFAULT FALSE,
    notification_type VARCHAR,
    related_id INTEGER,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- password_reset_tokens
CREATE TABLE password_reset_tokens (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token VARCHAR NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- user_sessions
CREATE TABLE user_sessions (
    id          SERIAL PRIMARY KEY,
    user_id     INTEGER REFERENCES users(id) ON DELETE CASCADE,
    token       TEXT NOT NULL UNIQUE,
    device_info TEXT,
    ip_address  TEXT,
    expires_at  TIMESTAMPTZ NOT NULL,
    created_at  TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at  TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
CREATE UNIQUE INDEX uq_user_sessions_user ON user_sessions(user_id);

-- user_login_history
CREATE TABLE user_login_history (
    id         SERIAL PRIMARY KEY,
    user_id    INTEGER REFERENCES users(id) ON DELETE CASCADE,
    ip_address TEXT,
    user_agent TEXT,
    login_at   TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- email_verification_tokens
CREATE TABLE email_verification_tokens (
    id          SERIAL PRIMARY KEY,
    user_id     INTEGER REFERENCES users(id) ON DELETE CASCADE,
    token       TEXT NOT NULL UNIQUE,
    expires_at  TIMESTAMPTZ NOT NULL,
    created_at  TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at  TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- comments (single definition; with indexes & trigger)
CREATE TABLE comments (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  content TEXT NOT NULL,
  user_id INTEGER NOT NULL,
  business_plan_id INTEGER NULL,
  poc_plan_id INTEGER NULL,
  business_reform_proposal_id INTEGER NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  FOREIGN KEY (business_plan_id) REFERENCES business_plans (id) ON DELETE CASCADE,
  FOREIGN KEY (poc_plan_id) REFERENCES poc_plans (id) ON DELETE CASCADE,
  FOREIGN KEY (business_reform_proposal_id) REFERENCES business_reform_proposals (id) ON DELETE CASCADE,
  CHECK (
    (business_plan_id IS NOT NULL AND poc_plan_id IS NULL AND business_reform_proposal_id IS NULL)
    OR
    (business_plan_id IS NULL AND poc_plan_id IS NOT NULL AND business_reform_proposal_id IS NULL)
    OR
    (business_plan_id IS NULL AND poc_plan_id IS NULL AND business_reform_proposal_id IS NOT NULL)
  )
);

CREATE INDEX idx_comments_business_plan_id ON comments(business_plan_id);
CREATE INDEX idx_comments_poc_plan_id      ON comments(poc_plan_id);
CREATE INDEX idx_comments_business_reform_proposal_id ON comments(business_reform_proposal_id);
CREATE INDEX idx_comments_user_id          ON comments(user_id);
CREATE INDEX idx_comments_created_at       ON comments(created_at);

CREATE OR REPLACE FUNCTION update_comments_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at := CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_comments_updated_at
BEFORE UPDATE ON comments
FOR EACH ROW
EXECUTE FUNCTION update_comments_updated_at();

-- ---------- Additional assets tables (PostgreSQL style) ----------
CREATE TABLE assets (
    id SERIAL PRIMARY KEY,
    group_id INTEGER,
    name TEXT NOT NULL,
    description TEXT,
    department TEXT,
    use_case TEXT,
    contact_name TEXT,
    contact_employee_number TEXT,
    contact_email TEXT,
    document_url TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE asset_relations (
    id SERIAL PRIMARY KEY,
    asset_id INTEGER NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
    related_asset_id INTEGER NOT NULL REFERENCES assets(id) ON DELETE CASCADE
);

-- ---------- Performance indexes from migration ----------
CREATE INDEX idx_votes_poc_plan_id ON votes(poc_plan_id);
CREATE INDEX idx_votes_business_reform_proposal_id ON votes(business_reform_proposal_id);
CREATE INDEX idx_team_members_business_plan_id ON team_members(business_plan_id);
CREATE INDEX idx_team_members_business_reform_proposal_id ON team_members(business_reform_proposal_id);
CREATE INDEX idx_poc_plans_business_reform_proposal_id ON poc_plans(business_reform_proposal_id);

COMMIT;
