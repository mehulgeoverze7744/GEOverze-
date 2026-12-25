-- Paste in the Supabase SQL Editor if the migration has not been applied.
-- Source: supabase/migrations/20261225140000_gstore_saved_addresses.sql

create table if not exists public.gstore_saved_addresses (
  id              uuid        primary key default gen_random_uuid(),
  user_id         uuid        not null references auth.users (id) on delete cascade,
  recipient_name  text        not null,
  phone           text        not null default '',
  line1           text        not null,
  line2           text        not null default '',
  city            text        not null,
  state           text        not null,
  pincode         text        not null,
  country         text        not null default 'India',
  is_default      boolean     not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint gstore_saved_addresses_pincode_india
    check (pincode ~ '^[1-9][0-9]{5}$'),
  constraint gstore_saved_addresses_country_india
    check (country = 'India')
);

comment on table public.gstore_saved_addresses is
  'Authenticated Gstore delivery addresses. One default row is shown on My Address and Payments.';

create index if not exists gstore_saved_addresses_user_updated_idx
  on public.gstore_saved_addresses (user_id, updated_at desc);

create unique index if not exists gstore_saved_addresses_one_default_idx
  on public.gstore_saved_addresses (user_id)
  where is_default;

alter table public.gstore_saved_addresses enable row level security;
alter table public.gstore_saved_addresses force row level security;

revoke all on public.gstore_saved_addresses from public, anon, authenticated;
grant select, insert, update, delete on public.gstore_saved_addresses to authenticated;

drop policy if exists gstore_saved_addresses_select_own on public.gstore_saved_addresses;
create policy gstore_saved_addresses_select_own
  on public.gstore_saved_addresses for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists gstore_saved_addresses_insert_own on public.gstore_saved_addresses;
create policy gstore_saved_addresses_insert_own
  on public.gstore_saved_addresses for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists gstore_saved_addresses_update_own on public.gstore_saved_addresses;
create policy gstore_saved_addresses_update_own
  on public.gstore_saved_addresses for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists gstore_saved_addresses_delete_own on public.gstore_saved_addresses;
create policy gstore_saved_addresses_delete_own
  on public.gstore_saved_addresses for delete
  to authenticated
  using ((select auth.uid()) = user_id);
