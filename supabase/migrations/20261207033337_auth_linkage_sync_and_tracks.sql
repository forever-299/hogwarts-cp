/*
# Auth linkage, external profile sync, learning tracks, real contests

1. Modified tables
- `profiles`: adds
  - `auth_user_id uuid UNIQUE`: links a profile row to a Supabase auth account
    (email/password or Google). Nullable so legacy username-only students keep working.
  - `codeforces_handle text`: the student's Codeforces handle for profile sync.
  - `leetcode_handle text`: the student's LeetCode username for profile sync.
  - `sorted_at timestamptz`: when the sorting ceremony assigned the house.
- `contests`: adds
  - `source text DEFAULT 'academy'`: 'academy' for locally hosted contests,
    'codeforces' for real global contests pulled from the Codeforces API.
  - `external_id text`: the provider's contest id (e.g. Codeforces contest id).
  - `url text`: link to the contest on the provider's site.
  - UNIQUE (source, external_id) so syncing never duplicates a global contest.
2. New tables
- `external_profiles`: cached third-party stats per student.
  - `id` (uuid, pk), `profile_id` (fk profiles, cascade), `provider` ('codeforces' | 'leetcode'),
    `handle` (text), `data` (jsonb: the provider stats shown on the profile),
    `synced_at` (timestamptz). UNIQUE (profile_id, provider).
- `learning_tracks`: ordered topic courses ("Foundations", "Trees & Graphs", ...).
  - `id`, `slug` (unique), `title`, `description`, `icon` (lucide name),
    `difficulty`, `position` (int for ordering), `created_at`.
- `track_problems`: ordered problem sequence within a track.
  - `track_id` (fk learning_tracks, cascade), `problem_id` (fk problems, cascade),
    `position` (int), `note` (text). PRIMARY KEY (track_id, problem_id).
3. Security
- RLS enabled on all three new tables.
- `learning_tracks` / `track_problems`: public read (anon + authenticated), no public
  writes (content is admin/seed managed). Policies: SELECT USING (true).
- `external_profiles`: public read (profiles are already public), but writes only for
  the owner via UPDATE policy (auth.uid() = profile_id's auth_user_id is not enforceable
  for legacy users) — writes are performed server-side by the profile-sync edge
  function using the service role; therefore NO public INSERT/UPDATE/DELETE grants.
- Grants: SELECT on all three new tables to anon + authenticated; INSERT/UPDATE/DELETE
  on external_profiles to service_role only.
4. Important notes
- No data is dropped or destroyed; all changes are additive columns/tables.
- Legacy username-only login continues to work: every policy on existing tables
  already allows anon; auth is an upgrade path, not a break.
*/

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS auth_user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS codeforces_handle text,
  ADD COLUMN IF NOT EXISTS leetcode_handle text,
  ADD COLUMN IF NOT EXISTS sorted_at timestamptz;

ALTER TABLE contests
  ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'academy',
  ADD COLUMN IF NOT EXISTS external_id text,
  ADD COLUMN IF NOT EXISTS url text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'contests_source_external_id_key'
  ) THEN
    ALTER TABLE contests
      ADD CONSTRAINT contests_source_external_id_key UNIQUE (source, external_id);
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS external_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  provider text NOT NULL,
  handle text NOT NULL DEFAULT '',
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  synced_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (profile_id, provider)
);

CREATE TABLE IF NOT EXISTS learning_tracks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  icon text NOT NULL DEFAULT 'book-open',
  difficulty text NOT NULL DEFAULT 'Beginner',
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS track_problems (
  track_id uuid NOT NULL REFERENCES learning_tracks(id) ON DELETE CASCADE,
  problem_id uuid NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  position integer NOT NULL DEFAULT 0,
  note text NOT NULL DEFAULT '',
  PRIMARY KEY (track_id, problem_id)
);

CREATE INDEX IF NOT EXISTS idx_track_problems_track ON track_problems(track_id, position);
CREATE INDEX IF NOT EXISTS idx_external_profiles_provider ON external_profiles(provider, handle);

ALTER TABLE external_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE learning_tracks ENABLE ROW LEVEL SECURITY;
ALTER TABLE track_problems ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON external_profiles, learning_tracks, track_problems TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON external_profiles TO service_role;

DROP POLICY IF EXISTS "public_read_external_profiles" ON external_profiles;
CREATE POLICY "public_read_external_profiles" ON external_profiles
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_read_learning_tracks" ON learning_tracks;
CREATE POLICY "public_read_learning_tracks" ON learning_tracks
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_read_track_problems" ON track_problems;
CREATE POLICY "public_read_track_problems" ON track_problems
FOR SELECT TO anon, authenticated USING (true);
