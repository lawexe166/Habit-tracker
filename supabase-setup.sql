-- 1. Create table for Habits, Completions, and Goals
create table if not exists public.tracker_state (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz default now()
);

-- Allow public read/write (since this is a personal single-user tracker)
alter table public.tracker_state enable row level security;
create policy "Allow all access to tracker_state"
  on public.tracker_state
  for all
  using (true)
  with check (true);
