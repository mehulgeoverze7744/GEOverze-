-- GeoSus (Geography Imposter) — rich chat: replies, emoji, stickers
-- Extends imp_chat / send_imp_message / build_imp_room_state (GI-1).

do $$ begin
  create type public.imp_chat_kind as enum ('text', 'emoji', 'sticker', 'reply');
exception when duplicate_object then null; end $$;

alter table public.imp_chat
  add column if not exists kind public.imp_chat_kind not null default 'text',
  add column if not exists sticker_id text,
  add column if not exists reply_to_id uuid references public.imp_chat (id) on delete set null,
  add column if not exists reply_to_user_id uuid references auth.users (id) on delete set null,
  add column if not exists reply_to_body_preview text;

create index if not exists imp_chat_reply_to_idx on public.imp_chat (reply_to_id)
  where reply_to_id is not null;

-- Approved sticker IDs (client library must match).
create or replace function public.is_valid_imp_sticker_id(_sticker_id text)
returns boolean
language sql
immutable
set search_path = public
as $$
  select _sticker_id in (
    'geosus-detective',
    'geosus-globe-wink',
    'geosus-map-zoom',
    'react-laugh',
    'react-shock',
    'react-thumbs-up',
    'react-facepalm',
    'game-gg',
    'game-sus',
    'game-clutch',
    'celebrate-trophy',
    'celebrate-party',
    'celebrate-fire',
    'funny-noodles',
    'funny-derp',
    'expr-thinking',
    'expr-sleepy'
  );
$$;

revoke all on function public.is_valid_imp_sticker_id(text) from public, anon;
grant execute on function public.is_valid_imp_sticker_id(text) to authenticated;

create or replace function public.imp_chat_rows_for_room(_room_id uuid)
returns jsonb
language sql
security definer
stable
set search_path = public
as $$
  select coalesce(jsonb_agg(msg order by msg->>'created_at'), '[]'::jsonb)
  from (
    select jsonb_build_object(
      'id',         ch.id,
      'user_id',    ch.user_id,
      'body',       ch.body,
      'created_at', ch.created_at,
      'kind',       ch.kind::text,
      'sticker_id', ch.sticker_id,
      'reply_to',
        case
          when ch.reply_to_id is not null then jsonb_build_object(
            'id',           ch.reply_to_id,
            'user_id',      ch.reply_to_user_id,
            'body_preview', ch.reply_to_body_preview
          )
          else null
        end
    ) as msg
    from public.imp_chat ch
    where ch.room_id = _room_id
    order by ch.created_at desc
    limit 80
  ) sub;
$$;

revoke all on function public.imp_chat_rows_for_room(uuid) from public, anon;
grant execute on function public.imp_chat_rows_for_room(uuid) to authenticated;

drop function if exists public.send_imp_message(uuid, text);

-- Structured chat payload (legacy 2-arg RPC maps to defaults).
create or replace function public.send_imp_message(
  _room_id uuid,
  _body text default '',
  _kind text default 'text',
  _sticker_id text default null,
  _reply_to_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid            uuid := auth.uid();
  v_room           public.imp_rooms%rowtype;
  v_last_at        timestamptz;
  v_kind           public.imp_chat_kind;
  v_reply          public.imp_chat%rowtype;
  v_preview        text;
  v_insert_body    text;
begin
  if v_uid is null then raise exception 'Authentication required'; end if;
  if not public.is_imp_participant(_room_id, v_uid) then
    raise exception 'Not a participant';
  end if;

  select * into v_room from public.imp_rooms where id = _room_id;
  if v_room.phase <> 'discussion' then
    raise exception 'Chat is only available during the discussion phase';
  end if;

  select max(created_at) into v_last_at
  from public.imp_chat where room_id = _room_id and user_id = v_uid;

  if v_last_at is not null and v_last_at > now() - interval '400 milliseconds' then
    raise exception 'Sending too fast; please wait a moment';
  end if;

  begin
    v_kind := _kind::public.imp_chat_kind;
  exception when others then
    raise exception 'Invalid message type';
  end;

  if v_kind = 'sticker' then
    if _sticker_id is null or not public.is_valid_imp_sticker_id(_sticker_id) then
      raise exception 'Invalid sticker';
    end if;
    v_insert_body := '';
  elsif v_kind = 'emoji' then
    _body := trim(coalesce(_body, ''));
    if _body = '' then raise exception 'Message cannot be empty'; end if;
    if char_length(_body) > 64 then raise exception 'Emoji message too long'; end if;
    v_insert_body := _body;
  elsif v_kind = 'reply' then
    _body := trim(coalesce(_body, ''));
    if _body = '' then raise exception 'Message cannot be empty'; end if;
    if char_length(_body) > 200 then raise exception 'Message too long (max 200 characters)'; end if;
    if _reply_to_id is null then raise exception 'Reply target required'; end if;

    select * into v_reply
    from public.imp_chat
    where id = _reply_to_id and room_id = _room_id;

    if not found then raise exception 'Reply target not found in this room'; end if;

    v_preview := left(
      case
        when v_reply.kind = 'sticker' then '[Sticker]'
        when v_reply.body = '' then '[Message]'
        else v_reply.body
      end,
      120
    );
    v_insert_body := _body;

    insert into public.imp_chat (
      room_id, user_id, body, kind,
      reply_to_id, reply_to_user_id, reply_to_body_preview
    ) values (
      _room_id, v_uid, v_insert_body, 'reply',
      v_reply.id, v_reply.user_id, v_preview
    );
    return jsonb_build_object('ok', true);
  else
    _body := trim(coalesce(_body, ''));
    if _body = '' then raise exception 'Message cannot be empty'; end if;
    if char_length(_body) > 200 then raise exception 'Message too long (max 200 characters)'; end if;
    v_kind := 'text';
    v_insert_body := _body;
  end if;

  insert into public.imp_chat (room_id, user_id, body, kind, sticker_id)
  values (_room_id, v_uid, v_insert_body, v_kind, _sticker_id);

  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.send_imp_message(uuid, text, text, text, uuid) from public, anon;
grant execute on function public.send_imp_message(uuid, text, text, text, uuid) to authenticated;

-- Patch build_imp_room_state chat aggregation only (full body copied from GI-1).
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
    select r.role, r.received_word
    into v_my_role, v_my_word
    from public.imp_roles r
    where r.room_id = _room_id and r.user_id = v_uid;

    if found then
      v_private_info := jsonb_build_object(
        'role', v_my_role,
        'received_word', v_my_word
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

notify pgrst, 'reload schema';