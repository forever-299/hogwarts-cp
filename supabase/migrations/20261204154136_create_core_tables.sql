/*
# Hogwarts CP — tables, RLS, and grants

1. New Tables (dependency order)
- houses: four houses with colors, motto, and total points.
- profiles: username-based users with house, points, xp, solved count, streak.
- problems: coding problems with slug, optional Codeforces id, tags, points, samples.
- contests: title, description, start/end times, creator.
- battles: 1v1 challenge with challenger, opponent, problem, status, winner.
- submissions: user, problem, optional contest/battle, language, code, verdict, runtime.
- contest_participants: contest join records with score.
- battle_participants: per-player battle state.
- user_points: ledger of every point award.
- achievements + user_achievements: badge definitions and earned badges.
2. Security
- RLS enabled on every table. This app uses lightweight username login (no Supabase
  auth accounts), so data is intentionally shared: anon + authenticated CRUD policies.
- Explicit grants for the Data API on every table.
3. Notes
- Idempotent: IF NOT EXISTS everywhere, DROP POLICY IF EXISTS before each policy.
- The record_submission function is created in a separate migration.
*/

CREATE TABLE IF NOT EXISTS houses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  motto text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  color_primary text NOT NULL DEFAULT '#D3A625',
  color_secondary text NOT NULL DEFAULT '#1a1a2e',
  emblem text NOT NULL DEFAULT 'castle',
  total_points integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text UNIQUE NOT NULL,
  house_id uuid REFERENCES houses(id),
  points integer NOT NULL DEFAULT 0,
  xp integer NOT NULL DEFAULT 0,
  problems_solved integer NOT NULL DEFAULT 0,
  streak integer NOT NULL DEFAULT 0,
  last_solved_date date,
  is_admin boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS problems (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  cf_id text,
  title text NOT NULL,
  rating integer NOT NULL DEFAULT 800,
  difficulty text NOT NULL DEFAULT 'Easy',
  tags text[] NOT NULL DEFAULT '{}',
  points integer NOT NULL DEFAULT 10,
  description text NOT NULL DEFAULT '',
  sample_input text NOT NULL DEFAULT '',
  sample_output text NOT NULL DEFAULT '',
  source text NOT NULL DEFAULT 'sample',
  url text,
  popularity integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS contests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  starts_at timestamptz NOT NULL DEFAULT now(),
  ends_at timestamptz NOT NULL DEFAULT now() + interval '2 hours',
  created_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS battles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  challenger_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  opponent_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  problem_id uuid NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'open',
  winner_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  problem_id uuid NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  contest_id uuid REFERENCES contests(id) ON DELETE SET NULL,
  battle_id uuid REFERENCES battles(id) ON DELETE SET NULL,
  language text NOT NULL DEFAULT 'cpp',
  code text NOT NULL DEFAULT '',
  verdict text NOT NULL DEFAULT 'Pending',
  runtime_ms integer,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS contest_participants (
  contest_id uuid NOT NULL REFERENCES contests(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  score integer NOT NULL DEFAULT 0,
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (contest_id, user_id)
);

CREATE TABLE IF NOT EXISTS battle_participants (
  battle_id uuid NOT NULL REFERENCES battles(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  solved boolean NOT NULL DEFAULT false,
  solved_at timestamptz,
  PRIMARY KEY (battle_id, user_id)
);

CREATE TABLE IF NOT EXISTS user_points (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  points integer NOT NULL DEFAULT 0,
  source text NOT NULL DEFAULT 'problem',
  description text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text UNIQUE NOT NULL,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  icon text NOT NULL DEFAULT 'award',
  requirement_type text NOT NULL DEFAULT 'problems_solved',
  requirement_value integer NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS user_achievements (
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  achievement_id uuid NOT NULL REFERENCES achievements(id) ON DELETE CASCADE,
  earned_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, achievement_id)
);

CREATE INDEX IF NOT EXISTS idx_submissions_user ON submissions(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_submissions_problem ON submissions(problem_id);
CREATE INDEX IF NOT EXISTS idx_problems_difficulty ON problems(rating);
CREATE INDEX IF NOT EXISTS idx_profiles_points ON profiles(points DESC);
CREATE INDEX IF NOT EXISTS idx_battles_status ON battles(status);

ALTER TABLE houses ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE problems ENABLE ROW LEVEL SECURITY;
ALTER TABLE submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE contests ENABLE ROW LEVEL SECURITY;
ALTER TABLE contest_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE battles ENABLE ROW LEVEL SECURITY;
ALTER TABLE battle_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_points ENABLE ROW LEVEL SECURITY;
ALTER TABLE achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON houses, profiles, problems, submissions, contests, contest_participants, battles, battle_participants, user_points, achievements, user_achievements TO anon, authenticated;

DROP POLICY IF EXISTS "public_read_houses" ON houses;
CREATE POLICY "public_read_houses" ON houses FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "public_update_houses" ON houses;
CREATE POLICY "public_update_houses" ON houses FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public_read_profiles" ON profiles;
CREATE POLICY "public_read_profiles" ON profiles FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "public_insert_profiles" ON profiles;
CREATE POLICY "public_insert_profiles" ON profiles FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "public_update_profiles" ON profiles;
CREATE POLICY "public_update_profiles" ON profiles FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public_read_problems" ON problems;
CREATE POLICY "public_read_problems" ON problems FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "public_insert_problems" ON problems;
CREATE POLICY "public_insert_problems" ON problems FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "public_update_problems" ON problems;
CREATE POLICY "public_update_problems" ON problems FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public_read_submissions" ON submissions;
CREATE POLICY "public_read_submissions" ON submissions FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "public_insert_submissions" ON submissions;
CREATE POLICY "public_insert_submissions" ON submissions FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "public_update_submissions" ON submissions;
CREATE POLICY "public_update_submissions" ON submissions FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public_read_contests" ON contests;
CREATE POLICY "public_read_contests" ON contests FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "public_insert_contests" ON contests;
CREATE POLICY "public_insert_contests" ON contests FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "public_update_contests" ON contests;
CREATE POLICY "public_update_contests" ON contests FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "public_delete_contests" ON contests;
CREATE POLICY "public_delete_contests" ON contests FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_read_contest_participants" ON contest_participants;
CREATE POLICY "public_read_contest_participants" ON contest_participants FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "public_insert_contest_participants" ON contest_participants;
CREATE POLICY "public_insert_contest_participants" ON contest_participants FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "public_update_contest_participants" ON contest_participants;
CREATE POLICY "public_update_contest_participants" ON contest_participants FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public_read_battles" ON battles;
CREATE POLICY "public_read_battles" ON battles FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "public_insert_battles" ON battles;
CREATE POLICY "public_insert_battles" ON battles FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "public_update_battles" ON battles;
CREATE POLICY "public_update_battles" ON battles FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public_read_battle_participants" ON battle_participants;
CREATE POLICY "public_read_battle_participants" ON battle_participants FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "public_insert_battle_participants" ON battle_participants;
CREATE POLICY "public_insert_battle_participants" ON battle_participants FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "public_update_battle_participants" ON battle_participants;
CREATE POLICY "public_update_battle_participants" ON battle_participants FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public_read_user_points" ON user_points;
CREATE POLICY "public_read_user_points" ON user_points FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "public_insert_user_points" ON user_points;
CREATE POLICY "public_insert_user_points" ON user_points FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "public_read_achievements" ON achievements;
CREATE POLICY "public_read_achievements" ON achievements FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_read_user_achievements" ON user_achievements;
CREATE POLICY "public_read_user_achievements" ON user_achievements FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "public_insert_user_achievements" ON user_achievements;
CREATE POLICY "public_insert_user_achievements" ON user_achievements FOR INSERT TO anon, authenticated WITH CHECK (true);
