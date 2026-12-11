create table if not exists public.songs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  type text not null default 'cancion' check (type in ('himno', 'coro', 'cancion', 'escdominical')),
  key text not null default '',
  bible_reference text not null default '',
  note text not null default '',
  lyrics text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.worship_list (
  song_id uuid primary key references public.songs(id) on delete cascade,
  position integer not null default 0
);

alter table public.songs enable row level security;
alter table public.worship_list enable row level security;

drop policy if exists "Public can read songs" on public.songs;
drop policy if exists "Public can add songs" on public.songs;
drop policy if exists "Public can edit songs" on public.songs;
drop policy if exists "Public can delete songs" on public.songs;
create policy "Public can read songs" on public.songs for select to anon, authenticated using (true);
create policy "Public can add songs" on public.songs for insert to anon, authenticated with check (true);
create policy "Public can edit songs" on public.songs for update to anon, authenticated using (true) with check (true);
create policy "Public can delete songs" on public.songs for delete to anon, authenticated using (true);

drop policy if exists "Public can read worship list" on public.worship_list;
drop policy if exists "Public can add worship list items" on public.worship_list;
drop policy if exists "Public can edit worship list" on public.worship_list;
drop policy if exists "Public can remove worship list items" on public.worship_list;
create policy "Public can read worship list" on public.worship_list for select to anon, authenticated using (true);
create policy "Public can add worship list items" on public.worship_list for insert to anon, authenticated with check (true);
create policy "Public can edit worship list" on public.worship_list for update to anon, authenticated using (true) with check (true);
create policy "Public can remove worship list items" on public.worship_list for delete to anon, authenticated using (true);
