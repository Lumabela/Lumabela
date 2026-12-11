-- Lumabela Pilot v1.0: Row-Level Security Policies

-- Helper functions (SECURITY DEFINER avoids recursive RLS lookups)
create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.platform_admins where user_id = auth.uid()
  );
$$;

create or replace function public.is_academy_owner(target_academy_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.academies
    where id = target_academy_id and owner_id = auth.uid()
  );
$$;

-- Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.platform_admins enable row level security;
alter table public.plans enable row level security;
alter table public.academies enable row level security;
alter table public.academy_bank_details enable row level security;
alter table public.courses enable row level security;
alter table public.materials enable row level security;
alter table public.enrolments enable row level security;

-- 1. profiles
create policy "profiles_select_self_owner_or_admin"
  on public.profiles for select
  using (
    auth.uid() = id
    or public.is_platform_admin()
    or exists (
      select 1 from public.enrolments e
      join public.academies a on a.id = e.academy_id
      where e.student_id = profiles.id and a.owner_id = auth.uid()
    )
  );

create policy "profiles_insert_self"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "profiles_update_self"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- 2. platform_admins (read own row only; mutations via SQL/migrations only)
create policy "platform_admins_select_self"
  on public.platform_admins for select
  using (auth.uid() = user_id);

-- 3. plans (read active plans; mutations via SQL/migrations only)
create policy "plans_select_active"
  on public.plans for select
  using (is_active = true or public.is_platform_admin());

-- 4. academies
create policy "academies_select_published_owner_or_admin"
  on public.academies for select
  using (
    status = 'published'
    or owner_id = auth.uid()
    or public.is_platform_admin()
  );

create policy "academies_insert_owner"
  on public.academies for insert
  with check (owner_id = auth.uid() and status in ('draft', 'published'));

create policy "academies_update_owner_or_admin"
  on public.academies for update
  using (owner_id = auth.uid() or public.is_platform_admin())
  with check (
    public.is_platform_admin()
    or (owner_id = auth.uid() and status in ('draft', 'published'))
  );

-- 5. academy_bank_details (isolated from public queries)
create policy "bank_details_select_owner_or_pending_student"
  on public.academy_bank_details for select
  using (
    public.is_academy_owner(academy_id)
    or public.is_platform_admin()
    or exists (
      select 1 from public.enrolments e
      where e.academy_id = academy_bank_details.academy_id
        and e.student_id = auth.uid()
        and e.status = 'pending'
    )
  );

create policy "bank_details_insert_owner"
  on public.academy_bank_details for insert
  with check (public.is_academy_owner(academy_id));

create policy "bank_details_update_owner"
  on public.academy_bank_details for update
  using (public.is_academy_owner(academy_id))
  with check (public.is_academy_owner(academy_id));

-- 6. courses
create policy "courses_select_published_owner_or_admin"
  on public.courses for select
  using (
    public.is_academy_owner(academy_id)
    or public.is_platform_admin()
    or (
      status = 'published'
      and exists (
        select 1 from public.academies a
        where a.id = courses.academy_id and a.status = 'published'
      )
    )
  );

create policy "courses_insert_owner"
  on public.courses for insert
  with check (public.is_academy_owner(academy_id));

create policy "courses_update_owner"
  on public.courses for update
  using (public.is_academy_owner(academy_id))
  with check (public.is_academy_owner(academy_id));

create policy "courses_delete_owner"
  on public.courses for delete
  using (public.is_academy_owner(academy_id));

-- 7. materials (never public; only academy owner or active enrolled student)
create policy "materials_select_owner_or_active_student"
  on public.materials for select
  using (
    public.is_academy_owner(academy_id)
    or public.is_platform_admin()
    or exists (
      select 1 from public.enrolments e
      join public.courses c on c.id = e.course_id
      where e.course_id = materials.course_id
        and e.student_id = auth.uid()
        and e.status = 'active'
        and c.status = 'published'
    )
  );

create policy "materials_insert_owner"
  on public.materials for insert
  with check (
    public.is_academy_owner(academy_id)
    and exists (
      select 1 from public.courses c
      where c.id = course_id and c.academy_id = materials.academy_id
    )
  );

create policy "materials_update_owner"
  on public.materials for update
  using (public.is_academy_owner(academy_id))
  with check (public.is_academy_owner(academy_id));

create policy "materials_delete_owner"
  on public.materials for delete
  using (public.is_academy_owner(academy_id));

-- 8. enrolments
create policy "enrolments_select_student_owner_or_admin"
  on public.enrolments for select
  using (
    student_id = auth.uid()
    or public.is_academy_owner(academy_id)
    or public.is_platform_admin()
  );

create policy "enrolments_insert_student"
  on public.enrolments for insert
  with check (
    student_id = auth.uid()
    and exists (
      select 1 from public.courses c
      join public.academies a on a.id = c.academy_id
      where c.id = course_id
        and c.academy_id = enrolments.academy_id
        and c.status = 'published'
        and a.status = 'published'
        and (
          (c.price_minor = 0 and enrolments.status = 'active')
          or (c.price_minor > 0 and enrolments.status = 'pending')
        )
    )
  );

create policy "enrolments_update_owner"
  on public.enrolments for update
  using (public.is_academy_owner(academy_id))
  with check (public.is_academy_owner(academy_id));

create policy "enrolments_update_student_pending_only"
  on public.enrolments for update
  using (student_id = auth.uid() and status in ('pending', 'rejected'))
  with check (student_id = auth.uid() and status = 'pending');
