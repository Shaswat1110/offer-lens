-- The chat stores one whole conversation per offer (FlowState). Keep it in one jsonb column.
alter table public.offers
  add column if not exists state jsonb
  check (state is null or (jsonb_typeof(state) = 'object' and pg_column_size(state) <= 1048576));
