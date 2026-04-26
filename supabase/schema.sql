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
  storage_path text,
  source_type text not null default 'UPLOAD' check (source_type in ('PASTE', 'UPLOAD', 'URL_IMPORT')),
  tags text[] not null default '{}',
  analysis_status text not null default 'pending' check (analysis_status in ('pending', 'ready')),
  analysis_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  analyzed_at timestamptz
);

alter table public.assets add column if not exists image_url text not null default '';
alter table public.assets add column if not exists thumbnail_url text;
alter table public.assets add column if not exists storage_path text;
alter table public.assets add column if not exists source_type text not null default 'UPLOAD';
alter table public.assets add column if not exists tags text[] not null default '{}';
alter table public.assets add column if not exists analysis_status text not null default 'pending';
alter table public.assets add column if not exists analysis_json jsonb not null default '{}'::jsonb;
alter table public.assets add column if not exists analyzed_at timestamptz;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'reference-images',
  'reference-images',
  true,
  10485760,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif']
)
on conflict (id) do nothing;

create table if not exists public.runs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  type text not null check (type in ('keyword', 'image', 'group')),
  asset_ids_json jsonb not null default '[]'::jsonb,
  input_text text,
  output_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.asset_corrections (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references public.assets (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  corrected_analysis_json jsonb not null default '{}'::jsonb,
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.asset_validations (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references public.assets (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  target_tool text not null,
  mode text not null check (mode in ('text_only', 'reference_assisted')),
  prompt_used text not null default '',
  negative_prompt text not null default '',
  generated_image_url text,
  score_breakdown_json jsonb not null default '{}'::jsonb,
  overall_score integer not null default 0 check (overall_score >= 0 and overall_score <= 100),
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists projects_user_id_created_at_idx on public.projects (user_id, created_at desc);
create index if not exists assets_project_id_created_at_idx on public.assets (project_id, created_at desc);
create index if not exists runs_project_id_created_at_idx on public.runs (project_id, created_at desc);
create index if not exists asset_corrections_asset_id_created_at_idx on public.asset_corrections (asset_id, created_at desc);
create index if not exists asset_validations_asset_id_created_at_idx on public.asset_validations (asset_id, created_at desc);

alter table public.projects enable row level security;
alter table public.assets enable row level security;
alter table public.runs enable row level security;
alter table public.asset_corrections enable row level security;
alter table public.asset_validations enable row level security;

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

drop policy if exists "users can read own asset corrections" on public.asset_corrections;
create policy "users can read own asset corrections"
on public.asset_corrections
for select
to authenticated
using (
  exists (
    select 1
    from public.projects
    where projects.id = asset_corrections.project_id
      and projects.user_id = (select auth.uid())
  )
);

drop policy if exists "users can insert own asset corrections" on public.asset_corrections;
create policy "users can insert own asset corrections"
on public.asset_corrections
for insert
to authenticated
with check (
  exists (
    select 1
    from public.projects
    where projects.id = asset_corrections.project_id
      and projects.user_id = (select auth.uid())
  )
);

drop policy if exists "users can read own asset validations" on public.asset_validations;
create policy "users can read own asset validations"
on public.asset_validations
for select
to authenticated
using (
  exists (
    select 1
    from public.projects
    where projects.id = asset_validations.project_id
      and projects.user_id = (select auth.uid())
  )
);

drop policy if exists "users can insert own asset validations" on public.asset_validations;
create policy "users can insert own asset validations"
on public.asset_validations
for insert
to authenticated
with check (
  exists (
    select 1
    from public.projects
    where projects.id = asset_validations.project_id
      and projects.user_id = (select auth.uid())
  )
);

drop policy if exists "authenticated users can upload own reference images" on storage.objects;
create policy "authenticated users can upload own reference images"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'reference-images'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "authenticated users can update own reference images" on storage.objects;
create policy "authenticated users can update own reference images"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'reference-images'
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'reference-images'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "authenticated users can delete own reference images" on storage.objects;
create policy "authenticated users can delete own reference images"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'reference-images'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
