-- Lumabela Pilot v1.0: Initial Multi-Tenant Schema
create extension if not exists pgcrypto;

-- Shared updated_at trigger function
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. Profiles (1:1 with auth.users; role is derived from relationships)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Auto-create profile when a user signs up via Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Platform Admins (strictly separate from academy membership)
create table public.platform_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- 3. Plans (quotas & limits, scalable per tier)
create table public.plans (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  storage_limit_bytes bigint not null check (storage_limit_bytes > 0),
  max_file_size_bytes bigint not null check (max_file_size_bytes > 0),
  max_courses integer check (max_courses is null or max_courses > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 4. Academies (tenant boundary; 1 academy per educator in Pilot v1.0)
create table public.academies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.profiles(id) on delete cascade,
  plan_id uuid not null references public.plans(id),
  name text not null,
  slug text not null unique check (
    slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
    and slug not in (
      'admin', 'api', 'studio', 'learn', 'auth',
      'login', 'signup', 'support', 'lumabela', 'www', 'app'
    )
  ),
  description text,
  logo_path text,
  brand_color text check (brand_color is null or brand_color ~ '^#[0-9A-Fa-f]{6}$'),
  status text not null default 'draft' check (status in ('draft', 'published', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_academies_updated_at
  before update on public.academies
  for each row execute function public.set_updated_at();

-- 5. Academy Bank Details (isolated table so public academy queries never leak bank info)
create table public.academy_bank_details (
  academy_id uuid primary key references public.academies(id) on delete cascade,
  bank_name text not null,
  account_number text not null,
  account_name text not null,
  updated_at timestamptz not null default now()
);

create trigger trg_academy_bank_details_updated_at
  before update on public.academy_bank_details
  for each row execute function public.set_updated_at();

-- 6. Courses
create table public.courses (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id) on delete cascade,
  title text not null,
  slug text not null check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description text,
  price_minor integer not null default 0 check (price_minor >= 0),
  currency text not null default 'NGN',
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (academy_id, slug)
);

create index idx_courses_academy_status on public.courses (academy_id, status);

create trigger trg_courses_updated_at
  before update on public.courses
  for each row execute function public.set_updated_at();

-- 7. Materials (uploaded files + scheduled external links)
create table public.materials (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  position integer not null default 0,
  material_type text not null check (material_type in ('file', 'link')),
  storage_path text,
  file_name text,
  mime_type text,
  file_size_bytes bigint check (file_size_bytes is null or file_size_bytes > 0),
  external_url text,
  scheduled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (material_type = 'file' and storage_path is not null and file_size_bytes is not null)
    or (material_type = 'link' and external_url is not null)
  )
);

create index idx_materials_course_pos on public.materials (course_id, position);
create index idx_materials_academy on public.materials (academy_id);

create trigger trg_materials_updated_at
  before update on public.materials
  for each row execute function public.set_updated_at();

-- 8. Enrolments (free = active; paid = pending -> active/rejected)
create table public.enrolments (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'active', 'rejected')),
  payment_reference text,
  payment_claimed_at timestamptz,
  enrolled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (course_id, student_id)
);

create index idx_enrolments_academy_status on public.enrolments (academy_id, status);
create index idx_enrolments_student on public.enrolments (student_id);

create trigger trg_enrolments_updated_at
  before update on public.enrolments
  for each row execute function public.set_updated_at();
