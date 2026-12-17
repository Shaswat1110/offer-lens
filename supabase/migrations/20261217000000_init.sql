-- Offer Lens: initial schema.
-- Run this once in the Supabase SQL editor (see docs/SETUP_SUPABASE.md).
-- Every table has Row Level Security (RLS) ON. A signed-in user can only touch rows
-- where user_id = their own auth.uid(). Guests never touch the database.

-- ---------------------------------------------------------------- profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (display_name is null or char_length(display_name) <= 100),
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------ offers
create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 200),
  terms jsonb not null check (jsonb_typeof(terms) = 'object' and pg_column_size(terms) <= 65536),
  extraction jsonb check (extraction is null or (jsonb_typeof(extraction) = 'object' and pg_column_size(extraction) <= 262144)),
  created_at timestamptz not null default now()
);
create index if not exists offers_user_created_idx on public.offers (user_id, created_at desc);

-- --------------------------------------------------------------- decisions
create table if not exists public.decisions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  offer_id uuid references public.offers (id) on delete cascade,
  field text not null check (char_length(field) between 1 and 100),
  from_value jsonb,
  to_value jsonb,
  at timestamptz not null default now()
);
create index if not exists decisions_user_at_idx on public.decisions (user_id, at desc);
create index if not exists decisions_offer_idx on public.decisions (offer_id);

-- Hard cap per user so one account cannot fill the free database.
create or replace function public.enforce_offer_limit() returns trigger
language plpgsql security invoker set search_path = public as $$
begin
  if (select count(*) from public.offers where user_id = new.user_id) >= 200 then
    raise exception 'offer limit reached (200 per account)';
  end if;
  return new;
end $$;
drop trigger if exists offers_limit on public.offers;
create trigger offers_limit before insert on public.offers
  for each row execute function public.enforce_offer_limit();

-- A decision may only point at an offer that belongs to the same user.
create or replace function public.enforce_decision_owner() returns trigger
language plpgsql security invoker set search_path = public as $$
begin
  if new.offer_id is not null and not exists (
    select 1 from public.offers o where o.id = new.offer_id and o.user_id = new.user_id
  ) then
    raise exception 'offer does not belong to user';
  end if;
  return new;
end $$;
drop trigger if exists decisions_owner on public.decisions;
create trigger decisions_owner before insert or update on public.decisions
  for each row execute function public.enforce_decision_owner();

-- ----------------------------------------------------- profile on sign-up
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
revoke all on function public.handle_new_user() from public, anon, authenticated;

-- ------------------------------------------------- delete-my-data (cascade)
-- Deleting the auth user cascades to profiles, offers and decisions.
-- This function deletes only the rows (keeps the account). Callable by the signed-in user.
create or replace function public.delete_my_data() returns void
language sql security invoker set search_path = public as $$
  delete from public.decisions where user_id = auth.uid();
  delete from public.offers where user_id = auth.uid();
$$;
revoke all on function public.delete_my_data() from public, anon;
grant execute on function public.delete_my_data() to authenticated;

-- ------------------------------------------------------------------- RLS
alter table public.profiles enable row level security;
alter table public.offers enable row level security;
alter table public.decisions enable row level security;
alter table public.profiles force row level security;
alter table public.offers force row level security;
alter table public.decisions force row level security;

-- Drop first so this file can be re-run safely.
drop policy if exists profiles_select_own on public.profiles;
drop policy if exists profiles_insert_own on public.profiles;
drop policy if exists profiles_update_own on public.profiles;
drop policy if exists profiles_delete_own on public.profiles;
create policy profiles_select_own on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy profiles_insert_own on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy profiles_update_own on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy profiles_delete_own on public.profiles for delete to authenticated using (id = (select auth.uid()));

drop policy if exists offers_select_own on public.offers;
drop policy if exists offers_insert_own on public.offers;
drop policy if exists offers_update_own on public.offers;
drop policy if exists offers_delete_own on public.offers;
create policy offers_select_own on public.offers for select to authenticated using (user_id = (select auth.uid()));
create policy offers_insert_own on public.offers for insert to authenticated with check (user_id = (select auth.uid()));
create policy offers_update_own on public.offers for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy offers_delete_own on public.offers for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists decisions_select_own on public.decisions;
drop policy if exists decisions_insert_own on public.decisions;
drop policy if exists decisions_update_own on public.decisions;
drop policy if exists decisions_delete_own on public.decisions;
create policy decisions_select_own on public.decisions for select to authenticated using (user_id = (select auth.uid()));
create policy decisions_insert_own on public.decisions for insert to authenticated with check (user_id = (select auth.uid()));
create policy decisions_update_own on public.decisions for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy decisions_delete_own on public.decisions for delete to authenticated using (user_id = (select auth.uid()));

-- Anonymous (not signed in) visitors get no table access at all.
revoke all on public.profiles, public.offers, public.decisions from anon;
grant select, insert, update, delete on public.profiles, public.offers, public.decisions to authenticated;

-- ----------------------------------------------------------- keep-alive
-- Tiny read-only function used by /api/keepalive so the free project does not pause.
create or replace function public.keepalive() returns integer
language sql security invoker set search_path = public as $$ select 1 $$;
revoke all on function public.keepalive() from public;
grant execute on function public.keepalive() to anon, authenticated, service_role;
