-- Proves Row Level Security isolates two users. Run in the Supabase SQL editor (as postgres).
-- Safe: everything runs inside one transaction that is rolled back at the end.
-- Read the NOTICE lines: every check prints PASS or FAIL. A FAIL raises an error.
begin;

-- Two fake users (only exist inside this transaction).
insert into auth.users (id, instance_id, aud, role, email)
values
  ('aaaaaaaa-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'rls-a@example.test'),
  ('bbbbbbbb-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'rls-b@example.test');

do $$
declare n int; ok boolean;
begin
  -- ===== Act as user A =====
  perform set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
  set local role authenticated;

  insert into public.offers (id, name, terms) values ('11111111-1111-1111-1111-111111111111', 'A offer', '{"investment":1}');
  insert into public.decisions (offer_id, field, from_value, to_value) values ('11111111-1111-1111-1111-111111111111', 'investment', '1', '2');
  select count(*) into n from public.offers;
  if n <> 1 then raise exception 'FAIL: A should see its own offer (saw %)', n; end if;
  raise notice 'PASS: A can insert and read its own rows';

  -- A cannot insert a row for B.
  begin
    insert into public.offers (user_id, name, terms) values ('bbbbbbbb-0000-0000-0000-000000000002', 'forged', '{}');
    raise exception 'FAIL: A inserted a row owned by B';
  exception when insufficient_privilege or check_violation then
    raise notice 'PASS: A cannot insert a row owned by B';
  end;

  -- ===== Act as user B =====
  perform set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);

  select count(*) into n from public.offers;
  if n <> 0 then raise exception 'FAIL: B can see % of A''s offers', n; end if;
  select count(*) into n from public.decisions;
  if n <> 0 then raise exception 'FAIL: B can see % of A''s decisions', n; end if;
  raise notice 'PASS: B sees none of A''s rows';

  update public.offers set name = 'hacked' where id = '11111111-1111-1111-1111-111111111111';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: B updated A''s offer'; end if;
  raise notice 'PASS: B cannot update A''s offer';

  delete from public.offers where id = '11111111-1111-1111-1111-111111111111';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: B deleted A''s offer'; end if;
  raise notice 'PASS: B cannot delete A''s offer';

  -- B cannot attach a decision to A's offer.
  begin
    insert into public.decisions (offer_id, field) values ('11111111-1111-1111-1111-111111111111', 'x');
    raise exception 'FAIL: B attached a decision to A''s offer';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
    raise notice 'PASS: B cannot attach a decision to A''s offer';
  end;

  -- B's delete_my_data must not touch A.
  perform public.delete_my_data();

  -- ===== Back to A: data intact =====
  perform set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
  select count(*) into n from public.offers;
  if n <> 1 then raise exception 'FAIL: A lost data after B ran delete_my_data'; end if;
  raise notice 'PASS: B''s delete-my-data left A''s rows alone';

  -- ===== Anonymous (signed out) =====
  perform set_config('request.jwt.claims', '', true);
  set local role anon;
  begin
    perform count(*) from public.offers;
    raise exception 'FAIL: anon can read offers';
  exception when insufficient_privilege then
    raise notice 'PASS: anon has no access to offers';
  end;

  -- ===== A delete-my-data works =====
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
  perform public.delete_my_data();
  select count(*) into n from public.offers;
  if n <> 0 then raise exception 'FAIL: delete_my_data left offers behind'; end if;
  select count(*) into n from public.decisions;
  if n <> 0 then raise exception 'FAIL: delete_my_data left decisions behind'; end if;
  raise notice 'PASS: delete_my_data removes all of A''s rows';

  reset role;
  -- RLS is on for every table.
  select bool_and(c.relrowsecurity) into ok from pg_class c join pg_namespace s on s.oid = c.relnamespace
   where s.nspname = 'public' and c.relname in ('profiles','offers','decisions');
  if not ok then raise exception 'FAIL: RLS is off on a table'; end if;
  raise notice 'PASS: RLS is enabled on profiles, offers, decisions';
end $$;

rollback; -- nothing is kept
