-- This script sets up the database schema and creates a test user
-- Run this against your CockroachDB instance before starting the app

-- Create schema
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS user_settings (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  time_limit_level_1 INT NOT NULL DEFAULT 30,
  time_limit_level_2 INT NOT NULL DEFAULT 20,
  time_limit_level_3 INT NOT NULL DEFAULT 10,
  cooling_period_practice INT NOT NULL DEFAULT 0,
  cooling_period_exam INT NOT NULL DEFAULT 900
);

CREATE TABLE IF NOT EXISTS user_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mode TEXT NOT NULL CHECK (mode IN ('practice', 'exam')),
  scope_description JSONB NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS session_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES user_sessions(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL,
  user_answer TEXT,
  is_correct BOOLEAN,
  was_skipped BOOLEAN DEFAULT false,
  time_spent_seconds INT NOT NULL,
  answered_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_responses_session ON session_responses(session_id);
CREATE INDEX IF NOT EXISTS idx_responses_question ON session_responses(question_id);

-- Create test user (username: admin, password: password)
-- Password hash for "password" using bcrypt
INSERT INTO users (username, password_hash)
VALUES ('admin', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyFNPbkYVWMu')
ON CONFLICT (username) DO NOTHING;

-- Create default settings for test user
INSERT INTO user_settings (user_id, time_limit_level_1, time_limit_level_2, time_limit_level_3, cooling_period_practice, cooling_period_exam)
SELECT id, 30, 20, 10, 0, 900 FROM users WHERE username = 'admin'
ON CONFLICT (user_id) DO NOTHING;
