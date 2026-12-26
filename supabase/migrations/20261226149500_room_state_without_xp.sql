-- Room participant snapshots: credits only (no xp_earned column or JSON key).
-- Uses live-sync builders when live RPCs exist; otherwise legacy compact builders.

do $migrate$
begin
  if to_regprocedure('public.pvp_live_participant_status(timestamptz,timestamptz,timestamptz)') is not null then
    execute $live_pvp$
create or replace function public.build_pvp_room_state(_room_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $fn$
declare
  v_uid uuid := auth.uid();
  v_room public.pvp_rooms%rowtype;
  v_finished integer := 0;
  v_active integer := 0;
  v_phase text;
begin
  if v_uid is null then raise exception 'Authentication required'; end if;
  if not public.is_pvp_room_participant(_room_id, v_uid) then
    raise exception 'Not a participant in this room';
  end if;
  select * into v_room from public.pvp_rooms where id = _room_id;
  if not found then raise exception 'Room not found'; end if;
  if v_room.room_mode <> 'pvp'::public.room_mode then raise exception 'Not a PvP room'; end if;
  select
    count(*) filter (where left_at is null),
    count(*) filter (where left_at is null and submitted_at is not null)
  into v_active, v_finished
  from public.pvp_participants where room_id = _room_id;
  v_phase := public.pvp_live_match_phase(v_room.status, v_active, v_finished);
  return jsonb_build_object(
    'server_time', now(),
    'room', jsonb_build_object(
      'id', v_room.id, 'room_code', v_room.room_code, 'host_user_id', v_room.host_user_id,
      'quiz_id', v_room.quiz_id, 'status', v_room.status, 'match_phase', v_phase,
      'max_players', v_room.max_players, 'created_at', v_room.created_at,
      'started_at', v_room.started_at, 'completed_at', v_room.completed_at,
      'winner_user_id', v_room.winner_user_id,
      'is_draw', v_room.status = 'completed' and v_room.winner_user_id is null,
      'rewards_settled_at', v_room.rewards_settled_at,
      'finished_count', v_finished, 'active_player_count', v_active
    ),
    'participants', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', pp.id, 'user_id', pp.user_id, 'is_ready', pp.is_ready,
          'joined_at', pp.joined_at, 'ready_at', pp.ready_at,
          'is_host', pp.user_id = v_room.host_user_id,
          'username', coalesce(p.username, p.display_name, 'player'),
          'display_name', coalesce(p.display_name, p.username, 'Player'),
          'avatar_id', p.avatar_id, 'avatar_url', p.avatar_url,
          'level', coalesce(up.level, 1), 'submitted_at', pp.submitted_at,
          'left_at', pp.left_at, 'last_seen_at', pp.last_seen_at,
          'live_status', public.pvp_live_participant_status(pp.submitted_at, pp.left_at, pp.last_seen_at),
          'correct', case when pp.user_id = v_uid or v_room.status = 'completed' then pp.correct else null end,
          'total', case when pp.user_id = v_uid or v_room.status = 'completed' then pp.total else null end,
          'score', case when pp.user_id = v_uid or v_room.status = 'completed' then pp.score else null end,
          'best_streak', case when pp.user_id = v_uid or v_room.status = 'completed' then pp.best_streak else null end,
          'duration_ms', case when pp.user_id = v_uid or v_room.status = 'completed' then pp.duration_ms else null end,
          'credits_earned', case when v_room.rewards_settled_at is not null then pp.credits_earned else null end
        ) order by pp.joined_at
      )
      from public.pvp_participants pp
      left join public.profiles p on p.id = pp.user_id
      left join public.user_progression up on up.user_id = pp.user_id
      where pp.room_id = _room_id
    ), '[]'::jsonb)
  );
end;
$fn$;
    $live_pvp$;

    execute $live_mp$
create or replace function public.build_multiplayer_room_state(_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $fn$
declare
  v_uid uuid := auth.uid();
  v_room public.pvp_rooms%rowtype;
  v_results_public boolean;
  v_rewards_public boolean;
  v_finished integer := 0;
  v_active integer := 0;
  v_phase text;
begin
  if v_uid is null then raise exception 'Authentication required'; end if;
  if not public.is_pvp_room_participant(_room_id, v_uid) then
    raise exception 'Not a participant in this room';
  end if;
  select * into v_room from public.pvp_rooms where id = _room_id;
  if not found then raise exception 'Room not found'; end if;
  if v_room.room_mode <> 'multiplayer'::public.room_mode then raise exception 'Not a multiplayer room'; end if;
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
  from public.pvp_participants where room_id = _room_id;
  v_phase := public.pvp_live_match_phase(
    v_room.status, coalesce(v_room.active_player_count, v_active), v_finished
  );
  return jsonb_build_object(
    'server_time', now(),
    'room', jsonb_build_object(
      'id', v_room.id, 'room_code', v_room.room_code, 'host_user_id', v_room.host_user_id,
      'quiz_id', v_room.quiz_id, 'status', v_room.status, 'match_phase', v_phase,
      'room_mode', v_room.room_mode, 'min_players', v_room.min_players, 'max_players', v_room.max_players,
      'active_player_count', v_room.active_player_count, 'finished_count', v_finished,
      'created_at', v_room.created_at, 'started_at', v_room.started_at,
      'completed_at', v_room.completed_at, 'rankings_finalized_at', v_room.rankings_finalized_at,
      'rewards_settled_at', v_room.rewards_settled_at
    ),
    'participants', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', pp.id, 'user_id', pp.user_id, 'is_ready', pp.is_ready,
          'joined_at', pp.joined_at, 'ready_at', pp.ready_at,
          'is_host', pp.user_id = v_room.host_user_id,
          'username', coalesce(p.username, p.display_name, 'player'),
          'display_name', coalesce(p.display_name, p.username, 'Player'),
          'avatar_id', p.avatar_id, 'avatar_url', p.avatar_url,
          'level', coalesce(up.level, 1), 'submitted_at', pp.submitted_at,
          'left_at', pp.left_at, 'last_seen_at', pp.last_seen_at,
          'live_status', public.pvp_live_participant_status(pp.submitted_at, pp.left_at, pp.last_seen_at),
          'correct', case when pp.user_id = v_uid or v_results_public then pp.correct else null end,
          'total', case when pp.user_id = v_uid or v_results_public then pp.total else null end,
          'score', case when pp.user_id = v_uid or v_results_public then pp.score else null end,
          'best_streak', case when pp.user_id = v_uid or v_results_public then pp.best_streak else null end,
          'duration_ms', case when pp.user_id = v_uid or v_results_public then pp.duration_ms else null end,
          'finish_rank', case when v_results_public then pp.finish_rank else null end,
          'credits_earned', case when v_rewards_public then pp.credits_earned else null end
        )
        order by case when v_results_public then pp.finish_rank end asc nulls last, pp.joined_at
      )
      from public.pvp_participants pp
      left join public.profiles p on p.id = pp.user_id
      left join public.user_progression up on up.user_id = pp.user_id
      where pp.room_id = _room_id
    ), '[]'::jsonb)
  );
end;
$fn$;
    $live_mp$;
  else
    execute $legacy$
CREATE OR REPLACE FUNCTION public.build_pvp_room_state(_room_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_uid uuid := auth.uid(); v_room public.pvp_rooms%rowtype;
begin
  if v_uid is null then raise exception 'Authentication required'; end if;
  if not public.is_pvp_room_participant(_room_id, v_uid) then raise exception 'Not a participant in this room'; end if;
  select * into v_room from public.pvp_rooms where id = _room_id;
  if not found then raise exception 'Room not found'; end if;
  if v_room.room_mode <> 'pvp'::public.room_mode then raise exception 'Not a PvP room'; end if;
  return jsonb_build_object(
    'room', jsonb_build_object('id', v_room.id, 'room_code', v_room.room_code, 'host_user_id', v_room.host_user_id, 'quiz_id', v_room.quiz_id, 'status', v_room.status, 'max_players', v_room.max_players, 'created_at', v_room.created_at, 'started_at', v_room.started_at, 'completed_at', v_room.completed_at, 'winner_user_id', v_room.winner_user_id, 'is_draw', v_room.status = 'completed' and v_room.winner_user_id is null, 'rewards_settled_at', v_room.rewards_settled_at),
    'participants', coalesce((select jsonb_agg(jsonb_build_object('id', pp.id, 'user_id', pp.user_id, 'is_ready', pp.is_ready, 'joined_at', pp.joined_at, 'ready_at', pp.ready_at, 'is_host', pp.user_id = v_room.host_user_id, 'username', coalesce(p.username, p.display_name, 'player'), 'display_name', coalesce(p.display_name, p.username, 'Player'), 'avatar_id', p.avatar_id, 'avatar_url', p.avatar_url, 'level', coalesce(up.level, 1), 'submitted_at', pp.submitted_at, 'correct', case when pp.user_id = v_uid or v_room.status = 'completed' then pp.correct else null end, 'total', case when pp.user_id = v_uid or v_room.status = 'completed' then pp.total else null end, 'score', case when pp.user_id = v_uid or v_room.status = 'completed' then pp.score else null end, 'best_streak', case when pp.user_id = v_uid or v_room.status = 'completed' then pp.best_streak else null end, 'credits_earned', case when v_room.rewards_settled_at is not null then pp.credits_earned else null end) order by pp.joined_at) from public.pvp_participants pp left join public.profiles p on p.id = pp.user_id left join public.user_progression up on up.user_id = pp.user_id where pp.room_id = _room_id), '[]'::jsonb)
  );
end; $function$;
    $legacy$;

    execute $legacy_mp$
CREATE OR REPLACE FUNCTION public.build_multiplayer_room_state(_room_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_room public.pvp_rooms%rowtype;
  v_results_public boolean;
  v_rewards_public boolean;
begin
  if v_uid is null then raise exception 'Authentication required'; end if;
  if not public.is_pvp_room_participant(_room_id, v_uid) then raise exception 'Not a participant in this room'; end if;
  select * into v_room from public.pvp_rooms where id = _room_id;
  if not found then raise exception 'Room not found'; end if;
  if v_room.room_mode <> 'multiplayer'::public.room_mode then raise exception 'Not a multiplayer room'; end if;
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
  return jsonb_build_object(
    'room', jsonb_build_object(
      'id', v_room.id, 'room_code', v_room.room_code, 'host_user_id', v_room.host_user_id,
      'quiz_id', v_room.quiz_id, 'status', v_room.status, 'room_mode', v_room.room_mode,
      'min_players', v_room.min_players, 'max_players', v_room.max_players,
      'active_player_count', v_room.active_player_count, 'created_at', v_room.created_at,
      'started_at', v_room.started_at, 'completed_at', v_room.completed_at,
      'rankings_finalized_at', v_room.rankings_finalized_at, 'rewards_settled_at', v_room.rewards_settled_at
    ),
    'participants', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', pp.id, 'user_id', pp.user_id, 'is_ready', pp.is_ready, 'joined_at', pp.joined_at,
          'ready_at', pp.ready_at, 'is_host', pp.user_id = v_room.host_user_id,
          'username', coalesce(p.username, p.display_name, 'player'),
          'display_name', coalesce(p.display_name, p.username, 'Player'),
          'avatar_id', p.avatar_id, 'avatar_url', p.avatar_url, 'level', coalesce(up.level, 1), 'submitted_at', pp.submitted_at,
          'correct', case when pp.user_id = v_uid or v_results_public then pp.correct else null end,
          'total', case when pp.user_id = v_uid or v_results_public then pp.total else null end,
          'score', case when pp.user_id = v_uid or v_results_public then pp.score else null end,
          'best_streak', case when pp.user_id = v_uid or v_results_public then pp.best_streak else null end,
          'finish_rank', case when v_results_public then pp.finish_rank else null end,
          'credits_earned', case when v_rewards_public then pp.credits_earned else null end
        )
        order by case when v_results_public then pp.finish_rank end asc nulls last, pp.joined_at
      )
      from public.pvp_participants pp
      left join public.profiles p on p.id = pp.user_id
      left join public.user_progression up on up.user_id = pp.user_id
      where pp.room_id = _room_id
    ), '[]'::jsonb)
  );
end;
$function$;
    $legacy_mp$;
  end if;
end;
$migrate$;