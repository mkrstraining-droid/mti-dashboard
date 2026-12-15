-- MTI Staff Dashboard: run this once in Supabase > SQL Editor > New query > Run.
create table if not exists public.records (
  id text primary key default gen_random_uuid()::text,
  kind text not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by text
);
create index if not exists records_kind_idx on public.records (kind);

-- keep updated_at fresh
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists records_touch on public.records;
create trigger records_touch before update on public.records for each row execute function public.touch_updated_at();

-- Only signed-in staff can read or change data. Nobody else can.
grant select, insert, update, delete on public.records to authenticated;
revoke all on public.records from anon;
alter table public.records enable row level security;
drop policy if exists "staff read" on public.records;
drop policy if exists "staff write" on public.records;
create policy "staff read" on public.records for select to authenticated using (true);
create policy "staff write" on public.records for all to authenticated using (true) with check (true);

-- Live updates (pax counts, CRM board, etc.) for everyone at once
alter table public.records replica identity full;
do $$ begin
  alter publication supabase_realtime add table public.records;
exception when duplicate_object then null; end $$;
