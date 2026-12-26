-- Ensure competitive submit RPCs pass attempt + user into lifeline-aware grading.

create or replace function public.submit_pvp_attempt(
  _room_id     uuid,
  _attempt_id  uuid,
  _duration_ms integer,
  _answers     jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid          uuid := auth.uid();
  v_room         public.pvp_rooms%rowtype;
  v_participant  public.pvp_participants%rowtype;
  v_graded       jsonb;
  v_correct      smallint;
  v_total        smallint;
  v_score        integer;
  v_best_streak  smallint;
begin
  if v_uid is null then raise exception 'Authentication required'; end if;
  if not public.is_pvp_room_participant(_room_id, v_uid) then
    raise exception 'Not a participant in this room';
  end if;

  select * into v_room from public.pvp_rooms where id = _room_id for update;
  if not found then raise exception 'Room not found'; end if;
  if v_room.room_mode <> 'pvp'::public.room_mode then raise exception 'Not a PvP room'; end if;
  if v_room.status <> 'playing' then raise exception 'Room is not in progress'; end if;

  select * into v_participant
  from public.pvp_participants
  where room_id = _room_id and user_id = v_uid
  for update;

  if v_participant.submitted_at is not null then
    if v_participant.attempt_id = _attempt_id then
      return jsonb_build_object(
        'correct', v_participant.correct, 'total', v_participant.total,
        'score', v_participant.score, 'best_streak', v_participant.best_streak,
        'duplicate', true, 'room_state', public.build_pvp_room_state(_room_id)
      );
    end if;
    raise exception 'Already submitted for this match';
  end if;

  v_graded := public.grade_quiz_submission(
    v_room.quiz_id, _answers, _duration_ms, true, _attempt_id, v_uid
  );

  v_correct := (v_graded->>'correct')::smallint;
  v_total := (v_graded->>'total')::smallint;
  v_score := (v_graded->>'score')::integer;
  v_best_streak := (v_graded->>'best_streak')::smallint;

  update public.pvp_participants
  set attempt_id = _attempt_id, submitted_at = now(),
      correct = v_correct, total = v_total, score = v_score,
      best_streak = v_best_streak, duration_ms = _duration_ms
  where room_id = _room_id and user_id = v_uid;

  perform public.complete_pvp_match_if_ready(_room_id);

  return jsonb_build_object(
    'correct', v_correct, 'total', v_total, 'score', v_score,
    'best_streak', v_best_streak, 'duplicate', false,
    'room_state', public.build_pvp_room_state(_room_id)
  );
end;
$$;

revoke all on function public.submit_pvp_attempt(uuid, uuid, integer, jsonb) from public, anon;
grant execute on function public.submit_pvp_attempt(uuid, uuid, integer, jsonb) to authenticated;

create or replace function public.submit_multiplayer_attempt(
  _room_id uuid, _attempt_id uuid, _duration_ms integer, _answers jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.pvp_rooms%rowtype;
  v_participant public.pvp_participants%rowtype;
  v_graded jsonb;
  v_correct smallint;
  v_total smallint;
  v_score integer;
  v_best_streak smallint;
begin
  if v_uid is null then raise exception 'Authentication required'; end if;
  if _room_id is null then raise exception 'room_id is required'; end if;
  if _attempt_id is null then raise exception 'attempt_id is required and must not be null'; end if;
  if _duration_ms is null or _duration_ms <= 0 then raise exception 'duration_ms must be > 0'; end if;
  if not public.is_pvp_room_participant(_room_id, v_uid) then
    raise exception 'Not a participant in this room';
  end if;
  select * into v_room from public.pvp_rooms where id = _room_id for update;
  if not found then raise exception 'Room not found'; end if;
  if v_room.room_mode <> 'multiplayer'::public.room_mode then raise exception 'Not a multiplayer room'; end if;
  if v_room.status = 'completed' then raise exception 'Match is already completed'; end if;
  if v_room.status = 'cancelled' then raise exception 'Room is cancelled'; end if;
  if v_room.status <> 'playing' then raise exception 'Room is not in progress'; end if;
  select * into v_participant from public.pvp_participants
  where room_id = _room_id and user_id = v_uid for update;
  if not found then raise exception 'Participant not found'; end if;
  if v_participant.submitted_at is not null then
    if v_participant.attempt_id = _attempt_id then
      return jsonb_build_object(
        'correct', v_participant.correct, 'total', v_participant.total,
        'score', v_participant.score, 'best_streak', v_participant.best_streak,
        'duplicate', true, 'room_state', public.build_multiplayer_room_state(_room_id)
      );
    end if;
    raise exception 'Already submitted for this match';
  end if;
  v_graded := public.grade_quiz_submission(
    v_room.quiz_id, _answers, _duration_ms, true, _attempt_id, v_uid
  );
  v_correct := (v_graded->>'correct')::smallint;
  v_total := (v_graded->>'total')::smallint;
  v_score := (v_graded->>'score')::integer;
  v_best_streak := (v_graded->>'best_streak')::smallint;
  update public.pvp_participants
  set attempt_id = _attempt_id, submitted_at = now(),
      correct = v_correct, total = v_total, score = v_score,
      best_streak = v_best_streak, duration_ms = _duration_ms
  where room_id = _room_id and user_id = v_uid;
  insert into public.quiz_attempts (
    attempt_id, user_id, quiz_id, mode, score,
    correct, total, best_streak, xp_earned, credits_earned, duration_ms
  ) values (
    _attempt_id, v_uid, v_room.quiz_id, 'multiplayer',
    v_score, v_correct, v_total, v_best_streak, 0, 0, _duration_ms
  ) on conflict (attempt_id) do nothing;
  perform public.complete_multiplayer_match_if_ready(_room_id);
  return jsonb_build_object(
    'correct', v_correct, 'total', v_total, 'score', v_score,
    'best_streak', v_best_streak, 'duplicate', false,
    'room_state', public.build_multiplayer_room_state(_room_id)
  );
end;
$$;

revoke all on function public.submit_multiplayer_attempt(uuid, uuid, integer, jsonb) from public, anon;
grant execute on function public.submit_multiplayer_attempt(uuid, uuid, integer, jsonb) to authenticated;

notify pgrst, 'reload schema';