-- Allow PvP / multiplayer players to quit a match in progress without
-- leaving the opponent stuck, awarding incomplete-game rewards, or
-- disconnecting remaining multiplayer participants.

CREATE OR REPLACE FUNCTION public.leave_pvp_room(_room_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_room public.pvp_rooms%ROWTYPE;
  v_count integer;
  v_cancelled boolean := false;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF _room_id IS NULL THEN
    RAISE EXCEPTION 'room_id is required';
  END IF;

  SELECT * INTO v_room FROM public.pvp_rooms WHERE id = _room_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Room not found';
  END IF;
  IF v_room.room_mode <> 'pvp'::public.room_mode THEN
    RAISE EXCEPTION 'Not a PvP room';
  END IF;

  IF NOT public.is_pvp_room_participant(_room_id, v_uid) THEN
    RETURN jsonb_build_object(
      'room_id', _room_id,
      'left', true,
      'cancelled', v_room.status = 'cancelled',
      'already_left', true
    );
  END IF;

  DELETE FROM public.pvp_participants WHERE room_id = _room_id AND user_id = v_uid;
  SELECT COUNT(*) INTO v_count FROM public.pvp_participants WHERE room_id = _room_id;

  IF v_room.status IN ('waiting', 'ready') THEN
    IF v_count = 0 OR v_uid = v_room.host_user_id THEN
      UPDATE public.pvp_rooms
      SET status = 'cancelled', completed_at = COALESCE(completed_at, now())
      WHERE id = _room_id;
      v_cancelled := true;
    ELSIF v_room.status = 'ready' THEN
      UPDATE public.pvp_rooms SET status = 'waiting' WHERE id = _room_id;
    END IF;
  ELSIF v_room.status = 'playing' AND v_room.rewards_settled_at IS NULL THEN
    -- 1v1: a mid-match quit ends the duel without rewards so the opponent is not stranded.
    UPDATE public.pvp_rooms
    SET status = 'cancelled', completed_at = COALESCE(completed_at, now())
    WHERE id = _room_id AND rewards_settled_at IS NULL;
    v_cancelled := true;
  ELSIF v_count = 0 AND v_room.status <> 'completed' THEN
    UPDATE public.pvp_rooms
    SET status = 'cancelled', completed_at = COALESCE(completed_at, now())
    WHERE id = _room_id;
    v_cancelled := true;
  END IF;

  RETURN jsonb_build_object('room_id', _room_id, 'left', true, 'cancelled', v_cancelled);
END;
$$;

CREATE OR REPLACE FUNCTION public.leave_multiplayer_room(_room_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_room public.pvp_rooms%ROWTYPE;
  v_count integer;
  v_cancelled boolean := false;
  v_submitted_at timestamptz;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF _room_id IS NULL THEN
    RAISE EXCEPTION 'room_id is required';
  END IF;

  SELECT * INTO v_room FROM public.pvp_rooms WHERE id = _room_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Room not found';
  END IF;
  IF v_room.room_mode <> 'multiplayer'::public.room_mode THEN
    RAISE EXCEPTION 'Not a multiplayer room';
  END IF;

  IF NOT public.is_pvp_room_participant(_room_id, v_uid) THEN
    RETURN jsonb_build_object(
      'room_id', _room_id,
      'left', true,
      'cancelled', v_room.status = 'cancelled',
      'already_left', true
    );
  END IF;

  IF v_room.status = 'playing' THEN
    SELECT pp.submitted_at
    INTO v_submitted_at
    FROM public.pvp_participants pp
    WHERE pp.room_id = _room_id AND pp.user_id = v_uid;

    IF v_submitted_at IS NOT NULL THEN
      -- Keep the submitted row for rankings; the client just leaves locally.
      RETURN jsonb_build_object('room_id', _room_id, 'left', true, 'cancelled', false);
    END IF;

    DELETE FROM public.pvp_participants WHERE room_id = _room_id AND user_id = v_uid;
    SELECT COUNT(*) INTO v_count FROM public.pvp_participants WHERE room_id = _room_id;

    UPDATE public.pvp_rooms
    SET active_player_count = v_count
    WHERE id = _room_id;

    IF v_count = 0 THEN
      UPDATE public.pvp_rooms
      SET status = 'cancelled', completed_at = COALESCE(completed_at, now())
      WHERE id = _room_id AND rewards_settled_at IS NULL;
      v_cancelled := true;
    ELSE
      PERFORM public.complete_multiplayer_match_if_ready(_room_id);
    END IF;

    RETURN jsonb_build_object('room_id', _room_id, 'left', true, 'cancelled', v_cancelled);
  END IF;

  DELETE FROM public.pvp_participants WHERE room_id = _room_id AND user_id = v_uid;
  SELECT COUNT(*) INTO v_count FROM public.pvp_participants WHERE room_id = _room_id;

  IF v_count = 0 OR (v_uid = v_room.host_user_id AND v_room.status IN ('waiting', 'ready')) THEN
    UPDATE public.pvp_rooms
    SET status = 'cancelled', completed_at = COALESCE(completed_at, now())
    WHERE id = _room_id;
    v_cancelled := true;
  ELSE
    UPDATE public.pvp_rooms SET status = 'waiting' WHERE id = _room_id AND status = 'ready';
    PERFORM public.sync_multiplayer_room_ready_state(_room_id);
  END IF;

  RETURN jsonb_build_object('room_id', _room_id, 'left', true, 'cancelled', v_cancelled);
END;
$$;

REVOKE ALL ON FUNCTION public.leave_pvp_room(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.leave_pvp_room(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.leave_multiplayer_room(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.leave_multiplayer_room(uuid) TO authenticated;

NOTIFY pgrst, 'reload schema';
