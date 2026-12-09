/*
# Seed a welcome contest

1. Data
- One demo contest ("Yule Tournament — Winter Trials") running from now for 7 days,
  seeded with three sample problems so the contests page and scoreboard have content
  on first visit.
2. Notes
- Idempotent via a title lookup; no transaction control statements.
- The contest is created with created_by NULL (no demo admin user is hardcoded).
*/

DO $$
DECLARE
  v_contest_id uuid;
  v_existing uuid;
BEGIN
  SELECT id INTO v_existing FROM contests WHERE title = 'Yule Tournament — Winter Trials';
  IF v_existing IS NOT NULL THEN
    RETURN;
  END IF;

  INSERT INTO contests (title, description, starts_at, ends_at)
  VALUES (
    'Yule Tournament — Winter Trials',
    'The first open tournament of the season. Three problems, seven days, glory for your house.',
    now(),
    now() + interval '7 days'
  )
  RETURNING id INTO v_contest_id;

  INSERT INTO contest_problems (contest_id, problem_id, position)
  SELECT v_contest_id, id, v.position
  FROM (VALUES
    ('two-sum', 0),
    ('climbing-stairs', 1),
    ('coin-change', 2)
  ) AS v(slug, position)
  JOIN problems p ON p.slug = v.slug;
END;
$$;
