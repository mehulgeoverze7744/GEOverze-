-- Live PvP / Multiplayer match presence and participant status.
-- Additive: does not drop tables, truncate rows, or change scoring/rewards.
-- Do not apply to production until reviewed.

alter table public.pvp_participants
  add column if not exists last_seen_at timestamptz not null default now();

alter table public.pvp_participants
  add column if not exists left_at timestamptz;

comment on column public.pvp_participants.last_seen_at is
  'Presence heartbeat from touch_pvp_presence(). Stale values mean DISCONNECTED, not a forfeit.';

comment on column public.pvp_participants.left_at is
  'Set when a player explicitly quits a match in progress. Null for active or finished players.';

create index if not exists pvp_participants_room_active_idx
  on public.pvp_participants (room_id)
  where left_at is null;

-- ---------------------------------------------------------------------------
-- Live status helpers
-- ---------------------------------------------------------------------------
create or replace function public.pvp_live_participant_status(
  _submitted_at timestamptz,
  _left_at timestamptz,
  _last_seen_at timestamptz
)
returns text
language sql
stable
set search_path = public
as $$
  select case
    when _left_at is not null then 'left'
    when _submitted_at is not null then 'finished'
    when _last_seen_at is not null
      and _last_seen_at < now() - interval '25 seconds' then 'disconnected'
    else 'playing'
  end;
$$;

revoke all on function public.pvp_live_participant_status(timestamptz, timestamptz, timestamptz) from public, anon;

create or replace function public.pvp_live_match_phase(
  _status public.pvp_room_status,
  _active_count integer,
  _finished_count integer
)
returns text
language sql
immutable
set search_path = public
as $$
  select case
    when _status = 'cancelled' then 'cancelled'
    when _status = 'completed' then 'completed'
    when _status in ('waiting', 'ready') then 'waiting'
    when coalesce(_finished_count, 0) > 0
      and coalesce(_finished_count, 0) < greatest(coalesce(_active_count, 0), 1)
      then 'results_pending'
    else 'in_progress'
  end;
$$;

revoke all on function public.pvp_live_match_phase(public.pvp_room_status, integer, integer) from public, anon;

create or replace function public.touch_pvp_presence(_room_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;
  if _room_id is null then
    raise exception 'room_id is required';
  end if;
  if not public.is_pvp_room_participant(_room_id, v_uid) then
    raise exception 'Not a participant in this room';
  end if;

  update public.pvp_participants
  set last_seen_at = now()
  where room_id = _room_id
    and user_id = v_uid
    and left_at is null;
end;
$$;

revoke all on function public.touch_pvp_presence(uuid) from public, anon;
grant execute on function public.touch_pvp_presence(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Leave: keep the row so peers see LEFT MATCH. Lobby still deletes.
-- ---------------------------------------------------------------------------
create or replace function public.leave_pvp_room(_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.pvp_rooms%rowtype;
  v_count integer;
  v_cancelled boolean := false;
  v_left_at timestamptz;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;
  if _room_id is null then
    raise exception 'room_id is required';
  end if;

  select * into v_room from public.pvp_rooms where id = _room_id for update;
  if not found then
    raise exception 'Room not found';
  end if;
  if v_room.room_mode <> 'pvp'::public.room_mode then
    raise exception 'Not a PvP room';
  end if;

  select pp.left_at
  into v_left_at
  from public.pvp_participants pp
  where pp.room_id = _room_id and pp.user_id = v_uid;

  if not found then
    return jsonb_build_object(
      'room_id', _room_id,
      'left', true,
      'cancelled', v_room.status = 'cancelled',
      'already_left', true
    );
  end if;

  if v_left_at is not null then
    return jsonb_build_object(
      'room_id', _room_id,
      'left', true,
      'cancelled', v_room.status = 'cancelled',
      'already_left', true
    );
  end if;

  if v_room.status in ('waiting', 'ready') then
    delete from public.pvp_participants where room_id = _room_id and user_id = v_uid;
    select count(*) into v_count from public.pvp_participants where room_id = _room_id;

    if v_count = 0 or v_uid = v_room.host_user_id then
      update public.pvp_rooms
      set status = 'cancelled', completed_at = coalesce(completed_at, now())
      where id = _room_id;
      v_cancelled := true;
    elsif v_room.status = 'ready' then
      update public.pvp_rooms set status = 'waiting' where id = _room_id;
    end if;
  elsif v_room.status = 'playing' and v_room.rewards_settled_at is null then
    update public.pvp_participants
    set left_at = now()
    where room_id = _room_id and user_id = v_uid and left_at is null;

    update public.pvp_rooms
    set status = 'cancelled', completed_at = coalesce(completed_at, now())
    where id = _room_id and rewards_settled_at is null;
    v_cancelled := true;
  else
    delete from public.pvp_participants where room_id = _room_id and user_id = v_uid;
    select count(*) into v_count
    from public.pvp_participants
    where room_id = _room_id and left_at is null;

    if v_count = 0 and v_room.status <> 'completed' then
      update public.pvp_rooms
      set status = 'cancelled', completed_at = coalesce(completed_at, now())
      where id = _room_id;
      v_cancelled := true;
    end if;
  end if;

  return jsonb_build_object('room_id', _room_id, 'left', true, 'cancelled', v_cancelled);
end;
$$;

revoke all on function public.leave_pvp_room(uuid) from public, anon;
grant execute on function public.leave_pvp_room(uuid) to authenticated;

create or replace function public.leave_multiplayer_room(_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.pvp_rooms%rowtype;
  v_count integer;
  v_cancelled boolean := false;
  v_submitted_at timestamptz;
  v_left_at timestamptz;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;
  if _room_id is null then
    raise exception 'room_id is required';
  end if;

  select * into v_room from public.pvp_rooms where id = _room_id for update;
  if not found then
    raise exception 'Room not found';
  end if;
  if v_room.room_mode <> 'multiplayer'::public.room_mode then
    raise exception 'Not a multiplayer room';
  end if;

  select pp.submitted_at, pp.left_at
  into v_submitted_at, v_left_at
  from public.pvp_participants pp
  where pp.room_id = _room_id and pp.user_id = v_uid;

  if not found then
    return jsonb_build_object(
      'room_id', _room_id,
      'left', true,
      'cancelled', v_room.status = 'cancelled',
      'already_left', true
    );
  end if;

  if v_left_at is not null then
    return jsonb_build_object(
      'room_id', _room_id,
      'left', true,
      'cancelled', v_room.status = 'cancelled',
      'already_left', true
    );
  end if;

  if v_room.status = 'playing' then
    if v_submitted_at is not null then
      return jsonb_build_object('room_id', _room_id, 'left', true, 'cancelled', false);
    end if;

    update public.pvp_participants
    set left_at = now()
    where room_id = _room_id and user_id = v_uid and left_at is null;

    select count(*) into v_count
    from public.pvp_participants
    where room_id = _room_id and left_at is null;

    update public.pvp_rooms
    set active_player_count = v_count
    where id = _room_id;

    if v_count = 0 then
      update public.pvp_rooms
      set status = 'cancelled', completed_at = coalesce(completed_at, now())
      where id = _room_id and rewards_settled_at is null;
      v_cancelled := true;
    else
      perform public.complete_multiplayer_match_if_ready(_room_id);
    end if;

    return jsonb_build_object('room_id', _room_id, 'left', true, 'cancelled', v_cancelled);
  end if;

  delete from public.pvp_participants where room_id = _room_id and user_id = v_uid;
  select count(*) into v_count from public.pvp_participants where room_id = _room_id;

  if v_count = 0 or (v_uid = v_room.host_user_id and v_room.status in ('waiting', 'ready')) then
    update public.pvp_rooms
    set status = 'cancelled', completed_at = coalesce(completed_at, now())
    where id = _room_id;
    v_cancelled := true;
  else
    update public.pvp_rooms set status = 'waiting' where id = _room_id and status = 'ready';
    perform public.sync_multiplayer_room_ready_state(_room_id);
  end if;

  return jsonb_build_object('room_id', _room_id, 'left', true, 'cancelled', v_cancelled);
end;
$$;

revoke all on function public.leave_multiplayer_room(uuid) from public, anon;
grant execute on function public.leave_multiplayer_room(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Ranking / completion ignore explicit leavers
-- ---------------------------------------------------------------------------
create or replace function public.finalize_multiplayer_rankings(_room_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room               public.pvp_rooms%rowtype;
  v_participant_count  integer;
  v_submitted_count    integer;
begin
  select * into v_room
  from public.pvp_rooms
  where id = _room_id
  for update;

  if not found then
    return;
  end if;

  if v_room.room_mode <> 'multiplayer'::public.room_mode then
    return;
  end if;

  if v_room.rankings_finalized_at is not null then
    return;
  end if;

  if v_room.status not in ('playing', 'completed') then
    return;
  end if;

  if v_room.active_player_count is null then
    raise exception 'active_player_count is required for multiplayer ranking';
  end if;

  select count(*) into v_participant_count
  from public.pvp_participants
  where room_id = _room_id
    and left_at is null;

  if v_participant_count <> v_room.active_player_count then
    raise exception 'Participant count mismatch for multiplayer ranking';
  end if;

  select count(*) into v_submitted_count
  from public.pvp_participants
  where room_id = _room_id
    and submitted_at is not null
    and left_at is null;

  if v_submitted_count <> v_room.active_player_count then
    raise exception 'Not all participants have submitted';
  end if;

  if exists (
    select 1
    from public.pvp_participants
    where room_id = _room_id
      and left_at is null
      and (score is null or submitted_at is null)
  ) then
    raise exception 'All participants must have scores and submitted_at before ranking';
  end if;

  update public.pvp_participants pp
  set finish_rank = ranked.rank_value
  from (
    select
      id,
      row_number() over (
        order by score desc, submitted_at asc
      )::smallint as rank_value
    from public.pvp_participants
    where room_id = _room_id
      and left_at is null
  ) ranked
  where pp.id = ranked.id;

  update public.pvp_rooms
  set rankings_finalized_at = now()
  where id = _room_id
    and rankings_finalized_at is null;
end;
$$;

revoke all on function public.finalize_multiplayer_rankings(uuid) from public, anon, authenticated;

create or replace function public.complete_multiplayer_match_if_ready(_room_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room      public.pvp_rooms%rowtype;
  v_submitted integer;
begin
  select * into v_room
  from public.pvp_rooms
  where id = _room_id
  for update;

  if not found then
    return;
  end if;

  if v_room.room_mode <> 'multiplayer'::public.room_mode then
    return;
  end if;

  if v_room.rewards_settled_at is not null then
    return;
  end if;

  if v_room.status = 'completed'
    and v_room.rankings_finalized_at is not null then
    perform public.settle_multiplayer_match_rewards(_room_id);
    return;
  end if;

  if v_room.rankings_finalized_at is not null then
    if v_room.status <> 'completed' then
      update public.pvp_rooms
      set
        status       = 'completed',
        completed_at = coalesce(completed_at, now())
      where id = _room_id;
    end if;

    perform public.settle_multiplayer_match_rewards(_room_id);
    return;
  end if;

  if v_room.status = 'completed' then
    perform public.finalize_multiplayer_rankings(_room_id);

    update public.pvp_rooms
    set completed_at = coalesce(completed_at, now())
    where id = _room_id;

    perform public.settle_multiplayer_match_rewards(_room_id);
    return;
  end if;

  if v_room.status <> 'playing' then
    return;
  end if;

  if v_room.active_player_count is null then
    raise exception 'active_player_count is required for multiplayer completion';
  end if;

  select count(*) into v_submitted
  from public.pvp_participants
  where room_id = _room_id
    and submitted_at is not null
    and left_at is null;

  if v_submitted < v_room.active_player_count then
    return;
  end if;

  perform public.finalize_multiplayer_rankings(_room_id);

  update public.pvp_rooms
  set
    status       = 'completed',
    completed_at = coalesce(completed_at, now())
  where id = _room_id;

  perform public.settle_multiplayer_match_rewards(_room_id);
end;
$$;

revoke all on function public.complete_multiplayer_match_if_ready(uuid) from public, anon;

create or replace function public.settle_multiplayer_match_rewards(_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room        public.pvp_rooms%rowtype;
  v_participant record;
  v_submitted   integer;
  v_month_key   date;
  v_xp_earned   integer;
  v_credits     integer;
begin
  select * into v_room
  from public.pvp_rooms
  where id = _room_id
  for update;

  if not found then
    raise exception 'Room not found';
  end if;

  if v_room.room_mode <> 'multiplayer'::public.room_mode then
    raise exception 'Not a multiplayer room';
  end if;

  if v_room.rewards_settled_at is not null then
    return jsonb_build_object(
      'already_settled', true,
      'room_id', _room_id
    );
  end if;

  if v_room.status <> 'completed' then
    raise exception 'Room is not completed';
  end if;

  if v_room.rankings_finalized_at is null then
    raise exception 'Rankings must be finalized before reward settlement';
  end if;

  if v_room.completed_at is null then
    raise exception 'Room completed_at is required for reward settlement';
  end if;

  if v_room.active_player_count is null then
    raise exception 'active_player_count is required for multiplayer settlement';
  end if;

  select count(*) into v_submitted
  from public.pvp_participants
  where room_id = _room_id
    and submitted_at is not null
    and left_at is null;

  if v_submitted <> v_room.active_player_count then
    raise exception 'Expected % submitted participants, got %',
      v_room.active_player_count, v_submitted;
  end if;

  if exists (
    select 1
    from public.pvp_participants
    where room_id = _room_id
      and left_at is null
      and finish_rank is null
  ) then
    raise exception 'All participants must have finish_rank before settlement';
  end if;

  v_month_key := date_trunc('month', v_room.completed_at)::date;

  for v_participant in
    select *
    from public.pvp_participants
    where room_id = _room_id
      and left_at is null
    order by finish_rank asc, joined_at asc
  loop
    if v_participant.correct is null or v_participant.total is null then
      raise exception 'Participant % missing graded results', v_participant.user_id;
    end if;

    if v_participant.attempt_id is null then
      raise exception 'Participant % missing attempt_id', v_participant.user_id;
    end if;

    v_xp_earned := greatest(50, v_participant.correct::integer * 25);
    v_credits := case v_participant.finish_rank
      when 1 then 5
      when 2 then 3
      when 3 then 2
      else 0
    end;

    if v_credits > 0 then
      insert into public.credit_transactions (
        user_id, opponent_user_id, room_id, amount, win_tier, month_key
      ) values (
        v_participant.user_id,
        null,
        _room_id,
        v_credits,
        v_participant.finish_rank,
        v_month_key
      )
      on conflict (room_id, user_id) do nothing;
    end if;

    perform public.apply_user_progression_rewards(
      v_participant.user_id,
      v_participant.correct,
      v_participant.total,
      v_xp_earned,
      v_credits,
      v_month_key
    );

    update public.pvp_participants
    set
      xp_earned = v_xp_earned,
      credits_earned = v_credits
    where id = v_participant.id;

    update public.quiz_attempts
    set
      xp_earned = v_xp_earned,
      credits_earned = v_credits
    where attempt_id = v_participant.attempt_id;
  end loop;

  update public.pvp_rooms
  set rewards_settled_at = now()
  where id = _room_id;

  return jsonb_build_object(
    'already_settled', false,
    'room_id', _room_id
  );
end;
$$;

revoke all on function public.settle_multiplayer_match_rewards(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Submit: reject leavers; duplicate attempt_id remains idempotent
-- ---------------------------------------------------------------------------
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
  if v_uid is null then
    raise exception 'Authentication required';
  end if;
  if _room_id is null then
    raise exception 'room_id is required';
  end if;
  if _attempt_id is null then
    raise exception 'attempt_id is required and must not be null';
  end if;
  if _duration_ms is null or _duration_ms <= 0 then
    raise exception 'duration_ms must be > 0';
  end if;
  if not public.is_pvp_room_participant(_room_id, v_uid) then
    raise exception 'Not a participant in this room';
  end if;

  select * into v_room
  from public.pvp_rooms
  where id = _room_id
  for update;

  if not found then
    raise exception 'Room not found';
  end if;
  if v_room.room_mode <> 'pvp'::public.room_mode then
    raise exception 'Not a PvP room';
  end if;
  if v_room.status = 'completed' then
    raise exception 'Match is already completed';
  end if;
  if v_room.status = 'cancelled' then
    raise exception 'Room is cancelled';
  end if;
  if v_room.status <> 'playing' then
    raise exception 'Room is not in progress';
  end if;

  select * into v_participant
  from public.pvp_participants
  where room_id = _room_id
    and user_id = v_uid
  for update;

  if not found then
    raise exception 'Participant not found';
  end if;
  if v_participant.left_at is not null then
    raise exception 'You have left this match';
  end if;

  if v_participant.submitted_at is not null then
    if v_participant.attempt_id = _attempt_id then
      return jsonb_build_object(
        'correct',     v_participant.correct,
        'total',       v_participant.total,
        'score',       v_participant.score,
        'best_streak', v_participant.best_streak,
        'duplicate',   true,
        'room_state',  public.build_pvp_room_state(_room_id)
      );
    end if;
    raise exception 'Already submitted for this match';
  end if;

  v_graded := public.grade_quiz_submission(
    v_room.quiz_id,
    _answers,
    _duration_ms,
    true
  );

  v_correct     := (v_graded->>'correct')::smallint;
  v_total       := (v_graded->>'total')::smallint;
  v_score       := (v_graded->>'score')::integer;
  v_best_streak := (v_graded->>'best_streak')::smallint;

  update public.pvp_participants
  set
    attempt_id   = _attempt_id,
    submitted_at = now(),
    correct      = v_correct,
    total        = v_total,
    score        = v_score,
    best_streak  = v_best_streak,
    duration_ms  = _duration_ms,
    last_seen_at = now()
  where id = v_participant.id;

  perform public.complete_pvp_match_if_ready(_room_id);

  return jsonb_build_object(
    'correct',     v_correct,
    'total',       v_total,
    'score',       v_score,
    'best_streak', v_best_streak,
    'duplicate',   false,
    'room_state',  public.build_pvp_room_state(_room_id)
  );
end;
$$;

revoke all on function public.submit_pvp_attempt(uuid, uuid, integer, jsonb) from public, anon;
grant execute on function public.submit_pvp_attempt(uuid, uuid, integer, jsonb) to authenticated;

create or replace function public.submit_multiplayer_attempt(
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
  if v_uid is null then
    raise exception 'Authentication required';
  end if;
  if _room_id is null then
    raise exception 'room_id is required';
  end if;
  if _attempt_id is null then
    raise exception 'attempt_id is required and must not be null';
  end if;
  if _duration_ms is null or _duration_ms <= 0 then
    raise exception 'duration_ms must be > 0';
  end if;
  if not public.is_pvp_room_participant(_room_id, v_uid) then
    raise exception 'Not a participant in this room';
  end if;

  select * into v_room
  from public.pvp_rooms
  where id = _room_id
  for update;

  if not found then
    raise exception 'Room not found';
  end if;
  if v_room.room_mode <> 'multiplayer'::public.room_mode then
    raise exception 'Not a multiplayer room';
  end if;
  if v_room.status = 'completed' then
    raise exception 'Match is already completed';
  end if;
  if v_room.status = 'cancelled' then
    raise exception 'Room is cancelled';
  end if;
  if v_room.status <> 'playing' then
    raise exception 'Room is not in progress';
  end if;

  select * into v_participant
  from public.pvp_participants
  where room_id = _room_id
    and user_id = v_uid
  for update;

  if not found then
    raise exception 'Participant not found';
  end if;
  if v_participant.left_at is not null then
    raise exception 'You have left this match';
  end if;

  if v_participant.submitted_at is not null then
    if v_participant.attempt_id = _attempt_id then
      return jsonb_build_object(
        'correct',     v_participant.correct,
        'total',       v_participant.total,
        'score',       v_participant.score,
        'best_streak', v_participant.best_streak,
        'duplicate',   true,
        'room_state',  public.build_multiplayer_room_state(_room_id)
      );
    end if;
    raise exception 'Already submitted for this match';
  end if;

  v_graded := public.grade_quiz_submission(
    v_room.quiz_id,
    _answers,
    _duration_ms,
    true
  );

  v_correct     := (v_graded->>'correct')::smallint;
  v_total       := (v_graded->>'total')::smallint;
  v_score       := (v_graded->>'score')::integer;
  v_best_streak := (v_graded->>'best_streak')::smallint;

  update public.pvp_participants
  set
    attempt_id   = _attempt_id,
    submitted_at = now(),
    correct      = v_correct,
    total        = v_total,
    score        = v_score,
    best_streak  = v_best_streak,
    duration_ms  = _duration_ms,
    last_seen_at = now()
  where id = v_participant.id;

  insert into public.quiz_attempts (
    attempt_id, user_id, quiz_id, mode, score,
    correct, total, best_streak,
    xp_earned, credits_earned, duration_ms
  ) values (
    _attempt_id,
    v_uid,
    v_room.quiz_id,
    'multiplayer',
    v_score,
    v_correct,
    v_total,
    v_best_streak,
    0,
    0,
    _duration_ms
  )
  on conflict (attempt_id) do nothing;

  perform public.complete_multiplayer_match_if_ready(_room_id);

  return jsonb_build_object(
    'correct',     v_correct,
    'total',       v_total,
    'score',       v_score,
    'best_streak', v_best_streak,
    'duplicate',   false,
    'room_state',  public.build_multiplayer_room_state(_room_id)
  );
end;
$$;

revoke all on function public.submit_multiplayer_attempt(uuid, uuid, integer, jsonb) from public, anon;
grant execute on function public.submit_multiplayer_attempt(uuid, uuid, integer, jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- Authoritative room snapshots with live status (scores still private)
-- ---------------------------------------------------------------------------
create or replace function public.build_pvp_room_state(_room_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.pvp_rooms%rowtype;
  v_finished integer := 0;
  v_active integer := 0;
  v_phase text;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;
  if not public.is_pvp_room_participant(_room_id, v_uid) then
    raise exception 'Not a participant in this room';
  end if;

  select * into v_room from public.pvp_rooms where id = _room_id;
  if not found then
    raise exception 'Room not found';
  end if;
  if v_room.room_mode <> 'pvp'::public.room_mode then
    raise exception 'Not a PvP room';
  end if;

  select
    count(*) filter (where left_at is null),
    count(*) filter (where left_at is null and submitted_at is not null)
  into v_active, v_finished
  from public.pvp_participants
  where room_id = _room_id;

  v_phase := public.pvp_live_match_phase(v_room.status, v_active, v_finished);

  return jsonb_build_object(
    'server_time', now(),
    'room', jsonb_build_object(
      'id', v_room.id,
      'room_code', v_room.room_code,
      'host_user_id', v_room.host_user_id,
      'quiz_id', v_room.quiz_id,
      'status', v_room.status,
      'match_phase', v_phase,
      'max_players', v_room.max_players,
      'created_at', v_room.created_at,
      'started_at', v_room.started_at,
      'completed_at', v_room.completed_at,
      'winner_user_id', v_room.winner_user_id,
      'is_draw', v_room.status = 'completed' and v_room.winner_user_id is null,
      'rewards_settled_at', v_room.rewards_settled_at,
      'finished_count', v_finished,
      'active_player_count', v_active
    ),
    'participants', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', pp.id,
          'user_id', pp.user_id,
          'is_ready', pp.is_ready,
          'joined_at', pp.joined_at,
          'ready_at', pp.ready_at,
          'is_host', pp.user_id = v_room.host_user_id,
          'username', coalesce(p.username, p.display_name, 'player'),
          'display_name', coalesce(p.display_name, p.username, 'Player'),
          'avatar_id', p.avatar_id,
          'avatar_url', p.avatar_url,
          'level', coalesce(up.level, 1),
          'submitted_at', pp.submitted_at,
          'left_at', pp.left_at,
          'last_seen_at', pp.last_seen_at,
          'live_status', public.pvp_live_participant_status(pp.submitted_at, pp.left_at, pp.last_seen_at),
          'correct', case when pp.user_id = v_uid or v_room.status = 'completed' then pp.correct else null end,
          'total', case when pp.user_id = v_uid or v_room.status = 'completed' then pp.total else null end,
          'score', case when pp.user_id = v_uid or v_room.status = 'completed' then pp.score else null end,
          'best_streak', case when pp.user_id = v_uid or v_room.status = 'completed' then pp.best_streak else null end,
          'duration_ms', case when pp.user_id = v_uid or v_room.status = 'completed' then pp.duration_ms else null end,
          'xp_earned', case when v_room.rewards_settled_at is not null then pp.xp_earned else null end,
          'credits_earned', case when v_room.rewards_settled_at is not null then pp.credits_earned else null end
        )
        order by pp.joined_at
      )
      from public.pvp_participants pp
      left join public.profiles p on p.id = pp.user_id
      left join public.user_progression up on up.user_id = pp.user_id
      where pp.room_id = _room_id
    ), '[]'::jsonb)
  );
end;
$$;

create or replace function public.build_multiplayer_room_state(_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.pvp_rooms%rowtype;
  v_results_public boolean;
  v_rewards_public boolean;
  v_finished integer := 0;
  v_active integer := 0;
  v_phase text;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;
  if not public.is_pvp_room_participant(_room_id, v_uid) then
    raise exception 'Not a participant in this room';
  end if;

  select * into v_room from public.pvp_rooms where id = _room_id;
  if not found then
    raise exception 'Room not found';
  end if;
  if v_room.room_mode <> 'multiplayer'::public.room_mode then
    raise exception 'Not a multiplayer room';
  end if;

  if v_room.status = 'completed' and v_room.rankings_finalized_at is null then
    perform public.complete_multiplayer_match_if_ready(_room_id);
    select * into v_room from public.pvp_rooms where id = _room_id;
  end if;
  if v_room.status = 'completed' and v_room.rankings_finalized_at is not null and v_room.rewards_settled_at is null then
    perform public.complete_multiplayer_match_if_ready(_room_id);
    select * into v_room from public.pvp_rooms where id = _room_id;
  end if;

  v_results_public := v_room.status = 'completed' and v_room.rankings_finalized_at is not null;
  v_rewards_public := v_room.status = 'completed' and v_room.rewards_settled_at is not null;

  select
    count(*) filter (where left_at is null),
    count(*) filter (where left_at is null and submitted_at is not null)
  into v_active, v_finished
  from public.pvp_participants
  where room_id = _room_id;

  v_phase := public.pvp_live_match_phase(
    v_room.status,
    coalesce(v_room.active_player_count, v_active),
    v_finished
  );

  return jsonb_build_object(
    'server_time', now(),
    'room', jsonb_build_object(
      'id', v_room.id,
      'room_code', v_room.room_code,
      'host_user_id', v_room.host_user_id,
      'quiz_id', v_room.quiz_id,
      'status', v_room.status,
      'match_phase', v_phase,
      'room_mode', v_room.room_mode,
      'min_players', v_room.min_players,
      'max_players', v_room.max_players,
      'active_player_count', v_room.active_player_count,
      'finished_count', v_finished,
      'created_at', v_room.created_at,
      'started_at', v_room.started_at,
      'completed_at', v_room.completed_at,
      'rankings_finalized_at', v_room.rankings_finalized_at,
      'rewards_settled_at', v_room.rewards_settled_at
    ),
    'participants', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', pp.id,
          'user_id', pp.user_id,
          'is_ready', pp.is_ready,
          'joined_at', pp.joined_at,
          'ready_at', pp.ready_at,
          'is_host', pp.user_id = v_room.host_user_id,
          'username', coalesce(p.username, p.display_name, 'player'),
          'display_name', coalesce(p.display_name, p.username, 'Player'),
          'avatar_id', p.avatar_id,
          'avatar_url', p.avatar_url,
          'level', coalesce(up.level, 1),
          'submitted_at', pp.submitted_at,
          'left_at', pp.left_at,
          'last_seen_at', pp.last_seen_at,
          'live_status', public.pvp_live_participant_status(pp.submitted_at, pp.left_at, pp.last_seen_at),
          'correct', case when pp.user_id = v_uid or v_results_public then pp.correct else null end,
          'total', case when pp.user_id = v_uid or v_results_public then pp.total else null end,
          'score', case when pp.user_id = v_uid or v_results_public then pp.score else null end,
          'best_streak', case when pp.user_id = v_uid or v_results_public then pp.best_streak else null end,
          'duration_ms', case when pp.user_id = v_uid or v_results_public then pp.duration_ms else null end,
          'finish_rank', case when v_results_public then pp.finish_rank else null end,
          'xp_earned', case when v_rewards_public then pp.xp_earned else null end,
          'credits_earned', case when v_rewards_public then pp.credits_earned else null end
        )
        order by
          case when v_results_public then pp.finish_rank end asc nulls last,
          pp.joined_at
      )
      from public.pvp_participants pp
      left join public.profiles p on p.id = pp.user_id
      left join public.user_progression up on up.user_id = pp.user_id
      where pp.room_id = _room_id
    ), '[]'::jsonb)
  );
end;
$$;

notify pgrst, 'reload schema';
