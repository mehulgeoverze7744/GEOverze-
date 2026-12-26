-- Extend Gstore address book with landmark and address type.
-- Existing rows stay valid: landmark defaults to '' and type to 'home'.

alter table public.gstore_saved_addresses
  add column if not exists landmark text not null default '';

alter table public.gstore_saved_addresses
  add column if not exists address_type text not null default 'home';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'gstore_saved_addresses_type_check'
      and conrelid = 'public.gstore_saved_addresses'::regclass
  ) then
    alter table public.gstore_saved_addresses
      add constraint gstore_saved_addresses_type_check
      check (address_type in ('home', 'work', 'other'));
  end if;
end $$;

comment on column public.gstore_saved_addresses.landmark is
  'Optional nearby landmark. Never required for delivery.';
comment on column public.gstore_saved_addresses.address_type is
  'Home, work, or other label for the shopper. Does not affect shipping.';