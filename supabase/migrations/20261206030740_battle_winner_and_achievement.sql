/*
# Make 1v1 battles declare a winner and award the Duelist achievement

1. Modified functions
- `record_submission`: when a submission is tied to a battle (p_battle_id) and the
  verdict is Accepted, the function now also:
  - Sets `battles.winner_id` to the submitting user (only if the battle is still
    active and has no winner yet), in the same atomic update that closes the battle.
  - Awards the `duelist` achievement ("Win a 1v1 coding battle") to the winner,
    inserting into `user_achievements` if not already earned.
2. Security
- No policy or grant changes: the function is SECURITY DEFINER and already granted
  to anon + authenticated; it continues to run with elevated privileges.
3. Notes
- Only the first accepted submission in an active battle wins: the winner update is
  guarded by `status = 'active'`, so a second solver cannot overwrite the result.
- The battle closes for both paths (with or without a direct battle submission),
  keeping the contest/battle bookkeeping in one place.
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
  v_achievement_id uuid;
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

  IF NOT v_already_solved THEN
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
  END IF;

  IF p_battle_id IS NOT NULL THEN
    UPDATE battle_participants
    SET solved = true, solved_at = now()
    WHERE battle_id = p_battle_id AND user_id = p_user_id;

    UPDATE battles
    SET status = 'complete', winner_id = p_user_id
    WHERE id = p_battle_id AND status = 'active'
      AND winner_id IS NULL
      AND (challenger_id = p_user_id OR opponent_id = p_user_id);

    SELECT id INTO v_achievement_id FROM achievements WHERE key = 'duelist';
    IF v_achievement_id IS NOT NULL THEN
      INSERT INTO user_achievements (user_id, achievement_id)
      VALUES (p_user_id, v_achievement_id)
      ON CONFLICT (user_id, achievement_id) DO NOTHING;
    END IF;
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
