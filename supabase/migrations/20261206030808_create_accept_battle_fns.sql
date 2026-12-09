/*
# Atomic battle create/accept functions (corrected)

1. Fixed functions
- Drops the erroneous `create_battle(p_problem_id, p_opponent_id)` draft that only
  raised an exception.
- `create_battle(p_user_id uuid, p_problem_id uuid, p_opponent_id uuid DEFAULT NULL)
  RETURNS uuid`: creates a 1v1 battle.
  - Validates the problem exists and the caller is not duelling themselves.
  - With an opponent: status 'active', opponent_id set, BOTH players registered in
    battle_participants within the same statement.
  - Without: status 'open' (anyone can accept), only the challenger registered.
  - Returns the new battle id.
- `accept_battle(p_user_id uuid, p_battle_id uuid) RETURNS uuid`: atomically accepts
  an 'open' battle as p_user_id: sets status 'active', fills opponent_id, and
  inserts the caller's battle_participants row. Returns the battle id, or NULL if
  the battle is not open or the caller is the challenger (no state change).
2. Security
- SECURITY DEFINER with SET search_path = public; the app is username-based (no
  Supabase auth accounts), so identity is the profiles.id the client passes — the
  same convention record_submission already uses.
- EXECUTE granted to anon + authenticated; the draft's grant is replaced by a
  grant on the new signatures and the broken signature is dropped.
3. Notes
- idempotent via CREATE OR REPLACE / DROP IF EXISTS; safe to re-run.
*/

DROP FUNCTION IF EXISTS create_battle(uuid, uuid);

CREATE OR REPLACE FUNCTION create_battle(
  p_user_id uuid,
  p_problem_id uuid,
  p_opponent_id uuid DEFAULT NULL
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_battle_id uuid;
  v_opponent uuid := NULL;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM profiles WHERE id = p_user_id) THEN
    RAISE EXCEPTION 'Unknown user';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM problems WHERE id = p_problem_id) THEN
    RAISE EXCEPTION 'Unknown problem';
  END IF;

  IF p_opponent_id IS NOT NULL THEN
    IF p_opponent_id = p_user_id THEN
      RAISE EXCEPTION 'You cannot duel yourself';
    END IF;
    SELECT id INTO v_opponent FROM profiles WHERE id = p_opponent_id;
    IF v_opponent IS NULL THEN
      RAISE EXCEPTION 'Unknown opponent';
    END IF;
  END IF;

  INSERT INTO battles (challenger_id, opponent_id, problem_id, status)
  VALUES (p_user_id, v_opponent, p_problem_id, CASE WHEN v_opponent IS NULL THEN 'open' ELSE 'active' END)
  RETURNING id INTO v_battle_id;

  INSERT INTO battle_participants (battle_id, user_id) VALUES (v_battle_id, p_user_id);
  IF v_opponent IS NOT NULL THEN
    INSERT INTO battle_participants (battle_id, user_id) VALUES (v_battle_id, v_opponent);
  END IF;

  RETURN v_battle_id;
END;
$$;

CREATE OR REPLACE FUNCTION accept_battle(
  p_user_id uuid,
  p_battle_id uuid
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_battle battles%ROWTYPE;
BEGIN
  SELECT * INTO v_battle FROM battles WHERE id = p_battle_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Battle not found';
  END IF;

  IF v_battle.status <> 'open' THEN
    RETURN NULL;
  END IF;

  IF v_battle.challenger_id = p_user_id THEN
    RETURN NULL;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM profiles WHERE id = p_user_id) THEN
    RAISE EXCEPTION 'Unknown user';
  END IF;

  UPDATE battles
  SET status = 'active', opponent_id = p_user_id
  WHERE id = p_battle_id;

  INSERT INTO battle_participants (battle_id, user_id)
  VALUES (p_battle_id, p_user_id)
  ON CONFLICT (battle_id, user_id) DO NOTHING;

  RETURN p_battle_id;
END;
$$;

GRANT EXECUTE ON FUNCTION create_battle(uuid, uuid, uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION accept_battle(uuid, uuid) TO anon, authenticated;
