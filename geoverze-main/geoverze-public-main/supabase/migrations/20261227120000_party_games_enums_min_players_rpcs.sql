-- Draw & Guess / GeoSus: extra category enums, min 2 players for GeoSus, safer room create.

do $$ begin
  alter type public.draw_word_category add value 'sports_games';
exception when duplicate_object then null; end $$;
do $$ begin
  alter type public.draw_word_category add value 'transport_vehicles';
exception when duplicate_object then null; end $$;
do $$ begin
  alter type public.draw_word_category add value 'science_inventions';
exception when duplicate_object then null; end $$;
do $$ begin
  alter type public.draw_word_category add value 'history_culture';
exception when duplicate_object then null; end $$;

do $$ begin
  alter type public.imp_word_category add value 'sports_games';
exception when duplicate_object then null; end $$;
do $$ begin
  alter type public.imp_word_category add value 'transport_vehicles';
exception when duplicate_object then null; end $$;
do $$ begin
  alter type public.imp_word_category add value 'science_inventions';
exception when duplicate_object then null; end $$;
do $$ begin
  alter type public.imp_word_category add value 'history_culture';
exception when duplicate_object then null; end $$;

-- ── create_draw_room: reject unknown categories and categories without prompts ──
create or replace function public.create_draw_room(
  _rounds smallint,
  _max_players smallint,
  _categories text[],
  _difficulty text,
  _turn_seconds smallint default 80
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.draw_rooms%rowtype;
  v_code text;
  v_cats public.draw_word_category[];
  v_diff public.draw_difficulty;
  v_cat public.draw_word_category;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if _rounds is null or _rounds not in (1, 3, 5) then
    raise exception 'Rounds must be 1, 3 or 5';
  end if;

  if _max_players is null or _max_players < 2 or _max_players > 8 then
    raise exception 'Max players must be between 2 and 8';
  end if;

  begin
    v_diff := coalesce(_difficulty, 'medium')::public.draw_difficulty;
  exception when invalid_text_representation then
    raise exception 'Invalid difficulty';
  end;

  if _categories is null or array_length(_categories, 1) is null then
    v_cats := '{}';
  else
    begin
      select array_agg(c::public.draw_word_category) into v_cats
      from unnest(_categories) as c;
    exception when invalid_text_representation then
      raise exception 'Invalid category';
    end;

    if v_cats is not null then
      foreach v_cat in array v_cats loop
        if not exists (
          select 1 from public.draw_words dw where dw.category = v_cat limit 1
        ) then
          raise exception 'No prompts available for category %', v_cat;
        end if;
      end loop;
    end if;
  end if;

  v_code := public.generate_draw_room_code();

  insert into public.draw_rooms (
    room_code, host_user_id, status, rounds, max_players,
    categories, difficulty, turn_seconds, turn_order,
    current_round, current_turn_index, used_word_ids
  ) values (
    v_code, v_uid, 'waiting', _rounds, _max_players,
    coalesce(v_cats, '{}'), v_diff, coalesce(_turn_seconds, 80), '{}',
    0, 0, '{}'
  )
  returning * into v_room;

  insert into public.draw_participants (room_id, user_id, is_ready)
  values (v_room.id, v_uid, false);

  return public.build_draw_room_state(v_room.id);
end;
$$;

revoke all on function public.create_draw_room(smallint, smallint, text[], text, smallint) from public;
grant execute on function public.create_draw_room(smallint, smallint, text[], text, smallint) to authenticated;

-- ── create_imp_room: min 2 players, mixed (null) category, safe casts ──
create or replace function public.create_imp_room(
  _max_players  int,
  _category     text default null,
  _difficulty   text default 'medium'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid  uuid := auth.uid();
  v_code text;
  v_room_id uuid;
  v_cat  public.imp_word_category;
  v_diff public.imp_difficulty;
  v_attempts int := 0;
begin
  if v_uid is null then raise exception 'Authentication required'; end if;
  if _max_players < 2 or _max_players > 16 then
    raise exception 'max_players must be between 2 and 16';
  end if;

  if _category is null or trim(_category) = '' then
    v_cat := null;
  else
    begin
      v_cat := _category::public.imp_word_category;
    exception when invalid_text_representation then
      raise exception 'Invalid category';
    end;

    if not exists (
      select 1 from public.imp_word_pairs p where p.category = v_cat limit 1
    ) then
      raise exception 'No questions available for category %', v_cat;
    end if;
  end if;

  begin
    v_diff := coalesce(_difficulty, 'medium')::public.imp_difficulty;
  exception when invalid_text_representation then
    raise exception 'Invalid difficulty';
  end;

  loop
    v_code := public.generate_imp_room_code();
    exit when not exists (
      select 1 from public.imp_rooms where room_code = v_code
        and status in ('waiting','ready','playing')
    );
    v_attempts := v_attempts + 1;
    if v_attempts > 20 then raise exception 'Could not generate unique room code'; end if;
  end loop;

  insert into public.imp_rooms (room_code, host_user_id, max_players, category, difficulty)
  values (v_code, v_uid, _max_players, v_cat, v_diff)
  returning id into v_room_id;

  insert into public.imp_participants (room_id, user_id, is_host)
  values (v_room_id, v_uid, true);

  return public.build_imp_room_state(v_room_id);
end;
$$;

revoke all on function public.create_imp_room(int, text, text) from public, anon;
grant execute on function public.create_imp_room(int, text, text) to authenticated;

-- ── start_imp_game: minimum two players ──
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

  if v_count < 2 then raise exception 'Need at least 2 players to start'; end if;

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