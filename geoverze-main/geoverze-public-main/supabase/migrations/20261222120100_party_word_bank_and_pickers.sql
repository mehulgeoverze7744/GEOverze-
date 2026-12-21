-- Party-game word banks, per-word GeoSus clues, and category-aware pickers.
-- Reuses draw_words / imp_word_pairs; does not change scoring or room lifecycle.

alter table public.draw_rooms
  add column if not exists last_word_category public.draw_word_category;

alter table public.imp_rooms
  add column if not exists used_pair_ids uuid[] not null default '{}';

alter table public.imp_rooms
  add column if not exists last_word_category public.imp_word_category;

alter table public.imp_word_pairs
  add column if not exists actual_clues text[] not null default '{}';

alter table public.imp_word_pairs
  add column if not exists imposter_clues text[] not null default '{}';

delete from public.imp_word_pairs a
using public.imp_word_pairs b
where a.id <> b.id
  and a.actual_word = b.actual_word
  and a.imposter_word = b.imposter_word
  and a.created_at > b.created_at
  and not exists (select 1 from public.imp_roles r where r.word_pair_id = a.id);

create unique index if not exists imp_word_pairs_actual_imposter_key
  on public.imp_word_pairs (actual_word, imposter_word);

create index if not exists imp_word_pairs_category_difficulty_idx
  on public.imp_word_pairs (category, difficulty);

-- ============================================================================
-- Pickers (internal â€” no client grants)
-- ============================================================================

create or replace function public.consume_draw_word(_room_id uuid, _word_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if _word_id is null then
    return;
  end if;

  update public.draw_rooms
  set used_word_ids = array_append(coalesce(used_word_ids, '{}'), _word_id),
      last_word_category = (select category from public.draw_words where id = _word_id)
  where id = _room_id;
end;
$$;

revoke all on function public.consume_draw_word(uuid, uuid) from public, anon, authenticated;

create or replace function public.pick_draw_word_options(
  _difficulty public.draw_difficulty,
  _categories public.draw_word_category[],
  _used_ids uuid[],
  _avoid_category public.draw_word_category,
  _limit integer default 3
)
returns uuid[]
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_ids uuid[] := '{}';
  v_fill uuid[] := '{}';
  v_seen public.draw_word_category[] := '{}';
  v_row record;
  v_mixed boolean;
  v_allow_used boolean;
  v_i integer;
begin
  if coalesce(_limit, 0) < 1 then
    return '{}';
  end if;

  v_mixed := (_categories is null or coalesce(array_length(_categories, 1), 0) = 0);

  foreach v_allow_used in array array[false, true] loop
    v_ids := '{}';
    v_fill := '{}';
    v_seen := '{}';

    for v_row in
      select w.id, w.category
      from public.draw_words w
      where w.difficulty = _difficulty
        and (v_mixed or w.category = any (_categories))
        and (v_allow_used or not (w.id = any (coalesce(_used_ids, '{}'))))
      order by
        case
          when _avoid_category is not null and w.category is not distinct from _avoid_category then 1
          else 0
        end,
        random()
    loop
      if coalesce(array_length(v_ids, 1), 0) >= _limit then
        exit;
      end if;
      if coalesce(array_length(v_seen, 1), 0) > 0 and v_row.category = any (v_seen) then
        v_fill := array_append(v_fill, v_row.id);
      else
        v_ids := array_append(v_ids, v_row.id);
        v_seen := array_append(v_seen, v_row.category);
      end if;
    end loop;

    if coalesce(array_length(v_ids, 1), 0) < _limit then
      for v_i in 1 .. coalesce(array_length(v_fill, 1), 0) loop
        exit when coalesce(array_length(v_ids, 1), 0) >= _limit;
        if not (v_fill[v_i] = any (v_ids)) then
          v_ids := array_append(v_ids, v_fill[v_i]);
        end if;
      end loop;
    end if;

    if coalesce(array_length(v_ids, 1), 0) >= _limit or v_allow_used then
      return coalesce(v_ids, '{}');
    end if;
  end loop;

  return coalesce(v_ids, '{}');
end;
$$;

revoke all on function public.pick_draw_word_options(public.draw_difficulty, public.draw_word_category[], uuid[], public.draw_word_category, integer) from public, anon, authenticated;

create or replace function public.pick_imp_word_pair(
  _difficulty public.imp_difficulty,
  _category public.imp_word_category,
  _used_ids uuid[],
  _avoid_category public.imp_word_category
)
returns uuid
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  select p.id into v_id
  from public.imp_word_pairs p
  where p.difficulty = _difficulty
    and (_category is null or p.category = _category)
    and not (p.id = any (coalesce(_used_ids, '{}')))
    and (_category is not null or _avoid_category is null or p.category is distinct from _avoid_category)
  order by random()
  limit 1;

  if v_id is not null then
    return v_id;
  end if;

  select p.id into v_id
  from public.imp_word_pairs p
  where p.difficulty = _difficulty
    and (_category is null or p.category = _category)
    and not (p.id = any (coalesce(_used_ids, '{}')))
  order by random()
  limit 1;

  if v_id is not null then
    return v_id;
  end if;

  select p.id into v_id
  from public.imp_word_pairs p
  where p.difficulty = _difficulty
    and (_category is null or p.category = _category)
  order by random()
  limit 1;

  if v_id is not null then
    return v_id;
  end if;

  select p.id into v_id from public.imp_word_pairs p order by random() limit 1;
  return v_id;
end;
$$;

revoke all on function public.pick_imp_word_pair(public.imp_difficulty, public.imp_word_category, uuid[], public.imp_word_category) from public, anon, authenticated;

-- ============================================================================
-- Draw & Guess: offer mixed-category options; record last category used
-- ============================================================================

create or replace function public.begin_draw_turn(_room_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.draw_rooms%rowtype;
  v_round smallint;
  v_index smallint;
  v_order_len smallint;
  v_drawer uuid;
  v_left boolean;
  v_safety int := 0;
  v_turn_number smallint;
  v_words uuid[];
begin
  select * into v_room from public.draw_rooms where id = _room_id for update;
  if not found then
    raise exception 'Room not found';
  end if;

  v_round := v_room.current_round;
  v_index := v_room.current_turn_index;
  v_order_len := array_length(v_room.turn_order, 1);

  if coalesce(v_order_len, 0) = 0 then
    raise exception 'Turn order has not been established';
  end if;

  loop
    v_safety := v_safety + 1;
    if v_safety > (v_order_len * v_room.rounds + 8) then
      update public.draw_rooms set status = 'completed', completed_at = now() where id = _room_id;
      return;
    end if;

    v_drawer := v_room.turn_order[v_index + 1];

    select left_game into v_left
    from public.draw_participants
    where room_id = _room_id and user_id = v_drawer;

    if coalesce(v_left, true) then
      select coalesce(max(turn_number), 0) + 1 into v_turn_number
      from public.draw_turns where room_id = _room_id;

      insert into public.draw_turns (room_id, round_number, turn_number, drawer_user_id, status, ended_at)
      values (_room_id, v_round, v_turn_number, v_drawer, 'ended', now());

      insert into public.draw_events (room_id, type, payload)
      values (_room_id, 'turn_result', jsonb_build_object(
        'word', null, 'drawer_user_id', v_drawer, 'drawer_points', 0,
        'correct_user_ids', '[]'::jsonb, 'skipped', true
      ));

      v_index := v_index + 1;
      if v_index >= v_order_len then
        insert into public.draw_events (room_id, type, payload)
        values (_room_id, 'round_result', jsonb_build_object('round_number', v_round));

        if v_round >= v_room.rounds then
          update public.draw_rooms
          set status = 'completed', completed_at = now(),
              current_round = v_round, current_turn_index = v_index
          where id = _room_id;

          insert into public.draw_events (room_id, type, payload)
          values (_room_id, 'game_result', jsonb_build_object(
            'leaderboard', (
              select coalesce(jsonb_agg(jsonb_build_object(
                'user_id', user_id, 'total_score', total_score,
                'correct_count', correct_count, 'turns_drawn', turns_drawn
              ) order by total_score desc), '[]'::jsonb)
              from public.draw_participants where room_id = _room_id
            )
          ));
          return;
        end if;

        v_round := v_round + 1;
        v_index := 0;
      end if;

      continue;
    end if;

    exit;
  end loop;

  select coalesce(max(turn_number), 0) + 1 into v_turn_number
  from public.draw_turns where room_id = _room_id;

  v_words := public.pick_draw_word_options(
    v_room.difficulty,
    v_room.categories,
    coalesce(v_room.used_word_ids, '{}'),
    v_room.last_word_category,
    3
  );

  if coalesce(array_length(v_words, 1), 0) = 0 then
    raise exception 'No words are available for the selected categories and difficulty';
  end if;

  insert into public.draw_turns (
    room_id, round_number, turn_number, drawer_user_id, status, word_option_ids, choose_deadline
  ) values (
    _room_id, v_round, v_turn_number, v_drawer, 'choosing', v_words, now() + interval '15 seconds'
  );

  update public.draw_rooms
  set status = 'playing', current_round = v_round, current_turn_index = v_index
  where id = _room_id;

  insert into public.draw_events (room_id, type, payload)
  values (_room_id, 'system', jsonb_build_object('kind', 'drawer_turn_start', 'drawer_user_id', v_drawer));
end;
$$;

create or replace function public.choose_draw_word(_turn_id uuid, _word_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_turn public.draw_turns%rowtype;
  v_room public.draw_rooms%rowtype;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_turn from public.draw_turns where id = _turn_id for update;
  if not found then
    raise exception 'Turn not found';
  end if;

  if v_turn.drawer_user_id <> v_uid then
    raise exception 'Only the active drawer may choose a word';
  end if;

  if v_turn.status <> 'choosing' then
    raise exception 'A word has already been chosen for this turn';
  end if;

  if not (_word_id = any (v_turn.word_option_ids)) then
    raise exception 'Word is not one of the offered options';
  end if;

  select * into v_room from public.draw_rooms where id = v_turn.room_id for update;

  update public.draw_turns
  set secret_word_id = _word_id,
      turn_started_at = now(),
      turn_ends_at = now() + make_interval(secs => v_room.turn_seconds),
      status = 'drawing'
  where id = _turn_id;

  perform public.consume_draw_word(v_room.id, _word_id);

  insert into public.draw_events (room_id, turn_id, type, payload)
  values (v_room.id, _turn_id, 'system', jsonb_build_object('kind', 'word_chosen'));

  return public.build_draw_room_state(v_room.id);
end;
$$;

revoke all on function public.choose_draw_word(uuid, uuid) from public;
grant execute on function public.choose_draw_word(uuid, uuid) to authenticated;

create or replace function public.advance_draw_turn(_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.draw_rooms%rowtype;
  v_turn public.draw_turns%rowtype;
  v_correct_ids uuid[];
  v_correct_count int;
  v_eligible_count int;
  v_drawer_points int;
  v_word_text text;
  v_elapsed_fraction numeric;
  v_target_reveal int;
  v_letters int;
  v_grace interval := interval '20 seconds';
  v_drawer_stale boolean;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if not public.is_draw_room_participant(_room_id, v_uid) then
    raise exception 'Not a participant in this room';
  end if;

  select * into v_room from public.draw_rooms where id = _room_id for update;
  if not found then
    raise exception 'Room not found';
  end if;

  if v_room.status <> 'playing' then
    return public.build_draw_room_state(_room_id);
  end if;

  select * into v_turn from public.draw_turns
  where room_id = _room_id
  order by turn_number desc
  limit 1
  for update;

  if not found then
    return public.build_draw_room_state(_room_id);
  end if;

  select (last_seen_at < now() - v_grace or left_game) into v_drawer_stale
  from public.draw_participants
  where room_id = _room_id and user_id = v_turn.drawer_user_id;

  if v_turn.status = 'choosing' then
    if v_turn.choose_deadline < now() then
      if coalesce(v_drawer_stale, true) then
        update public.draw_turns set status = 'ended', ended_at = now() where id = v_turn.id;

        insert into public.draw_events (room_id, turn_id, type, payload)
        values (_room_id, v_turn.id, 'turn_result', jsonb_build_object(
          'word', null, 'drawer_user_id', v_turn.drawer_user_id, 'drawer_points', 0,
          'correct_user_ids', '[]'::jsonb, 'skipped', true
        ));

        perform public.advance_draw_room_turn_index(_room_id);
      else
        update public.draw_turns
        set secret_word_id = v_turn.word_option_ids[1],
            turn_started_at = now(),
            turn_ends_at = now() + make_interval(secs => v_room.turn_seconds),
            status = 'drawing'
        where id = v_turn.id;

        perform public.consume_draw_word(_room_id, v_turn.word_option_ids[1]);

        insert into public.draw_events (room_id, turn_id, type, payload)
        values (_room_id, v_turn.id, 'system', jsonb_build_object('kind', 'word_auto_chosen'));
      end if;
    end if;

  elsif v_turn.status = 'drawing' then
    select coalesce(array_agg(user_id), '{}'), count(*) into v_correct_ids, v_correct_count
    from public.draw_turn_guesses where turn_id = v_turn.id and correct;

    select count(*) into v_eligible_count
    from public.draw_participants
    where room_id = _room_id and user_id <> v_turn.drawer_user_id and left_game = false;

    if coalesce(v_drawer_stale, false)
       or now() >= v_turn.turn_ends_at
       or (v_eligible_count > 0 and coalesce(v_correct_count, 0) >= v_eligible_count)
    then
      select word into v_word_text from public.draw_words where id = v_turn.secret_word_id;
      v_drawer_points := 20 * coalesce(v_correct_count, 0);

      update public.draw_turns set status = 'ended', ended_at = now() where id = v_turn.id;

      update public.draw_participants
      set total_score = total_score + v_drawer_points, turns_drawn = turns_drawn + 1
      where room_id = _room_id and user_id = v_turn.drawer_user_id;

      insert into public.draw_events (room_id, turn_id, type, payload)
      values (_room_id, v_turn.id, 'turn_result', jsonb_build_object(
        'word', v_word_text,
        'drawer_user_id', v_turn.drawer_user_id,
        'drawer_points', v_drawer_points,
        'correct_user_ids', to_jsonb(v_correct_ids),
        'skipped', false
      ));

      perform public.advance_draw_room_turn_index(_room_id);
    else
      v_elapsed_fraction := extract(epoch from (now() - v_turn.turn_started_at)) / v_room.turn_seconds;

      select length(regexp_replace(word, '[^A-Za-z0-9]', '', 'g')) into v_letters
      from public.draw_words where id = v_turn.secret_word_id;

      v_target_reveal := least(
        greatest(coalesce(v_letters, 1) - 2, 0),
        floor(greatest(v_elapsed_fraction, 0) * 4)::int
      );

      if v_target_reveal > v_turn.hint_revealed_count then
        update public.draw_turns set hint_revealed_count = v_target_reveal where id = v_turn.id;
      end if;
    end if;
  end if;

  return public.build_draw_room_state(_room_id);
end;
$$;

revoke all on function public.advance_draw_turn(uuid) from public;
grant execute on function public.advance_draw_turn(uuid) to authenticated;

-- ============================================================================
-- GeoSus: mixed-category pair pick + role-scoped clue hints
-- ============================================================================

create or replace function public.start_imp_game(_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid       uuid := auth.uid();
  v_room      public.imp_rooms%rowtype;
  v_count     int;
  v_unready   int;
  v_pair      public.imp_word_pairs%rowtype;
  v_pair_id   uuid;
  v_participants uuid[];
  v_imposter_idx int;
  v_imposter  uuid;
  v_uid_iter  uuid;
  v_order     uuid[];
  v_first_deadline timestamptz;
begin
  if v_uid is null then raise exception 'Authentication required'; end if;

  select * into v_room from public.imp_rooms where id = _room_id for update;
  if not found then raise exception 'Room not found'; end if;
  if v_room.host_user_id <> v_uid then raise exception 'Only the host can start'; end if;
  if v_room.status not in ('waiting','ready') then raise exception 'Game already started'; end if;

  select count(*) into v_count
  from public.imp_participants where room_id = _room_id and is_excluded = false;

  if v_count < 3 then raise exception 'Need at least 3 players to start'; end if;

  select count(*) into v_unready
  from public.imp_participants
  where room_id = _room_id and is_excluded = false and is_ready = false;

  if v_unready > 0 then
    raise exception 'All players must be ready to start';
  end if;

  v_pair_id := public.pick_imp_word_pair(
    v_room.difficulty,
    v_room.category,
    coalesce(v_room.used_pair_ids, '{}'),
    v_room.last_word_category
  );

  if v_pair_id is null then
    raise exception 'No secret words are available';
  end if;

  select * into v_pair from public.imp_word_pairs where id = v_pair_id;

  select array_agg(user_id order by random())
  into v_participants
  from public.imp_participants
  where room_id = _room_id and is_excluded = false;

  v_imposter_idx := floor(random() * array_length(v_participants, 1)) + 1;
  v_imposter := v_participants[v_imposter_idx];

  foreach v_uid_iter in array v_participants loop
    insert into public.imp_roles (room_id, user_id, role, word_pair_id, received_word)
    values (
      _room_id,
      v_uid_iter,
      case when v_uid_iter = v_imposter then 'imposter'::public.imp_player_role
           else 'regular'::public.imp_player_role end,
      v_pair.id,
      case when v_uid_iter = v_imposter then v_pair.imposter_word
           else v_pair.actual_word end
    )
    on conflict (room_id, user_id) do nothing;
  end loop;

  v_order := public.generate_imp_clue_order(_room_id, 1::smallint);
  v_first_deadline := now() + make_interval(secs => v_room.clue_turn_seconds);

  update public.imp_rooms
  set status = 'playing',
      phase  = 'clue',
      current_round = 1,
      current_clue_index = 0,
      phase_deadline = v_first_deadline,
      started_at = now(),
      used_pair_ids = array_append(coalesce(used_pair_ids, '{}'), v_pair.id),
      last_word_category = v_pair.category
  where id = _room_id;

  return public.build_imp_room_state(_room_id);
end;
$$;

revoke all on function public.start_imp_game(uuid) from public, anon;
grant execute on function public.start_imp_game(uuid) to authenticated;

create or replace function public.build_imp_room_state(_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid           uuid := auth.uid();
  v_room          public.imp_rooms%rowtype;
  v_participants  jsonb;
  v_clues         jsonb;
  v_chat          jsonb;
  v_private_info  jsonb := null;
  v_vote_status   jsonb := null;
  v_reveal        jsonb := null;
  v_my_role       public.imp_player_role;
  v_my_word       text;
  v_word_pair_id  uuid;
  v_clue_hints    text[];
  v_voted_count   int;
  v_eligible_count int;
begin
  if v_uid is null then raise exception 'Authentication required'; end if;

  select * into v_room from public.imp_rooms where id = _room_id;
  if not found then raise exception 'Room not found'; end if;

  if not public.is_imp_participant(_room_id, v_uid) then
    raise exception 'Not a participant in this room';
  end if;

  select jsonb_agg(
    jsonb_build_object(
      'user_id',     p.user_id,
      'is_host',     p.is_host,
      'is_ready',    p.is_ready,
      'is_excluded', p.is_excluded,
      'last_seen_at',p.last_seen_at,
      'joined_at',   p.joined_at,
      'display_name',pr.display_name,
      'avatar_id',   pr.avatar_url
    ) order by p.joined_at
  )
  into v_participants
  from public.imp_participants p
  join public.profiles pr on pr.id = p.user_id
  where p.room_id = _room_id;

  select jsonb_agg(
    jsonb_build_object(
      'id',           c.id,
      'user_id',      c.user_id,
      'round_number', c.round_number,
      'clue_text',    c.clue_text,
      'skipped',      c.skipped,
      'submitted_at', c.submitted_at
    ) order by c.round_number, c.submitted_at
  )
  into v_clues
  from public.imp_clues c
  where c.room_id = _room_id;

  v_chat := public.imp_chat_rows_for_room(_room_id);

  if v_room.status in ('playing', 'completed') then
    select r.role, r.received_word, r.word_pair_id
    into v_my_role, v_my_word, v_word_pair_id
    from public.imp_roles r
    where r.room_id = _room_id and r.user_id = v_uid;

    if found then
      if v_my_role = 'imposter' then
        select imposter_clues into v_clue_hints from public.imp_word_pairs where id = v_word_pair_id;
      else
        select actual_clues into v_clue_hints from public.imp_word_pairs where id = v_word_pair_id;
      end if;

      v_private_info := jsonb_build_object(
        'role', v_my_role,
        'received_word', v_my_word,
        'clue_hints', coalesce(to_jsonb(v_clue_hints), '[]'::jsonb)
      );
    end if;
  end if;

  if v_room.phase in ('voting', 'finalizing', 'reveal') or v_room.status = 'completed' then
    select count(*) into v_voted_count from public.imp_votes where room_id = _room_id;
    select count(*) into v_eligible_count
    from public.imp_participants
    where room_id = _room_id and is_excluded = false;

    if v_room.phase = 'reveal' or v_room.status = 'completed' then
      v_vote_status := (
        select jsonb_build_object(
          'voted_count',    v_voted_count,
          'eligible_count', v_eligible_count,
          'distribution', coalesce((
            select jsonb_object_agg(target_user_id::text, vote_count)
            from (
              select target_user_id, count(*) as vote_count
              from public.imp_votes where room_id = _room_id
              group by target_user_id
            ) vd
          ), '{}'::jsonb),
          'you_voted_for', (
            select target_user_id from public.imp_votes
            where room_id = _room_id and voter_user_id = v_uid
          )
        )
      );
    else
      v_vote_status := jsonb_build_object(
        'voted_count',    v_voted_count,
        'eligible_count', v_eligible_count,
        'you_have_voted', exists(
          select 1 from public.imp_votes
          where room_id = _room_id and voter_user_id = v_uid
        )
      );
    end if;
  end if;

  if v_room.phase = 'reveal' or v_room.status = 'completed' then
    v_reveal := jsonb_build_object(
      'imposter_user_id',    v_room.revealed_imposter_id,
      'actual_word',         v_room.revealed_actual_word,
      'imposter_word',       v_room.revealed_imposter_word,
      'imposter_caught',     v_room.imposter_caught,
      'scores', coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'user_id',         s.user_id,
            'role',            s.role,
            'clues_submitted', s.clues_submitted,
            'vote_target_id',  s.vote_target_id,
            'vote_correct',    s.vote_correct,
            'points_for_vote', s.points_for_vote,
            'imposter_escaped',s.imposter_escaped,
            'escape_bonus',    s.escape_bonus,
            'total_points',    s.total_points
          ) order by s.total_points desc
        )
        from public.imp_scores s where s.room_id = _room_id
      ), '[]'::jsonb)
    );
  end if;

  return jsonb_build_object(
    'server_time',       now(),
    'room', jsonb_build_object(
      'id',                 v_room.id,
      'room_code',          v_room.room_code,
      'host_user_id',       v_room.host_user_id,
      'status',             v_room.status,
      'phase',              v_room.phase,
      'current_round',      v_room.current_round,
      'current_clue_index', v_room.current_clue_index,
      'phase_deadline',     v_room.phase_deadline,
      'imposter_caught',    v_room.imposter_caught,
      'max_players',        v_room.max_players,
      'category',           v_room.category,
      'difficulty',         v_room.difficulty,
      'clue_turn_seconds',  v_room.clue_turn_seconds,
      'clue_order_1',       v_room.clue_order_1,
      'clue_order_2',       v_room.clue_order_2,
      'clue_order_3',       v_room.clue_order_3,
      'created_at',         v_room.created_at,
      'started_at',         v_room.started_at,
      'completed_at',       v_room.completed_at
    ),
    'participants',   coalesce(v_participants, '[]'::jsonb),
    'clues',          coalesce(v_clues, '[]'::jsonb),
    'chat',           coalesce(v_chat, '[]'::jsonb),
    'private_info',   v_private_info,
    'vote_status',    v_vote_status,
    'reveal',         v_reveal
  );
end;
$$;

revoke all on function public.build_imp_room_state(uuid) from public, anon;
grant execute on function public.build_imp_room_state(uuid) to authenticated;

-- ============================================================================
-- Content seed (generated from src/features/play/data/partyWordBank.ts)
-- ============================================================================

insert into public.draw_words (category, difficulty, word, aliases) values
  ('everyday_objects', 'easy', 'Smartphone', ARRAY['phone', 'mobile', 'cell phone']::text[]),
  ('everyday_objects', 'easy', 'Toothbrush', '{}'::text[]),
  ('everyday_objects', 'easy', 'Sunglasses', ARRAY['shades', 'sun glasses']::text[]),
  ('everyday_objects', 'easy', 'Backpack', ARRAY['rucksack']::text[]),
  ('everyday_objects', 'easy', 'Umbrella', '{}'::text[]),
  ('everyday_objects', 'easy', 'Wallet', '{}'::text[]),
  ('everyday_objects', 'medium', 'Refrigerator', ARRAY['fridge']::text[]),
  ('everyday_objects', 'medium', 'Headphones', '{}'::text[]),
  ('everyday_objects', 'medium', 'Camera', '{}'::text[]),
  ('everyday_objects', 'medium', 'Mirror', '{}'::text[]),
  ('everyday_objects', 'medium', 'Alarm Clock', ARRAY['clock']::text[]),
  ('everyday_objects', 'medium', 'Suitcase', ARRAY['luggage']::text[]),
  ('everyday_objects', 'hard', 'Hourglass', '{}'::text[]),
  ('everyday_objects', 'hard', 'Corkscrew', '{}'::text[]),
  ('everyday_objects', 'hard', 'Thermos', '{}'::text[]),
  ('everyday_objects', 'hard', 'Paperclip', '{}'::text[]),
  ('everyday_objects', 'hard', 'Harmonica', '{}'::text[]),
  ('everyday_objects', 'hard', 'Kaleidoscope', '{}'::text[]),
  ('food_drinks', 'easy', 'Pizza', '{}'::text[]),
  ('food_drinks', 'easy', 'Sushi', '{}'::text[]),
  ('food_drinks', 'easy', 'Burger', ARRAY['hamburger', 'cheeseburger']::text[]),
  ('food_drinks', 'easy', 'Ice Cream', ARRAY['icecream']::text[]),
  ('food_drinks', 'easy', 'Pancakes', ARRAY['pancake']::text[]),
  ('food_drinks', 'easy', 'Coffee', '{}'::text[]),
  ('food_drinks', 'medium', 'Popcorn', '{}'::text[]),
  ('food_drinks', 'medium', 'Watermelon', '{}'::text[]),
  ('food_drinks', 'medium', 'Noodles', '{}'::text[]),
  ('food_drinks', 'medium', 'Chocolate', '{}'::text[]),
  ('food_drinks', 'medium', 'Tacos', ARRAY['taco']::text[]),
  ('food_drinks', 'medium', 'Milkshake', '{}'::text[]),
  ('food_drinks', 'hard', 'Souffle', ARRAY['soufflé']::text[]),
  ('food_drinks', 'hard', 'Ceviche', '{}'::text[]),
  ('food_drinks', 'hard', 'Matcha', '{}'::text[]),
  ('food_drinks', 'hard', 'Fondue', '{}'::text[]),
  ('food_drinks', 'hard', 'Baklava', '{}'::text[]),
  ('food_drinks', 'hard', 'Espresso Martini', '{}'::text[]),
  ('animals_nature', 'easy', 'Penguin', '{}'::text[]),
  ('animals_nature', 'easy', 'Flamingo', '{}'::text[]),
  ('animals_nature', 'easy', 'Dolphin', '{}'::text[]),
  ('animals_nature', 'easy', 'Elephant', '{}'::text[]),
  ('animals_nature', 'easy', 'Butterfly', '{}'::text[]),
  ('animals_nature', 'easy', 'Cactus', '{}'::text[]),
  ('animals_nature', 'medium', 'Octopus', '{}'::text[]),
  ('animals_nature', 'medium', 'Chameleon', '{}'::text[]),
  ('animals_nature', 'medium', 'Crocodile', ARRAY['alligator']::text[]),
  ('animals_nature', 'medium', 'Sunflower', '{}'::text[]),
  ('animals_nature', 'medium', 'Owl', '{}'::text[]),
  ('animals_nature', 'medium', 'Jellyfish', '{}'::text[]),
  ('animals_nature', 'hard', 'Axolotl', '{}'::text[]),
  ('animals_nature', 'hard', 'Narwhal', '{}'::text[]),
  ('animals_nature', 'hard', 'Pangolin', '{}'::text[]),
  ('animals_nature', 'hard', 'Venus Flytrap', '{}'::text[]),
  ('animals_nature', 'hard', 'Bonsai', '{}'::text[]),
  ('animals_nature', 'hard', 'Platypus', '{}'::text[]),
  ('entertainment_pop', 'easy', 'Superhero', '{}'::text[]),
  ('entertainment_pop', 'easy', 'DJ', ARRAY['disc jockey', 'deejay']::text[]),
  ('entertainment_pop', 'easy', 'Karaoke', '{}'::text[]),
  ('entertainment_pop', 'easy', 'Video Game', ARRAY['videogame', 'game']::text[]),
  ('entertainment_pop', 'easy', 'Movie Theatre', ARRAY['movie theater', 'cinema']::text[]),
  ('entertainment_pop', 'easy', 'Comic Book', ARRAY['comic']::text[]),
  ('entertainment_pop', 'medium', 'Detective', '{}'::text[]),
  ('entertainment_pop', 'medium', 'Rockstar', ARRAY['rock star']::text[]),
  ('entertainment_pop', 'medium', 'Reality Show', ARRAY['reality tv']::text[]),
  ('entertainment_pop', 'medium', 'Movie Director', ARRAY['director']::text[]),
  ('entertainment_pop', 'medium', 'Red Carpet', '{}'::text[]),
  ('entertainment_pop', 'medium', 'Talent Show', '{}'::text[]),
  ('entertainment_pop', 'hard', 'Method Acting', '{}'::text[]),
  ('entertainment_pop', 'hard', 'Plot Armor', '{}'::text[]),
  ('entertainment_pop', 'hard', 'Cliffhanger', '{}'::text[]),
  ('entertainment_pop', 'hard', 'Cameo', '{}'::text[]),
  ('entertainment_pop', 'hard', 'Directors Cut', ARRAY['director''s cut']::text[]),
  ('entertainment_pop', 'hard', 'Bloopers', '{}'::text[]),
  ('lifestyle_activities', 'easy', 'Shopping', '{}'::text[]),
  ('lifestyle_activities', 'easy', 'Cooking', '{}'::text[]),
  ('lifestyle_activities', 'easy', 'Gym', '{}'::text[]),
  ('lifestyle_activities', 'easy', 'Dancing', '{}'::text[]),
  ('lifestyle_activities', 'easy', 'Camping', '{}'::text[]),
  ('lifestyle_activities', 'easy', 'Birthday Party', '{}'::text[]),
  ('lifestyle_activities', 'medium', 'Photography', '{}'::text[]),
  ('lifestyle_activities', 'medium', 'Road Trip', '{}'::text[]),
  ('lifestyle_activities', 'medium', 'Treasure Hunt', '{}'::text[]),
  ('lifestyle_activities', 'medium', 'Sleepwalking', '{}'::text[]),
  ('lifestyle_activities', 'medium', 'Picnic', '{}'::text[]),
  ('lifestyle_activities', 'medium', 'Yoga', '{}'::text[]),
  ('lifestyle_activities', 'hard', 'Speed Dating', '{}'::text[]),
  ('lifestyle_activities', 'hard', 'Escape Room', '{}'::text[]),
  ('lifestyle_activities', 'hard', 'Bungee Jumping', '{}'::text[]),
  ('lifestyle_activities', 'hard', 'Stargazing', '{}'::text[]),
  ('lifestyle_activities', 'hard', 'Pottery', '{}'::text[]),
  ('lifestyle_activities', 'hard', 'Orienteering', '{}'::text[]),
  ('professions_people', 'easy', 'Chef', '{}'::text[]),
  ('professions_people', 'easy', 'Pilot', '{}'::text[]),
  ('professions_people', 'easy', 'Firefighter', ARRAY['fireman', 'fire fighter']::text[]),
  ('professions_people', 'easy', 'Astronaut', '{}'::text[]),
  ('professions_people', 'easy', 'Footballer', ARRAY['soccer player', 'football player']::text[]),
  ('professions_people', 'easy', 'Teacher', '{}'::text[]),
  ('professions_people', 'medium', 'Photographer', '{}'::text[]),
  ('professions_people', 'medium', 'Magician', '{}'::text[]),
  ('professions_people', 'medium', 'Barber', '{}'::text[]),
  ('professions_people', 'medium', 'Scientist', '{}'::text[]),
  ('professions_people', 'medium', 'Fashion Designer', '{}'::text[]),
  ('professions_people', 'medium', 'Journalist', '{}'::text[]),
  ('professions_people', 'hard', 'Archaeologist', '{}'::text[]),
  ('professions_people', 'hard', 'Cartographer', '{}'::text[]),
  ('professions_people', 'hard', 'Sommelier', '{}'::text[]),
  ('professions_people', 'hard', 'Puppeteer', '{}'::text[]),
  ('professions_people', 'hard', 'Locksmith', '{}'::text[]),
  ('professions_people', 'hard', 'Ventriloquist', '{}'::text[]),
  ('technology_gaming', 'easy', 'Robot', '{}'::text[]),
  ('technology_gaming', 'easy', 'Keyboard', '{}'::text[]),
  ('technology_gaming', 'easy', 'Drone', '{}'::text[]),
  ('technology_gaming', 'easy', 'Password', '{}'::text[]),
  ('technology_gaming', 'easy', 'Streaming', '{}'::text[]),
  ('technology_gaming', 'easy', 'Gamepad', ARRAY['controller', 'gaming controller']::text[]),
  ('technology_gaming', 'medium', 'Virtual Reality', ARRAY['vr']::text[]),
  ('technology_gaming', 'medium', 'Arcade Machine', ARRAY['arcade']::text[]),
  ('technology_gaming', 'medium', 'Hologram', '{}'::text[]),
  ('technology_gaming', 'medium', 'Artificial Intelligence', ARRAY['ai']::text[]),
  ('technology_gaming', 'medium', 'Smartphone App', ARRAY['app']::text[]),
  ('technology_gaming', 'medium', 'Wifi Router', ARRAY['router', 'wifi']::text[]),
  ('technology_gaming', 'hard', 'Captcha', '{}'::text[]),
  ('technology_gaming', 'hard', 'Firewall', '{}'::text[]),
  ('technology_gaming', 'hard', 'Algorithm', '{}'::text[]),
  ('technology_gaming', 'hard', 'Quantum Computer', '{}'::text[]),
  ('technology_gaming', 'hard', 'Blockchain', '{}'::text[]),
  ('technology_gaming', 'hard', 'Lag Spike', '{}'::text[]),
  ('funny_concepts', 'easy', 'Midnight Snack', '{}'::text[]),
  ('funny_concepts', 'easy', 'Bad Haircut', '{}'::text[]),
  ('funny_concepts', 'easy', 'Broken Alarm', '{}'::text[]),
  ('funny_concepts', 'easy', 'High Five', '{}'::text[]),
  ('funny_concepts', 'easy', 'Selfie', '{}'::text[]),
  ('funny_concepts', 'easy', 'Brain Freeze', '{}'::text[]),
  ('funny_concepts', 'medium', 'Monday Morning', '{}'::text[]),
  ('funny_concepts', 'medium', 'Awkward Silence', '{}'::text[]),
  ('funny_concepts', 'medium', 'Secret Admirer', '{}'::text[]),
  ('funny_concepts', 'medium', 'Unexpected Guest', '{}'::text[]),
  ('funny_concepts', 'medium', 'Plot Twist', '{}'::text[]),
  ('funny_concepts', 'medium', 'Stage Fright', '{}'::text[]),
  ('funny_concepts', 'hard', 'Procrastination', '{}'::text[]),
  ('funny_concepts', 'hard', 'Invisible Friend', '{}'::text[]),
  ('funny_concepts', 'hard', 'Deja Vu', ARRAY['déjà vu']::text[]),
  ('funny_concepts', 'hard', 'Existential Crisis', '{}'::text[]),
  ('funny_concepts', 'hard', 'Butterflies In Stomach', '{}'::text[]),
  ('funny_concepts', 'hard', 'Inner Monologue', '{}'::text[]),
  ('geography_countries', 'easy', 'Italy', '{}'::text[]),
  ('geography_countries', 'easy', 'Japan', '{}'::text[]),
  ('geography_countries', 'medium', 'Iceland', '{}'::text[]),
  ('geography_countries', 'hard', 'Bhutan', '{}'::text[]),
  ('capitals_flags', 'easy', 'New York', '{}'::text[]),
  ('capitals_flags', 'medium', 'Singapore', '{}'::text[]),
  ('capitals_flags', 'hard', 'Tbilisi', '{}'::text[]),
  ('landmarks_monuments', 'easy', 'Mount Rushmore', '{}'::text[]),
  ('landmarks_monuments', 'medium', 'Golden Gate Bridge', '{}'::text[]),
  ('landmarks_monuments', 'hard', 'Sagrada Familia', '{}'::text[]),
  ('maps_physical', 'easy', 'Rainbow', '{}'::text[]),
  ('maps_physical', 'medium', 'Mount Everest', ARRAY['everest']::text[]),
  ('maps_physical', 'hard', 'Delta', '{}'::text[]),
  ('space_astronomy', 'easy', 'Rocket', '{}'::text[]),
  ('space_astronomy', 'medium', 'Spaceship', ARRAY['space ship']::text[]),
  ('space_astronomy', 'hard', 'Spacewalk', '{}'::text[]),
  ('planets_universe', 'easy', 'Alien', '{}'::text[]),
  ('planets_universe', 'medium', 'Telescope', '{}'::text[]),
  ('planets_universe', 'hard', 'Big Bang', '{}'::text[])
on conflict (word) do nothing;


insert into public.imp_word_pairs (category, difficulty, actual_word, imposter_word, actual_clues, imposter_clues) values
  ('everyday_objects', 'easy', 'SUNGLASSES', 'HAT', ARRAY['Summer', 'Shade', 'Fashion', 'Outdoors']::text[], ARRAY['Brim', 'Head', 'Style', 'Sun']::text[]),
  ('everyday_objects', 'easy', 'MIRROR', 'WINDOW', ARRAY['Reflection', 'Bathroom', 'Glass', 'Selfie']::text[], ARRAY['View', 'Frame', 'Light', 'Curtain']::text[]),
  ('everyday_objects', 'easy', 'BACKPACK', 'SUITCASE', ARRAY['School', 'Straps', 'Hiking', 'Books']::text[], ARRAY['Travel', 'Wheels', 'Airport', 'Packing']::text[]),
  ('everyday_objects', 'medium', 'UMBRELLA', 'RAINCOAT', ARRAY['Rain', 'Canopy', 'Handle', 'Puddle']::text[], ARRAY['Waterproof', 'Hood', 'Storm', 'Jacket']::text[]),
  ('everyday_objects', 'medium', 'CAMERA', 'BINOCULARS', ARRAY['Lens', 'Photo', 'Flash', 'Snapshot']::text[], ARRAY['Zoom', 'Birdwatching', 'Distance', 'Pair']::text[]),
  ('everyday_objects', 'medium', 'WALLET', 'PURSE', ARRAY['Cards', 'Cash', 'Pocket', 'Bills']::text[], ARRAY['Shoulder', 'Clutch', 'Handbag', 'Zip']::text[]),
  ('everyday_objects', 'hard', 'HOURGLASS', 'STOPWATCH', ARRAY['Sand', 'Time', 'Turn', 'Grains']::text[], ARRAY['Lap', 'Button', 'Seconds', 'Race']::text[]),
  ('everyday_objects', 'hard', 'KALEIDOSCOPE', 'TELESCOPE', ARRAY['Patterns', 'Colors', 'Twist', 'Shards']::text[], ARRAY['Stars', 'Lens', 'Night', 'Far']::text[]),
  ('everyday_objects', 'hard', 'CORKSCREW', 'BOTTLE OPENER', ARRAY['Wine', 'Spiral', 'Cork', 'Twist']::text[], ARRAY['Cap', 'Beer', 'Lever', 'Fizz']::text[]),
  ('food_drinks', 'easy', 'PIZZA', 'BURGER', ARRAY['Cheesy', 'Slice', 'Oven', 'Delivery']::text[], ARRAY['Patty', 'Bun', 'Grill', 'Fries']::text[]),
  ('food_drinks', 'easy', 'SUSHI', 'TACO', ARRAY['Rice', 'Raw', 'Roll', 'Soy']::text[], ARRAY['Shell', 'Salsa', 'Spicy', 'Street']::text[]),
  ('food_drinks', 'easy', 'ICE CREAM', 'MILKSHAKE', ARRAY['Cone', 'Scoop', 'Cold', 'Sprinkles']::text[], ARRAY['Straw', 'Blended', 'Creamy', 'Diner']::text[]),
  ('food_drinks', 'medium', 'POPCORN', 'PRETZEL', ARRAY['Movie', 'Kernel', 'Butter', 'Bucket']::text[], ARRAY['Salty', 'Twist', 'Snack', 'Mall']::text[]),
  ('food_drinks', 'medium', 'PANCAKES', 'WAFFLES', ARRAY['Syrup', 'Breakfast', 'Stack', 'Fluffy']::text[], ARRAY['Grid', 'Crispy', 'Iron', 'Squares']::text[]),
  ('food_drinks', 'medium', 'NOODLES', 'DUMPLINGS', ARRAY['Slurp', 'Broth', 'Chopsticks', 'Bowl']::text[], ARRAY['Folded', 'Steam', 'Filling', 'Dough']::text[]),
  ('food_drinks', 'hard', 'SOUFFLE', 'FONDUE', ARRAY['Rise', 'Egg', 'Oven', 'Fragile']::text[], ARRAY['Melt', 'Dip', 'Cheese', 'Pot']::text[]),
  ('food_drinks', 'hard', 'CEVICHE', 'TARTARE', ARRAY['Citrus', 'Raw', 'Seafood', 'Marinate']::text[], ARRAY['Chopped', 'Raw', 'Seasoned', 'Beef']::text[]),
  ('food_drinks', 'hard', 'MATCHA', 'ESPRESSO', ARRAY['Green', 'Whisk', 'Ceremonial', 'Powder']::text[], ARRAY['Shot', 'Crema', 'Bitter', 'Machine']::text[]),
  ('animals_nature', 'easy', 'PENGUIN', 'SEAL', ARRAY['Antarctica', 'Waddle', 'Feathers', 'Ice']::text[], ARRAY['Flippers', 'Bark', 'Beach', 'Blubber']::text[]),
  ('animals_nature', 'easy', 'FLAMINGO', 'PEACOCK', ARRAY['Pink', 'One-leg', 'Wetland', 'Beak']::text[], ARRAY['Fan', 'Feathers', 'Display', 'Pride']::text[]),
  ('animals_nature', 'easy', 'DOLPHIN', 'SHARK', ARRAY['Click', 'Jump', 'Ocean', 'Smart']::text[], ARRAY['Fin', 'Teeth', 'Hunt', 'Fear']::text[]),
  ('animals_nature', 'medium', 'OCTOPUS', 'SQUID', ARRAY['Tentacles', 'Ink', 'Smart', 'Suction']::text[], ARRAY['Calamari', 'Jet', 'Pen', 'School']::text[]),
  ('animals_nature', 'medium', 'CHAMELEON', 'GECKO', ARRAY['Color', 'Camouflage', 'Tongue', 'Eyes']::text[], ARRAY['Sticky', 'Walls', 'Chirp', 'Tail']::text[]),
  ('animals_nature', 'medium', 'SUNFLOWER', 'CACTUS', ARRAY['Yellow', 'Seeds', 'Tall', 'Follow']::text[], ARRAY['Spines', 'Desert', 'Water', 'Bloom']::text[]),
  ('animals_nature', 'hard', 'AXOLOTL', 'SALAMANDER', ARRAY['Gills', 'Smile', 'Regen', 'Pink']::text[], ARRAY['Tail', 'Damp', 'Lizard-like', 'Forest']::text[]),
  ('animals_nature', 'hard', 'NARWHAL', 'WALRUS', ARRAY['Tusk', 'Arctic', 'Unicorn', 'Ivory']::text[], ARRAY['Tusks', 'Whiskers', 'Ice', 'Heavy']::text[]),
  ('animals_nature', 'hard', 'PANGOLIN', 'ARMADILLO', ARRAY['Scales', 'Curl', 'Nocturnal', 'Ants']::text[], ARRAY['Armor', 'Roll', 'Shell', 'Dig']::text[]),
  ('entertainment_pop', 'easy', 'SUPERHERO', 'VILLAIN', ARRAY['Cape', 'Rescue', 'Powers', 'Mask']::text[], ARRAY['Lair', 'Plot', 'Nemesis', 'Evil']::text[]),
  ('entertainment_pop', 'easy', 'KARAOKE', 'CONCERT', ARRAY['Microphone', 'Lyrics', 'Off-key', 'Booth']::text[], ARRAY['Stage', 'Crowd', 'Tour', 'Amps']::text[]),
  ('entertainment_pop', 'easy', 'VIDEO GAME', 'BOARD GAME', ARRAY['Controller', 'Level', 'Pixels', 'Save']::text[], ARRAY['Dice', 'Table', 'Pieces', 'Turn']::text[]),
  ('entertainment_pop', 'medium', 'DETECTIVE', 'SPY', ARRAY['Mystery', 'Evidence', 'Investigation', 'Suspicion']::text[], ARRAY['Alias', 'Gadget', 'Cover', 'Secret']::text[]),
  ('entertainment_pop', 'medium', 'ROCKSTAR', 'DJ', ARRAY['Guitar', 'Tour', 'Crowd', 'Riff']::text[], ARRAY['Turntable', 'Mix', 'Club', 'Beat']::text[]),
  ('entertainment_pop', 'medium', 'REALITY SHOW', 'TALK SHOW', ARRAY['Vote', 'Drama', 'Camera', 'Confession']::text[], ARRAY['Couch', 'Host', 'Interview', 'Audience']::text[]),
  ('entertainment_pop', 'hard', 'CLIFFHANGER', 'PLOT TWIST', ARRAY['Unfinished', 'Next-episode', 'Tension', 'Edge']::text[], ARRAY['Reveal', 'Shock', 'Turn', 'Secret']::text[]),
  ('entertainment_pop', 'hard', 'METHOD ACTING', 'IMPROV', ARRAY['Stay-in-character', 'Research', 'Intense', 'Role']::text[], ARRAY['Make-up', 'Scene', 'Yes-and', 'Spontaneous']::text[]),
  ('entertainment_pop', 'hard', 'CAMEO', 'EASTER EGG', ARRAY['Brief', 'Famous-face', 'Blink', 'Credit']::text[], ARRAY['Hidden', 'Reference', 'Find', 'Secret']::text[]),
  ('lifestyle_activities', 'easy', 'CAMPING', 'HIKING', ARRAY['Tent', 'Fire', 'Sleeping-bag', 'Outdoors']::text[], ARRAY['Trail', 'Boots', 'Climb', 'Backpack']::text[]),
  ('lifestyle_activities', 'easy', 'SHOPPING', 'COOKING', ARRAY['Cart', 'Bags', 'Sale', 'Mall']::text[], ARRAY['Recipe', 'Pan', 'Chop', 'Kitchen']::text[]),
  ('lifestyle_activities', 'easy', 'DANCING', 'SINGING', ARRAY['Rhythm', 'Moves', 'Floor', 'Beat']::text[], ARRAY['Melody', 'Voice', 'Lyrics', 'Chorus']::text[]),
  ('lifestyle_activities', 'medium', 'PHOTOGRAPHY', 'PAINTING', ARRAY['Lens', 'Capture', 'Shutter', 'Frame']::text[], ARRAY['Brush', 'Canvas', 'Color', 'Stroke']::text[]),
  ('lifestyle_activities', 'medium', 'ROAD TRIP', 'CRUISE', ARRAY['Highway', 'Playlist', 'Miles', 'Snacks']::text[], ARRAY['Deck', 'Ocean', 'Cabin', 'Port']::text[]),
  ('lifestyle_activities', 'medium', 'TREASURE HUNT', 'SCAVENGER HUNT', ARRAY['Map', 'X-marks', 'Chest', 'Clues']::text[], ARRAY['List', 'Find', 'Items', 'Race']::text[]),
  ('lifestyle_activities', 'hard', 'SLEEPWALKING', 'INSOMNIA', ARRAY['Night', 'Unconscious', 'Wander', 'Dream']::text[], ARRAY['Awake', 'Toss', 'Tired', 'Clock']::text[]),
  ('lifestyle_activities', 'hard', 'SPEED DATING', 'BLIND DATE', ARRAY['Timer', 'Table', 'Rotate', 'First-impression']::text[], ARRAY['Stranger', 'Setup', 'Nervous', 'Dinner']::text[]),
  ('lifestyle_activities', 'hard', 'ESCAPE ROOM', 'HAUNTED HOUSE', ARRAY['Puzzle', 'Timer', 'Lock', 'Team']::text[], ARRAY['Jump-scare', 'Dark', 'Ghost', 'Scream']::text[]),
  ('professions_people', 'easy', 'CHEF', 'BAKER', ARRAY['Kitchen', 'Knife', 'Recipe', 'Taste']::text[], ARRAY['Oven', 'Dough', 'Bread', 'Flour']::text[]),
  ('professions_people', 'easy', 'PILOT', 'FLIGHT ATTENDANT', ARRAY['Cockpit', 'Takeoff', 'Controls', 'Altitude']::text[], ARRAY['Cabin', 'Safety', 'Cart', 'Smile']::text[]),
  ('professions_people', 'easy', 'FIREFIGHTER', 'PARAMEDIC', ARRAY['Hose', 'Ladder', 'Rescue', 'Helmet']::text[], ARRAY['Ambulance', 'First-aid', 'Pulse', 'Siren']::text[]),
  ('professions_people', 'medium', 'MAGICIAN', 'CLOWN', ARRAY['Illusion', 'Hat', 'Trick', 'Vanish']::text[], ARRAY['Makeup', 'Circus', 'Joke', 'Balloon']::text[]),
  ('professions_people', 'medium', 'PHOTOGRAPHER', 'PAINTER', ARRAY['Studio', 'Portrait', 'Lens', 'Shoot']::text[], ARRAY['Easel', 'Palette', 'Gallery', 'Oil']::text[]),
  ('professions_people', 'medium', 'SCIENTIST', 'INVENTOR', ARRAY['Lab', 'Experiment', 'Hypothesis', 'Coat']::text[], ARRAY['Patent', 'Gadget', 'Workshop', 'Prototype']::text[]),
  ('professions_people', 'hard', 'SOMMELIER', 'BARISTA', ARRAY['Vintage', 'Tasting', 'Cellar', 'Pairing']::text[], ARRAY['Espresso', 'Foam', 'Cafe', 'Grind']::text[]),
  ('professions_people', 'hard', 'CARTOGRAPHER', 'ARCHITECT', ARRAY['Maps', 'Scale', 'Survey', 'Atlas']::text[], ARRAY['Blueprint', 'Building', 'Design', 'Structure']::text[]),
  ('professions_people', 'hard', 'VENTRILOQUIST', 'PUPPETEER', ARRAY['Dummy', 'Voice', 'Lap', 'Throw']::text[], ARRAY['Strings', 'Stage', 'Marionette', 'Hands']::text[]),
  ('technology_gaming', 'easy', 'ROBOT', 'DRONE', ARRAY['Metal', 'Beep', 'Android', 'Circuit']::text[], ARRAY['Fly', 'Camera', 'Remote', 'Hover']::text[]),
  ('technology_gaming', 'easy', 'KEYBOARD', 'MOUSE', ARRAY['Keys', 'Type', 'Qwerty', 'Click']::text[], ARRAY['Pointer', 'Scroll', 'Click', 'Pad']::text[]),
  ('technology_gaming', 'easy', 'PASSWORD', 'USERNAME', ARRAY['Secret', 'Login', 'Stars', 'Reset']::text[], ARRAY['Handle', 'Profile', 'Unique', 'Account']::text[]),
  ('technology_gaming', 'medium', 'VIRTUAL REALITY', 'AUGMENTED REALITY', ARRAY['Headset', 'Immerse', 'World', 'Goggles']::text[], ARRAY['Overlay', 'Phone', 'Filter', 'Real-world']::text[]),
  ('technology_gaming', 'medium', 'HOLOGRAM', 'PROJECTION', ARRAY['3D', 'Ghostly', 'Light', 'Floating']::text[], ARRAY['Screen', 'Beam', 'Movie', 'Wall']::text[]),
  ('technology_gaming', 'medium', 'ARCADE MACHINE', 'PINBALL', ARRAY['Joystick', 'Tokens', 'Cabinet', 'High-score']::text[], ARRAY['Flippers', 'Ball', 'Bumpers', 'Tilt']::text[]),
  ('technology_gaming', 'hard', 'CAPTCHA', 'TWO FACTOR AUTH', ARRAY['Robots', 'Tiles', 'Prove', 'Traffic-lights']::text[], ARRAY['Code', 'Phone', 'Extra-step', 'App']::text[]),
  ('technology_gaming', 'hard', 'ALGORITHM', 'FIREWALL', ARRAY['Steps', 'Sort', 'Recipe', 'Logic']::text[], ARRAY['Block', 'Shield', 'Network', 'Filter']::text[]),
  ('technology_gaming', 'hard', 'QUANTUM COMPUTER', 'SUPERCOMPUTER', ARRAY['Qubit', 'Entangle', 'Weird', 'Lab']::text[], ARRAY['Huge', 'Cluster', 'Simulate', 'Cooling']::text[]),
  ('funny_concepts', 'easy', 'MIDNIGHT SNACK', 'BREAKFAST IN BED', ARRAY['Late', 'Fridge', 'Guilty', 'Crumbs']::text[], ARRAY['Tray', 'Morning', 'Lazy', 'Toast']::text[]),
  ('funny_concepts', 'easy', 'BAD HAIRCUT', 'BAD HAIR DAY', ARRAY['Salon', 'Regret', 'Uneven', 'Hat']::text[], ARRAY['Frizz', 'Wind', 'Mirror', 'Messy']::text[]),
  ('funny_concepts', 'easy', 'BROKEN ALARM', 'SNOOZE BUTTON', ARRAY['Late', 'Silence', 'Oversleep', 'Beep']::text[], ARRAY['Delay', 'Nine-more', 'Drowsy', 'Repeat']::text[]),
  ('funny_concepts', 'medium', 'MONDAY MORNING', 'SUNDAY SCARIES', ARRAY['Coffee', 'Commute', 'Groan', 'Week']::text[], ARRAY['Dread', 'Tomorrow', 'Anxious', 'Weekend-over']::text[]),
  ('funny_concepts', 'medium', 'AWKWARD SILENCE', 'SMALL TALK', ARRAY['Pause', 'Stare', 'Cough', 'Elevator']::text[], ARRAY['Weather', 'Chat', 'Filler', 'Polite']::text[]),
  ('funny_concepts', 'medium', 'SECRET ADMIRER', 'CRUSH', ARRAY['Note', 'Anonymous', 'Blush', 'Mystery']::text[], ARRAY['Butterflies', 'Stare', 'Nervous', 'Like']::text[]),
  ('funny_concepts', 'hard', 'PROCRASTINATION', 'BURNOUT', ARRAY['Later', 'Deadline', 'Scroll', 'Avoid']::text[], ARRAY['Exhausted', 'Empty', 'Overwork', 'Crash']::text[]),
  ('funny_concepts', 'hard', 'INVISIBLE FRIEND', 'IMAGINARY AUDIENCE', ARRAY['Childhood', 'Talk', 'Unseen', 'Play']::text[], ARRAY['Spotlight', 'Watchers', 'Ego', 'Stage']::text[]),
  ('funny_concepts', 'hard', 'DEJA VU', 'BRAIN FREEZE', ARRAY['Repeat', 'Familiar', 'Glitch', 'Before']::text[], ARRAY['Ice-cream', 'Forehead', 'Cold', 'Ouch']::text[]),
  ('geography_countries', 'easy', 'BRAZIL', 'ARGENTINA', ARRAY['Carnival', 'Amazon', 'Samba', 'Football']::text[], ARRAY['Tango', 'Steak', 'Pampas', 'Mate']::text[]),
  ('geography_countries', 'easy', 'CANADA', 'UNITED STATES', ARRAY['Maple', 'Hockey', 'Mounties', 'Sorry']::text[], ARRAY['Stars-and-stripes', 'Capitol', 'Eagle', 'Dollar']::text[]),
  ('geography_countries', 'easy', 'EGYPT', 'LIBYA', ARRAY['Pyramids', 'Nile', 'Pharaoh', 'Desert']::text[], ARRAY['Sahara', 'Oil', 'Mediterranean', 'Tripoli']::text[]),
  ('geography_countries', 'medium', 'ICELAND', 'GREENLAND', ARRAY['Geysers', 'Sagas', 'Reykjavik', 'Volcano']::text[], ARRAY['Ice-sheet', 'Inuit', 'Arctic', 'Sparse']::text[]),
  ('geography_countries', 'medium', 'JAPAN', 'SOUTH KOREA', ARRAY['Sushi', 'Shinkansen', 'Cherry', 'Islands']::text[], ARRAY['K-pop', 'Seoul', 'Kimchi', 'Peninsula']::text[]),
  ('geography_countries', 'hard', 'BHUTAN', 'NEPAL', ARRAY['Happiness', 'Dzong', 'Himalaya', 'Dragon']::text[], ARRAY['Everest', 'Kathmandu', 'Gurkha', 'Temples']::text[]),
  ('geography_countries', 'hard', 'KYRGYZSTAN', 'TAJIKISTAN', ARRAY['Yurts', 'Nomads', 'Tian-Shan', 'Horses']::text[], ARRAY['Pamirs', 'Persian', 'Dushanbe', 'Peaks']::text[]),
  ('capitals_flags', 'easy', 'PARIS', 'BERLIN', ARRAY['Eiffel', 'Baguette', 'Seine', 'Romance']::text[], ARRAY['Wall', 'Brats', 'Gate', 'History']::text[]),
  ('capitals_flags', 'easy', 'TOKYO', 'BEIJING', ARRAY['Shibuya', 'Sushi', 'Neon', 'Cherry']::text[], ARRAY['Forbidden', 'Pandas', 'Hutongs', 'Wall']::text[]),
  ('capitals_flags', 'easy', 'CAIRO', 'NAIROBI', ARRAY['Nile', 'Pyramids', 'Sphinx', 'Bazaar']::text[], ARRAY['Safari', 'Highlands', 'Traffic', 'Park']::text[]),
  ('capitals_flags', 'medium', 'REYKJAVIK', 'OSLO', ARRAY['Hot-springs', 'Colorful', 'North', 'Hallgrimskirkja']::text[], ARRAY['Fjords', 'Viking', 'Nobel', 'Forest']::text[]),
  ('capitals_flags', 'medium', 'SINGAPORE', 'HONG KONG', ARRAY['Merlion', 'Hawker', 'Garden-city', 'Fine']::text[], ARRAY['Harbor', 'Peak', 'Neon', 'Ferries']::text[]),
  ('capitals_flags', 'hard', 'TBILISI', 'YEREVAN', ARRAY['Wine', 'Old-town', 'Sulfur', 'Caucasus']::text[], ARRAY['Apricot', 'Cascade', 'Ararat', 'Brandy']::text[]),
  ('capitals_flags', 'hard', 'VADUZ', 'ANDORRA LA VELLA', ARRAY['Castle', 'Tiny', 'Alpine', 'Stamps']::text[], ARRAY['Pyrenees', 'Duty-free', 'Ski', 'Microstate']::text[]),
  ('landmarks_monuments', 'easy', 'EIFFEL TOWER', 'LEANING TOWER OF PISA', ARRAY['Iron', 'Paris', 'Sparkle', 'Lattice']::text[], ARRAY['Tilt', 'Italy', 'Bells', 'Marble']::text[]),
  ('landmarks_monuments', 'easy', 'STATUE OF LIBERTY', 'CHRIST THE REDEEMER', ARRAY['Torch', 'Harbor', 'Crown', 'Gift']::text[], ARRAY['Arms', 'Rio', 'Hill', 'Blessing']::text[]),
  ('landmarks_monuments', 'easy', 'PYRAMIDS OF GIZA', 'COLOSSEUM', ARRAY['Pharaohs', 'Sand', 'Tombs', 'Triangle']::text[], ARRAY['Gladiators', 'Rome', 'Arena', 'Arches']::text[]),
  ('landmarks_monuments', 'medium', 'TAJ MAHAL', 'RED FORT', ARRAY['Marble', 'Love', 'Dome', 'Agra']::text[], ARRAY['Delhi', 'Mughal', 'Sandstone', 'Walls']::text[]),
  ('landmarks_monuments', 'medium', 'MACHU PICCHU', 'CHICHEN ITZA', ARRAY['Andes', 'Inca', 'Terraces', 'Mist']::text[], ARRAY['Maya', 'Pyramid', 'Equinox', 'Yucatan']::text[]),
  ('landmarks_monuments', 'hard', 'PETRA', 'PERSEPOLIS', ARRAY['Rose-rock', 'Treasury', 'Siq', 'Jordan']::text[], ARRAY['Columns', 'Persia', 'Reliefs', 'Iran']::text[]),
  ('landmarks_monuments', 'hard', 'ANGKOR WAT', 'BOROBUDUR', ARRAY['Towers', 'Khmer', 'Jungle', 'Moat']::text[], ARRAY['Stupa', 'Java', 'Buddhist', 'Stone']::text[]),
  ('maps_physical', 'easy', 'AMAZON RIVER', 'NILE RIVER', ARRAY['Rainforest', 'Longest-volume', 'Anaconda', 'Basin']::text[], ARRAY['Egypt', 'Delta', 'Flood', 'Crocodile']::text[]),
  ('maps_physical', 'easy', 'SAHARA DESERT', 'GOBI DESERT', ARRAY['Dunes', 'Camels', 'Hottest', 'Africa']::text[], ARRAY['Mongolia', 'Cold', 'Steppe', 'Dust']::text[]),
  ('maps_physical', 'easy', 'HIMALAYAS', 'ANDES', ARRAY['Everest', 'Asia', 'Snow', 'Range']::text[], ARRAY['South-America', 'Condor', 'Long', 'Spine']::text[]),
  ('maps_physical', 'medium', 'MOUNT EVEREST', 'K2', ARRAY['Highest', 'Nepal', 'Sherpa', 'Summit']::text[], ARRAY['Pakistan', 'Savage', 'Karakoram', 'Steep']::text[]),
  ('maps_physical', 'medium', 'GREAT BARRIER REEF', 'BELIZE BARRIER REEF', ARRAY['Coral', 'Australia', 'Bleach', 'Dive']::text[], ARRAY['Caribbean', 'Atoll', 'Blue-hole', 'Cay']::text[]),
  ('maps_physical', 'hard', 'FJORD', 'ATOLL', ARRAY['Norway', 'Glacier-cut', 'Steep', 'Inlet']::text[], ARRAY['Ring', 'Lagoon', 'Coral', 'Island']::text[]),
  ('maps_physical', 'hard', 'TECTONIC PLATE', 'FAULT LINE', ARRAY['Drift', 'Crust', 'Collide', 'Mantle']::text[], ARRAY['Quake', 'Crack', 'Slip', 'San-Andreas']::text[]),
  ('space_astronomy', 'easy', 'SATURN', 'JUPITER', ARRAY['Rings', 'Pale', 'Moons', 'Gas']::text[], ARRAY['Largest', 'Spot', 'Storm', 'King']::text[]),
  ('space_astronomy', 'easy', 'COMET', 'ASTEROID', ARRAY['Tail', 'Ice', 'Visit', 'Dirty-snowball']::text[], ARRAY['Rock', 'Belt', 'Craters', 'Orbit']::text[]),
  ('space_astronomy', 'easy', 'ROCKET', 'SATELLITE', ARRAY['Launch', 'Fuel', 'Countdown', 'Thrust']::text[], ARRAY['Orbit', 'Signal', 'Dish', 'Beep']::text[]),
  ('space_astronomy', 'medium', 'BLACK HOLE', 'NEUTRON STAR', ARRAY['Swallow', 'Horizon', 'Gravity', 'Dark']::text[], ARRAY['Dense', 'Pulse', 'Spin', 'Leftover']::text[]),
  ('space_astronomy', 'medium', 'MILKY WAY', 'ANDROMEDA', ARRAY['Our-galaxy', 'Spiral', 'Band', 'Home']::text[], ARRAY['Neighbor', 'Collision-bound', 'Spiral', 'M31']::text[]),
  ('space_astronomy', 'hard', 'WORMHOLE', 'WARP DRIVE', ARRAY['Shortcut', 'Tunnel', 'Sci-fi', 'Bridge']::text[], ARRAY['Faster', 'Fold', 'Starship', 'Fiction']::text[]),
  ('space_astronomy', 'hard', 'PULSAR', 'QUASAR', ARRAY['Lighthouse', 'Spin', 'Beam', 'Dead-star']::text[], ARRAY['Bright', 'Distant', 'Black-hole-engine', 'Jet']::text[]),
  ('planets_universe', 'easy', 'MARS', 'VENUS', ARRAY['Red', 'Rover', 'Dust', 'Neighbor']::text[], ARRAY['Hottest', 'Clouds', 'Twin', 'Morning-star']::text[]),
  ('planets_universe', 'easy', 'MOON', 'EUROPA', ARRAY['Tide', 'Craters', 'Night', 'Cheese-joke']::text[], ARRAY['Ice', 'Jupiter', 'Ocean', 'Crack']::text[]),
  ('planets_universe', 'easy', 'ALIEN', 'ASTRONAUT', ARRAY['UFO', 'Green', 'Visit', 'Abduct']::text[], ARRAY['Suit', 'Helmet', 'NASA', 'Float']::text[]),
  ('planets_universe', 'medium', 'GALAXY', 'NEBULA', ARRAY['Spiral', 'Stars', 'Billions', 'Island']::text[], ARRAY['Cloud', 'Birth', 'Color', 'Gas']::text[]),
  ('planets_universe', 'medium', 'SPACE STATION', 'SPACE SHUTTLE', ARRAY['Modules', 'Crew', 'Orbit', 'Lab']::text[], ARRAY['Wings', 'Reusable', 'Landing', 'Cargo']::text[]),
  ('planets_universe', 'hard', 'BIG BANG', 'HEAT DEATH', ARRAY['Origin', 'Expand', 'Start', 'Echo']::text[], ARRAY['End', 'Entropy', 'Cold', 'Fade']::text[]),
  ('planets_universe', 'hard', 'PARALLAX', 'REDSHIFT', ARRAY['Shift', 'Distance', 'Nearby', 'Angle']::text[], ARRAY['Away', 'Stretch', 'Doppler', 'Expand']::text[])
on conflict (actual_word, imposter_word) do update set
    category = excluded.category,
    difficulty = excluded.difficulty,
    actual_clues = excluded.actual_clues,
    imposter_clues = excluded.imposter_clues;
