/*
# record_submission function

- record_submission: SECURITY DEFINER PL/pgSQL function. Inserts the submission row;
  on a first-time Accepted verdict awards points to user + house, updates streak and
  solved count, writes a user_points ledger entry, and updates battle/contest state.
- EXECUTE is granted to anon + authenticated (username-based demo login); grants are
  applied in a follow-up statement because this migration contains a single statement.
*/

CREATE OR REPLACE FUNCTION record_submission(
  p_user_id uuid,
  p_problem_id uuid,
  p_verdict text,
  p_language text,
  p_code text,
  p_runtime_ms integer DEFAULT NULL,
  p_contest_id uuid DEFAULT NULL,
  p_battle_id uuid DEFAULT NULL
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_submission_id uuid;
  v_points integer;
  v_already_solved boolean;
  v_today date := current_date;
  v_last date;
  v_streak integer;
  v_house_id uuid;
  v_contest_start timestamptz;
  v_contest_end timestamptz;
  v_contest_valid boolean := false;
BEGIN
  IF p_verdict IS NULL OR p_verdict NOT IN ('Accepted', 'Wrong Answer', 'Runtime Error', 'Time Limit Exceeded', 'Compilation Error') THEN
    RAISE EXCEPTION 'Invalid verdict: %', COALESCE(p_verdict, 'NULL');
  END IF;

  INSERT INTO submissions (user_id, problem_id, contest_id, battle_id, language, code, verdict, runtime_ms)
  VALUES (p_user_id, p_problem_id, p_contest_id, p_battle_id, p_language, p_code, p_verdict, p_runtime_ms)
  RETURNING id INTO v_submission_id;

  IF p_verdict <> 'Accepted' THEN
    RETURN v_submission_id;
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM submissions
    WHERE user_id = p_user_id AND problem_id = p_problem_id
      AND verdict = 'Accepted' AND id <> v_submission_id
  ) INTO v_already_solved;

  IF v_already_solved THEN
    RETURN v_submission_id;
  END IF;

  SELECT points INTO v_points FROM problems WHERE id = p_problem_id;

  SELECT last_solved_date, streak, house_id INTO v_last, v_streak, v_house_id
  FROM profiles WHERE id = p_user_id;

  IF v_last = v_today THEN
    v_streak := COALESCE(v_streak, 0);
  ELSIF v_last = v_today - 1 THEN
    v_streak := COALESCE(v_streak, 0) + 1;
  ELSE
    v_streak := 1;
  END IF;

  UPDATE profiles
  SET points = points + v_points,
      xp = xp + v_points,
      problems_solved = problems_solved + 1,
      streak = v_streak,
      last_solved_date = v_today
  WHERE id = p_user_id;

  INSERT INTO user_points (user_id, points, source, description)
  VALUES (p_user_id, v_points, 'problem', 'Solved a problem');

  IF v_house_id IS NOT NULL THEN
    UPDATE houses SET total_points = total_points + v_points WHERE id = v_house_id;
  END IF;

  IF p_battle_id IS NOT NULL THEN
    UPDATE battle_participants
    SET solved = true, solved_at = now()
    WHERE battle_id = p_battle_id AND user_id = p_user_id;

    UPDATE battles SET status = 'complete' WHERE id = p_battle_id AND status = 'active';
  END IF;

  IF p_contest_id IS NOT NULL THEN
    SELECT starts_at, ends_at INTO v_contest_start, v_contest_end FROM contests WHERE id = p_contest_id;
    v_contest_valid := now() BETWEEN v_contest_start AND v_contest_end;
    IF v_contest_valid THEN
      INSERT INTO contest_participants (contest_id, user_id, score)
      VALUES (p_contest_id, p_user_id, 0)
      ON CONFLICT (contest_id, user_id) DO NOTHING;

      UPDATE contest_participants
      SET score = score + v_points
      WHERE contest_id = p_contest_id AND user_id = p_user_id;
    END IF;
  END IF;

  RETURN v_submission_id;
END;
$$;
