-- SQLite version of the database schema
-- Updated from PostgreSQL to SQLite syntax

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- User preferences
CREATE TABLE IF NOT EXISTS user_settings (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  time_limit_level_1 INTEGER NOT NULL DEFAULT 30,
  time_limit_level_2 INTEGER NOT NULL DEFAULT 20,
  time_limit_level_3 INTEGER NOT NULL DEFAULT 10,
  cooling_period_practice INTEGER NOT NULL DEFAULT 0,
  cooling_period_exam INTEGER NOT NULL DEFAULT 15
);

-- Session metadata
CREATE TABLE IF NOT EXISTS user_sessions (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mode TEXT NOT NULL CHECK (mode IN ('practice', 'exam')),
  scope_description TEXT NOT NULL,
  started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ended_at DATETIME
);

-- Individual responses
CREATE TABLE IF NOT EXISTS session_responses (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  session_id TEXT NOT NULL REFERENCES user_sessions(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL,
  user_answer TEXT,
  is_correct INTEGER,
  was_skipped INTEGER DEFAULT 0,
  time_spent_seconds INTEGER NOT NULL,
  answered_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_sessions_user ON user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_responses_session ON session_responses(session_id);
CREATE INDEX IF NOT EXISTS idx_responses_question ON session_responses(question_id);

-- Insert test user (username: admin, password: password)
-- Password hash for "password" using bcrypt
INSERT OR IGNORE INTO users (id, username, password_hash)
VALUES (
  lower(hex(randomblob(16))),
  'admin',
  '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyFNPbkYVWMu'
);

-- Create default settings for test user
INSERT OR IGNORE INTO user_settings (user_id, time_limit_level_1, time_limit_level_2, time_limit_level_3, cooling_period_practice, cooling_period_exam)
SELECT id, 30, 20, 10, 0, 15 FROM users WHERE username = 'admin';
