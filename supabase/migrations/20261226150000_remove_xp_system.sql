-- Retire the XP reward currency. Credits, scoring, streaks and levels (unchanged) remain.

-- Drop legacy apply_user_progression_rewards overloads (signature included _xp_earned).
do $$
declare r record;
begin
  for r in
    select p.oid::regprocedure as sig
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'apply_user_progression_rewards'
  loop
    execute format('drop function if exists %s', r.sig);
  end loop;
end
$$;

create or replace function public.apply_user_progression_rewards(
  _user_id                  uuid,
  _correct                  smallint,
  _total                    smallint,
  _credits_earned           integer,
  _month_key                date,
  _ledger_idempotency_key   text        default null,
  _ledger_entry_type        text        default null,
  _ledger_reference_type    text        default null,
  _ledger_reference_id      uuid        default null,
  _earned_at                timestamptz default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_prog            public.user_progression%rowtype;
  v_new_credits     integer;
  v_new_total_q     integer;
  v_new_total_c     integer;
  v_new_total_a     integer;
  v_streak          jsonb;
  v_new_streak      smallint;
  v_new_longest     smallint;
  v_today           date := public.app_calendar_date();
  v_earned_at       timestamptz;
  v_idempotency_key text;
  v_entry_type      text;
begin
  select * into v_prog from public.user_progression where user_id = _user_id for update;
  if not found then
    raise exception 'user_progression row not found for uid %. Run backfill.', _user_id;
  end if;

  v_new_total_q := v_prog.total_quizzes + 1;
  v_new_total_c := v_prog.total_correct + _correct;
  v_new_total_a := v_prog.total_answered + _total;

  v_streak := public.streak_stats_for_user(_user_id, array[v_today]);
  v_new_streak := greatest(1, coalesce((v_streak->>'current')::integer, 1));
  v_new_longest := greatest(coalesce((v_streak->>'longest')::integer, 0), v_new_streak);

  if _credits_earned > 0 then
    v_earned_at := coalesce(_earned_at, now());
    v_idempotency_key := coalesce(
      _ledger_idempotency_key,
      'earn:tx:' || _user_id::text || ':' || txid_current()::text
    );
    v_entry_type := coalesce(_ledger_entry_type, 'earn_gameplay');

    perform public.append_credit_ledger_entry(
      _user_id, _credits_earned, v_entry_type, v_idempotency_key,
      _ledger_reference_type, _ledger_reference_id, _month_key,
      jsonb_build_object('source', 'apply_user_progression_rewards'),
      v_earned_at, null
    );
  end if;

  select credits into v_new_credits from public.user_progression where user_id = _user_id;

  update public.user_progression
  set
    credits           = v_new_credits,
    credits_month_key = _month_key,
    total_quizzes     = v_new_total_q,
    total_correct     = v_new_total_c,
    total_answered    = v_new_total_a,
    current_streak    = v_new_streak,
    longest_streak    = v_new_longest,
    last_played_date  = v_today
  where user_id = _user_id;

  return jsonb_build_object(
    'credits_earned', _credits_earned,
    'new_level',      v_prog.level::integer,
    'level_up',       false,
    'new_streak',     v_new_streak::integer,
    'new_credits',    v_new_credits,
    'total_quizzes',  v_new_total_q,
    'total_correct',  v_new_total_c,
    'total_answered', v_new_total_a
  );
end;
$$;

revoke all on function public.apply_user_progression_rewards(
  uuid, smallint, smallint, integer, date, text, text, text, uuid, timestamptz
) from public, anon, authenticated;

-- Solo submit: no XP accrual or persistence.
create or replace function public.submit_quiz_attempt(
  _attempt_id  uuid,
  _quiz_id     text,
  _mode        text,
  _duration_ms integer,
  _answers     jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid            uuid;
  v_prog           public.user_progression%rowtype;
  v_existing       record;
  v_quiz           public.quizzes%rowtype;
  v_graded         jsonb;
  v_correct        smallint;
  v_total          smallint;
  v_best_streak    smallint;
  v_score          integer;
  v_credits_earned integer := 0;
  v_month_key      date := date_trunc('month', current_date)::date;
  v_progress       jsonb;
begin
  v_uid := auth.uid();
  if v_uid is null then raise exception 'Authentication required'; end if;
  if _attempt_id is null then raise exception 'attempt_id is required and must not be null'; end if;
  if _quiz_id is null or trim(_quiz_id) = '' then raise exception 'quiz_id must be non-empty'; end if;
  if _mode not in ('solo', 'practice', 'pvp', 'multiplayer') then
    raise exception 'Invalid mode: %', _mode;
  end if;
  if _duration_ms is null or _duration_ms <= 0 then raise exception 'duration_ms must be > 0'; end if;

  select * into v_quiz from public.quizzes where id = _quiz_id;
  if not found then raise exception 'Quiz not found: %', _quiz_id; end if;
  if not v_quiz.is_published then raise exception 'Quiz is not published: %', _quiz_id; end if;

  v_graded := public.grade_quiz_submission(
    _quiz_id, _answers, _duration_ms, true, _attempt_id, v_uid
  );
  v_correct := (v_graded->>'correct')::smallint;
  v_total := (v_graded->>'total')::smallint;
  v_score := (v_graded->>'score')::integer;
  v_best_streak := (v_graded->>'best_streak')::smallint;

  select * into v_prog from public.user_progression where user_id = v_uid for update;
  if not found then raise exception 'user_progression row not found for uid %', v_uid; end if;

  select qa.credits_earned, qa.score, qa.correct, qa.total, qa.best_streak
  into v_existing
  from public.quiz_attempts qa
  where qa.attempt_id = _attempt_id and qa.user_id = v_uid;

  if found then
    return jsonb_build_object(
      'credits_earned', v_existing.credits_earned,
      'new_level', v_prog.level::integer,
      'level_up', false,
      'new_streak', v_prog.current_streak::integer,
      'new_credits', v_prog.credits,
      'total_quizzes', v_prog.total_quizzes,
      'total_correct', v_prog.total_correct,
      'total_answered', v_prog.total_answered,
      'correct', v_existing.correct,
      'total', v_existing.total,
      'score', v_existing.score,
      'best_streak', v_existing.best_streak,
      'duplicate', true
    );
  end if;

  v_progress := public.apply_user_progression_rewards(
    v_uid, v_correct, v_total, v_credits_earned, v_month_key
  );

  insert into public.quiz_attempts (
    attempt_id, user_id, quiz_id, mode, score,
    correct, total, best_streak, credits_earned, duration_ms
  ) values (
    _attempt_id, v_uid, _quiz_id, _mode, v_score,
    v_correct, v_total, v_best_streak, v_credits_earned, _duration_ms
  );

  return v_progress || jsonb_build_object(
    'correct', v_correct,
    'total', v_total,
    'score', v_score,
    'best_streak', v_best_streak,
    'duplicate', false
  );
end;
$$;

revoke all on function public.submit_quiz_attempt(uuid, text, text, integer, jsonb) from public, anon;
grant execute on function public.submit_quiz_attempt(uuid, text, text, integer, jsonb) to authenticated;

-- Match settlement without XP (first-finisher credits unchanged).
create or replace function public.settle_pvp_match_rewards(_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room           public.pvp_rooms%rowtype;
  v_participant    record;
  v_participants   integer;
  v_month_key      date;
  v_first_finisher uuid;
  v_opponent_id    uuid;
  v_credit         jsonb;
  v_credits        integer := 0;
  v_win_tier       smallint;
  v_ledger_key     text;
  v_player_credits integer;
begin
  select * into v_room from public.pvp_rooms where id = _room_id for update;
  if not found then raise exception 'Room not found'; end if;
  if v_room.rewards_settled_at is not null then
    return jsonb_build_object('already_settled', true, 'room_id', _room_id);
  end if;
  if v_room.status <> 'completed' then raise exception 'Room is not completed'; end if;
  if v_room.completed_at is null then raise exception 'Room completed_at is required'; end if;

  select count(*) into v_participants
  from public.pvp_participants where room_id = _room_id and submitted_at is not null;
  if v_participants <> v_room.max_players then
    raise exception 'Expected % submitted participants, got %', v_room.max_players, v_participants;
  end if;

  v_month_key := date_trunc('month', v_room.completed_at)::date;
  v_first_finisher := v_room.first_finisher_user_id;

  if v_first_finisher is not null then
    select pp.user_id into v_opponent_id
    from public.pvp_participants pp
    where pp.room_id = _room_id and pp.user_id <> v_first_finisher and pp.submitted_at is not null
    order by pp.submitted_at asc limit 1;

    v_credit := public.calculate_pvp_credit_award(
      v_first_finisher, v_opponent_id, v_month_key, _room_id
    );
    v_credits := coalesce((v_credit->>'amount')::integer, 0);
    v_win_tier := (v_credit->>'win_tier')::smallint;

    if v_credits > 0 then
      insert into public.credit_transactions (
        user_id, opponent_user_id, room_id, amount, win_tier, month_key
      ) values (
        v_first_finisher, v_opponent_id, _room_id, v_credits, v_win_tier, v_month_key
      ) on conflict (room_id, user_id) do nothing;

      v_ledger_key := 'earn:room:' || _room_id::text || ':' || v_first_finisher::text;
      perform public.append_credit_ledger_entry(
        v_first_finisher, v_credits, 'earn_pvp', v_ledger_key, 'pvp_room', _room_id, v_month_key,
        jsonb_build_object(
          'source', 'settle_pvp_match_rewards',
          'first_finisher', true,
          'room_code', v_room.room_code,
          'opponent_user_id', v_opponent_id,
          'win_tier', v_win_tier,
          'room_mode', v_room.room_mode::text,
          'is_draw', v_room.winner_user_id is null
        ),
        v_room.completed_at,
        public.get_user_plan_tier(v_first_finisher)
      );
    end if;
  end if;

  for v_participant in
    select * from public.pvp_participants where room_id = _room_id order by joined_at
  loop
    if v_participant.correct is null or v_participant.total is null then
      raise exception 'Participant % missing graded results', v_participant.user_id;
    end if;

    v_player_credits := case when v_participant.user_id = v_first_finisher then v_credits else 0 end;

    perform public.apply_user_progression_rewards(
      v_participant.user_id, v_participant.correct, v_participant.total,
      v_player_credits, v_month_key
    );

    update public.pvp_participants
    set credits_earned = v_player_credits
    where id = v_participant.id;

    if v_participant.attempt_id is not null then
      insert into public.quiz_attempts (
        attempt_id, user_id, quiz_id, mode, score,
        correct, total, best_streak, credits_earned, duration_ms
      ) values (
        v_participant.attempt_id, v_participant.user_id, v_room.quiz_id, 'pvp',
        v_participant.score, v_participant.correct, v_participant.total, v_participant.best_streak,
        v_player_credits, v_participant.duration_ms
      ) on conflict (attempt_id) do update set credits_earned = excluded.credits_earned;
    end if;
  end loop;

  update public.pvp_rooms set rewards_settled_at = now() where id = _room_id;
  return jsonb_build_object('already_settled', false, 'room_id', _room_id);
end;
$$;

create or replace function public.settle_multiplayer_match_rewards(_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room           public.pvp_rooms%rowtype;
  v_participant    record;
  v_submitted      integer;
  v_month_key      date;
  v_first_finisher uuid;
  v_first_credit   integer;
  v_player_credits integer;
  v_ledger_key     text;
begin
  select * into v_room from public.pvp_rooms where id = _room_id for update;
  if not found then raise exception 'Room not found'; end if;
  if v_room.room_mode <> 'multiplayer'::public.room_mode then
    raise exception 'Not a multiplayer room';
  end if;
  if v_room.rewards_settled_at is not null then
    return jsonb_build_object('already_settled', true, 'room_id', _room_id);
  end if;
  if v_room.status <> 'completed' then raise exception 'Room is not completed'; end if;
  if v_room.rankings_finalized_at is null then
    raise exception 'Rankings must be finalized before reward settlement';
  end if;

  select count(*) into v_submitted
  from public.pvp_participants where room_id = _room_id and submitted_at is not null;
  if v_submitted <> v_room.active_player_count then
    raise exception 'Expected % submitted participants, got %',
      v_room.active_player_count, v_submitted;
  end if;

  v_month_key := date_trunc('month', v_room.completed_at)::date;
  v_first_finisher := v_room.first_finisher_user_id;
  v_first_credit := public.multiplayer_completion_credit_amount();

  if v_first_finisher is not null and v_first_credit > 0 then
    insert into public.credit_transactions (
      user_id, opponent_user_id, room_id, amount, win_tier, month_key
    ) values (
      v_first_finisher, null, _room_id, v_first_credit, 1, v_month_key
    ) on conflict (room_id, user_id) do nothing;

    v_ledger_key := 'earn:room:' || _room_id::text || ':' || v_first_finisher::text;
    perform public.append_credit_ledger_entry(
      v_first_finisher, v_first_credit, 'earn_multiplayer', v_ledger_key, 'pvp_room', _room_id,
      v_month_key,
      jsonb_build_object(
        'source', 'settle_multiplayer_match_rewards',
        'first_finisher', true,
        'room_code', v_room.room_code,
        'room_mode', v_room.room_mode::text
      ),
      v_room.completed_at,
      public.get_user_plan_tier(v_first_finisher)
    );
  end if;

  for v_participant in
    select * from public.pvp_participants
    where room_id = _room_id
    order by finish_rank asc nulls last, joined_at asc
  loop
    v_player_credits := case
      when v_participant.user_id = v_first_finisher then v_first_credit
      else 0
    end;

    perform public.apply_user_progression_rewards(
      v_participant.user_id, v_participant.correct, v_participant.total,
      v_player_credits, v_month_key
    );

    update public.pvp_participants set credits_earned = v_player_credits where id = v_participant.id;

    if v_participant.attempt_id is not null then
      update public.quiz_attempts
      set credits_earned = v_player_credits
      where attempt_id = v_participant.attempt_id;
    end if;
  end loop;

  update public.pvp_rooms set rewards_settled_at = now() where id = _room_id;
  return jsonb_build_object('already_settled', false, 'room_id', _room_id);
end;
$$;

revoke all on function public.settle_pvp_match_rewards(uuid) from public, anon, authenticated;
revoke all on function public.settle_multiplayer_match_rewards(uuid) from public, anon, authenticated;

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
  if not public.is_pvp_room_participant(_room_id, v_uid) then
    raise exception 'Not a participant in this room';
  end if;
  select * into v_room from public.pvp_rooms where id = _room_id for update;
  if not found then raise exception 'Room not found'; end if;
  if v_room.room_mode <> 'multiplayer'::public.room_mode then raise exception 'Not a multiplayer room'; end if;
  if v_room.status <> 'playing' then raise exception 'Room is not in progress'; end if;
  select * into v_participant from public.pvp_participants
  where room_id = _room_id and user_id = v_uid for update;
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
    correct, total, best_streak, credits_earned, duration_ms
  ) values (
    _attempt_id, v_uid, v_room.quiz_id, 'multiplayer',
    v_score, v_correct, v_total, v_best_streak, 0, _duration_ms
  ) on conflict (attempt_id) do nothing;
  perform public.claim_match_first_finisher(_room_id, v_uid);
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

alter table public.quiz_attempts drop column if exists xp_earned;
alter table public.pvp_participants drop column if exists xp_earned;
alter table public.user_progression drop column if exists xp;
alter table public.quizzes drop column if exists reward_xp;

drop function if exists public.level_from_xp(integer);

notify pgrst, 'reload schema';