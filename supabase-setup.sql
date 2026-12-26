-- 1. Table for Habits, Completions, and Goals
create table if not exists public.tracker_state (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz default now()
);

alter table public.tracker_state enable row level security;
drop policy if exists "Allow all access to tracker_state" on public.tracker_state;
create policy "Allow all access to tracker_state"
  on public.tracker_state
  for all
  using (true)
  with check (true);

-- 2. Table for Music Tracks metadata
create table if not exists public.music_tracks (
  id text primary key,
  name text not null,
  size bigint not null,
  added_at bigint not null,
  playlist_id text,
  storage_path text not null,
  url text not null
);

alter table public.music_tracks enable row level security;
drop policy if exists "Allow all access to music_tracks" on public.music_tracks;
create policy "Allow all access to music_tracks"
  on public.music_tracks
  for all
  using (true)
  with check (true);

-- 3. Storage bucket for MP3 files (public read/upload/delete)
insert into storage.buckets (id, name, public)
values ('music', 'music', true)
on conflict (id) do nothing;

drop policy if exists "Allow public upload to music" on storage.objects;
create policy "Allow public upload to music"
  on storage.objects for insert
  with check (bucket_id = 'music');

drop policy if exists "Allow public read from music" on storage.objects;
create policy "Allow public read from music"
  on storage.objects for select
  using (bucket_id = 'music');

drop policy if exists "Allow public delete from music" on storage.objects;
create policy "Allow public delete from music"
  on storage.objects for delete
  using (bucket_id = 'music');

-- 4. Grant API access to anon & authenticated roles
grant usage on schema public to anon, authenticated;
grant all privileges on table public.tracker_state to anon, authenticated;
grant all privileges on table public.music_tracks to anon, authenticated;
