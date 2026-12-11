-- Lumabela Pilot v1.0: Storage Buckets & Pilot Plan Seed

-- Private bucket for course materials (accessed via FastAPI short-lived signed URLs)
insert into storage.buckets (id, name, public)
values ('course-materials', 'course-materials', false)
on conflict (id) do nothing;

-- Public bucket for academy logos
insert into storage.buckets (id, name, public)
values ('academy-logos', 'academy-logos', true)
on conflict (id) do nothing;

-- Seed default pilot plan: 25 MB max file, 1 GB academy storage quota
insert into public.plans (name, storage_limit_bytes, max_file_size_bytes, max_courses, is_active)
values ('pilot_free', 1073741824, 26214400, null, true)
on conflict (name) do nothing;
