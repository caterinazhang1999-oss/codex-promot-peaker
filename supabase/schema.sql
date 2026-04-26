create extension if not exists pgcrypto;

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  description text not null default '',
  tags text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.assets (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  title text,
  image_url text not null default '',
  thumbnail_url text,
  source_type text not null default 'UPLOAD' check (source_type in ('PASTE', 'UPLOAD', 'URL_IMPORT')),
  tags text[] not null default '{}',
  analysis_status text not null default 'pending' check (analysis_status in ('pending', 'ready')),
  analysis_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  analyzed_at timestamptz
);

create table if not exists public.runs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  type text not null check (type in ('keyword', 'image', 'group')),
  asset_ids_json jsonb not null default '[]'::jsonb,
  input_text text,
  output_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists projects_user_id_created_at_idx on public.projects (user_id, created_at desc);
create index if not exists assets_project_id_created_at_idx on public.assets (project_id, created_at desc);
create index if not exists runs_project_id_created_at_idx on public.runs (project_id, created_at desc);

alter table public.projects enable row level security;
alter table public.assets enable row level security;
alter table public.runs enable row level security;

drop policy if exists "users can read own projects" on public.projects;
create policy "users can read own projects"
on public.projects
for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "users can insert own projects" on public.projects;
create policy "users can insert own projects"
on public.projects
for insert
to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists "users can update own projects" on public.projects;
create policy "users can update own projects"
on public.projects
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "users can delete own projects" on public.projects;
create policy "users can delete own projects"
on public.projects
for delete
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "users can read own assets" on public.assets;
create policy "users can read own assets"
on public.assets
for select
to authenticated
using (
  exists (
    select 1
    from public.projects
    where projects.id = assets.project_id
      and projects.user_id = (select auth.uid())
  )
);

drop policy if exists "users can insert own assets" on public.assets;
create policy "users can insert own assets"
on public.assets
for insert
to authenticated
with check (
  exists (
    select 1
    from public.projects
    where projects.id = assets.project_id
      and projects.user_id = (select auth.uid())
  )
);

drop policy if exists "users can update own assets" on public.assets;
create policy "users can update own assets"
on public.assets
for update
to authenticated
using (
  exists (
    select 1
    from public.projects
    where projects.id = assets.project_id
      and projects.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1
    from public.projects
    where projects.id = assets.project_id
      and projects.user_id = (select auth.uid())
  )
);

drop policy if exists "users can delete own assets" on public.assets;
create policy "users can delete own assets"
on public.assets
for delete
to authenticated
using (
  exists (
    select 1
    from public.projects
    where projects.id = assets.project_id
      and projects.user_id = (select auth.uid())
  )
);

drop policy if exists "users can read own runs" on public.runs;
create policy "users can read own runs"
on public.runs
for select
to authenticated
using (
  exists (
    select 1
    from public.projects
    where projects.id = runs.project_id
      and projects.user_id = (select auth.uid())
  )
);

drop policy if exists "users can insert own runs" on public.runs;
create policy "users can insert own runs"
on public.runs
for insert
to authenticated
with check (
  exists (
    select 1
    from public.projects
    where projects.id = runs.project_id
      and projects.user_id = (select auth.uid())
  )
);

drop policy if exists "users can update own runs" on public.runs;
create policy "users can update own runs"
on public.runs
for update
to authenticated
using (
  exists (
    select 1
    from public.projects
    where projects.id = runs.project_id
      and projects.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1
    from public.projects
    where projects.id = runs.project_id
      and projects.user_id = (select auth.uid())
  )
);

drop policy if exists "users can delete own runs" on public.runs;
create policy "users can delete own runs"
on public.runs
for delete
to authenticated
using (
  exists (
    select 1
    from public.projects
    where projects.id = runs.project_id
      and projects.user_id = (select auth.uid())
  )
);
