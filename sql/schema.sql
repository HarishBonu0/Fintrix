CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  display_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS characters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  level INTEGER NOT NULL DEFAULT 1 CHECK (level BETWEEN 1 AND 50),
  experience_points INTEGER NOT NULL DEFAULT 0 CHECK (experience_points >= 0),
  gold INTEGER NOT NULL DEFAULT 0 CHECK (gold >= 0),
  monthly_income INTEGER NOT NULL DEFAULT 2500,
  net_worth INTEGER NOT NULL DEFAULT 0,
  debt INTEGER NOT NULL DEFAULT 0,
  credit_score INTEGER NOT NULL DEFAULT 650 CHECK (credit_score BETWEEN 300 AND 850),
  emergency_fund INTEGER NOT NULL DEFAULT 500,
  investments INTEGER NOT NULL DEFAULT 0,
  financial_literacy INTEGER NOT NULL DEFAULT 10 CHECK (financial_literacy BETWEEN 0 AND 100),
  saving_rate INTEGER NOT NULL DEFAULT 10 CHECK (saving_rate BETWEEN 0 AND 100),
  spending_discipline INTEGER NOT NULL DEFAULT 10 CHECK (spending_discipline BETWEEN 0 AND 100),
  investment_knowledge INTEGER NOT NULL DEFAULT 5 CHECK (investment_knowledge BETWEEN 0 AND 100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS quests (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  difficulty INTEGER NOT NULL CHECK (difficulty BETWEEN 1 AND 10),
  required_level INTEGER NOT NULL CHECK (required_level BETWEEN 1 AND 50),
  questions JSONB NOT NULL,
  rewards JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS player_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  quest_id TEXT NOT NULL REFERENCES quests(id) ON DELETE CASCADE,
  score INTEGER NOT NULL CHECK (score BETWEEN 0 AND 100),
  xp_earned INTEGER NOT NULL DEFAULT 0,
  gold_earned INTEGER NOT NULL DEFAULT 0,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, quest_id)
);

CREATE TABLE IF NOT EXISTS achievements (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  rarity TEXT NOT NULL CHECK (rarity IN ('common', 'rare', 'epic', 'legendary')),
  unlock_rule JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS player_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  achievement_id TEXT NOT NULL REFERENCES achievements(id) ON DELETE CASCADE,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, achievement_id)
);

CREATE TABLE IF NOT EXISTS friends (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  addressee_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'accepted' CHECK (status IN ('pending', 'accepted', 'blocked')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (requester_user_id, addressee_user_id)
);

CREATE TABLE IF NOT EXISTS learning_profiles (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  streak_days INTEGER NOT NULL DEFAULT 0 CHECK (streak_days >= 0),
  best_streak INTEGER NOT NULL DEFAULT 0 CHECK (best_streak >= 0),
  last_active_date DATE,
  adaptive_difficulty INTEGER NOT NULL DEFAULT 3 CHECK (adaptive_difficulty BETWEEN 1 AND 10),
  focus_category TEXT,
  mastery_map JSONB NOT NULL DEFAULT '{}'::jsonb,
  daily_goal INTEGER NOT NULL DEFAULT 2 CHECK (daily_goal BETWEEN 1 AND 10),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS event_warehouse (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  request_path TEXT,
  trace_id TEXT,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_event_warehouse_created_at ON event_warehouse(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_event_warehouse_user_id ON event_warehouse(user_id);
CREATE INDEX IF NOT EXISTS idx_event_warehouse_event_type ON event_warehouse(event_type);
