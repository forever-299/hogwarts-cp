/*
# contest_problems junction + seed fix

1. New Tables
- contest_problems: links contests to the problems that make up the contest.
  Composite primary key (contest_id, problem_id).
2. Security
- RLS enabled; read/insert/delete for anon + authenticated (shared demo data).
3. Data
- Fix a leading-space typo in one achievement name.
*/

CREATE TABLE IF NOT EXISTS contest_problems (
  contest_id uuid NOT NULL REFERENCES contests(id) ON DELETE CASCADE,
  problem_id uuid NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  position integer NOT NULL DEFAULT 0,
  PRIMARY KEY (contest_id, problem_id)
);

ALTER TABLE contest_problems ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON contest_problems TO anon, authenticated;

DROP POLICY IF EXISTS "public_read_contest_problems" ON contest_problems;
CREATE POLICY "public_read_contest_problems" ON contest_problems FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "public_insert_contest_problems" ON contest_problems;
CREATE POLICY "public_insert_contest_problems" ON contest_problems FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "public_delete_contest_problems" ON contest_problems;
CREATE POLICY "public_delete_contest_problems" ON contest_problems FOR DELETE TO anon, authenticated USING (true);

UPDATE achievements SET name = 'Charms Master' WHERE key = ' Charms Master' OR key = 'charms_master';
