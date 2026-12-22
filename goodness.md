# Lumabela — Pilot v1.0 Context & Agreed Decisions

> **Source of truth:** `Lumabela_Product_Blueprint_Condensed.pdf` (Pilot Version 1.0)  
> **Positioning:** The Shopify for Educators — multi-tenant platform for independent tutors in Nigeria to run their own branded online academies.

---

## 1. Team & Ownership
- **Charles (Frontend):** Next.js + React + TypeScript (Vercel) — public academy pages, educator workspace, student portal, mobile-first UI.
- **Goodness (Backend):** Python + FastAPI (Render / Railway) — Supabase schema, migrations, RLS policies, auth/permissions, file access security, API contracts.
- **Solomon (Full-stack):** End-to-end vertical slices across frontend and backend, integration, and testing.

---

## 2. Repository & Tech Stack
- **Repository:** Monorepo (`frontend/`, `backend/`, `supabase/`).
- **Frontend:** Next.js + React + TypeScript (Vercel).
- **Backend:** Python + FastAPI, REST + JSON (Render / Railway).
- **Database, Auth & Storage:** Supabase (PostgreSQL with RLS, Supabase Auth, Supabase Storage).
- **Architecture:** Single multi-tenant modular monolith. Every academy-owned record must be traceable to an `academy_id`.

---

## 3. Pilot v1.0 Scope & Boundaries

### Included in Pilot v1.0
- **Four product areas:** Public Academy (`/academies/:slug`), Educator Workspace, Student Portal, Platform Administration (strictly separate from academy membership).
- **Core workflows:** Educator signup/login, academy creation & branding (slug, name, description, optional logo/brand colour), course CRUD & publishing, file/link material management, student signup/enrolment, and mobile-responsive core flows.

### Explicitly Excluded from Pilot v1.0
- Public tutor marketplace, custom live-video conferencing, AI teaching assistant / AI-generated content, in-app text editor, advanced quizzes/grading, advanced analytics, native mobile apps, financial wallets, automated payouts, and payment-provider intermediary processing.

---

## 4. Agreed Product & Technical Decisions

### 4.1 Paid Course Enrolment (Direct Bank Transfer Inside Lumabela)
- Students do **not** pay via WhatsApp, and Lumabela does **not** hold funds or use a payment-provider intermediary in Pilot v1.0.
- **Educator setup:** Bank details (`bank_name`, `account_number`, `account_name`) live in a separate `academy_bank_details` table (`academy_id` PK) rather than on `academies`. Publishing a paid course is blocked unless bank details are configured.
- **Privacy:** Because Postgres RLS is row-level, keeping `academy_bank_details` separate ensures bank details are **never** exposed on public `academies` queries—RLS restricts `SELECT` strictly to the academy owner and signed-in students with a `pending` enrolment for a paid course in that academy.
- **Pricing representation:** Course prices are stored as integer minor units (`price_minor`, e.g., kobo, where `0` = free) plus `currency` (default `'NGN'`). Never use floating-point types for money.
- **State machine (`enrolments`):**
  - Free course: Enrolment is created directly as `active`.
  - Paid course: Student initiates enrolment → `pending` row created with a short unique reference code (e.g., `LUM-XXXX`) → Lumabela displays the educator's bank details, amount, and reference code → Educator verifies the transfer in their bank app and clicks **Approve** (`active`) or **Reject** (`rejected`).
- **Constraints:** `unique(course_id, student_id)` to prevent duplicate requests; students can never transition their own enrolment to `active`. A `rejected` enrolment may transition back to `pending` (with a fresh reference code) if the student re-requests.

### 4.2 Roles, Multi-Tenancy & Academy Slugs
- **Relationship-derived roles:** Do not lock a user profile to a single `'educator' | 'student'` role. Any authenticated user can own an academy (`academies.owner_id = auth.uid()`) and also enrol as a student in another academy (`enrolments.student_id = auth.uid()`). Platform admin privileges live separately and are never granted via ordinary academy membership.
- **Reserved slugs:** `academies.slug` must be lowercase alphanumeric + hyphens and block reserved system words (e.g., `admin`, `api`, `studio`, `learn`, `auth`, `login`, `signup`, `support`, `lumabela`).

### 4.3 Course Materials, Quotas & Live Links
- **File uploads (Option A — Document-first):** Support documents, slides, images, and audio (e.g., PDF, DOCX, PPTX, PNG/JPG, MP3). **No direct video file uploads** in Pilot v1.0.
- **Limits:** **25 MB** max per file; **500 MB–1 GB** storage quota per academy in the pilot.
- **Scalability:** Store `file_size_bytes` on `materials` and `storage_limit_bytes` on `plans` so limits can be raised per plan as the platform grows without schema rewrites.
- **External video/live links:** Educators can attach external URLs (Zoom, Google Meet, unlisted YouTube, etc.) as materials, with an optional `scheduled_at` timestamp for live sessions.

### 4.4 Security, Auth & File Access Pattern
- **Defense-in-depth (JWT-forwarded RLS):**
  - Frontend authenticates with Supabase Auth and sends `Authorization: Bearer <jwt>` to FastAPI.
  - FastAPI validates the JWT and business rules, **and forwards the user's JWT to Supabase** so Postgres RLS remains enforced on every query.
  - `service_role` is restricted strictly to audited server-only actions (e.g., generating signed URLs after FastAPI verifies active enrolment).
- **Private Storage Flow:**
  - Course materials live in a **private** Supabase Storage bucket.
  - **Uploads:** FastAPI checks academy ownership + storage quota → returns a one-time **signed upload URL** → frontend uploads directly to Supabase Storage → FastAPI records `materials` metadata.
  - **Downloads:** FastAPI verifies `enrolments.status = 'active'` (or academy ownership) → returns a **short-lived signed URL** (e.g., 60s).

---

## 5. Agreed Schema Draft (In Progress)
- **`profiles`:** `id` (`uuid`, PK, FK → `auth.users.id`), `full_name`, `avatar_url`, `created_at`, `updated_at`.
- **`platform_admins`:** Separate table (`user_id` PK, FK → `auth.users.id`) for Lumabela platform monitoring & moderation—never stored as a mutable flag on `profiles`.
- **`plans`:** `id` (`uuid`, PK), `name` (unique, e.g. `'pilot_free'`), `storage_limit_bytes` (`bigint`), `max_file_size_bytes` (`bigint`), `max_courses` (`int`, nullable), `is_active` (`boolean`).
- **`academies`:** `id` (`uuid`, PK), `owner_id` (`uuid`, unique in Pilot v1.0 — one academy per educator), `plan_id` (FK → `plans.id`), `name`, `slug` (unique), `description`, `logo_path`, `brand_color`, `status` (`'draft' | 'published' | 'suspended'`), `created_at`, `updated_at`.
- **`academy_bank_details`:** `academy_id` (`uuid`, PK, FK → `academies.id` cascade), `bank_name`, `account_number`, `account_name`, `updated_at`.
- **`courses`:** `id` (`uuid`, PK), `academy_id` (FK → `academies.id` cascade), `title`, `slug` (`unique(academy_id, slug)`), `description`, `price_minor` (`integer >= 0`, `0` = free), `currency` (default `'NGN'`), `status` (`'draft' | 'published' | 'archived'`), `created_at`, `updated_at`.
- **`materials`:** `id` (`uuid`, PK), `academy_id` (FK → `academies.id` cascade), `course_id` (FK → `courses.id` cascade), `title`, `position` (`integer`), `material_type` (`'file' | 'link'`), `storage_path`, `file_name`, `mime_type`, `file_size_bytes` (`bigint`), `external_url`, `scheduled_at` (`timestamptz`), `created_at`, `updated_at`. (Check constraints enforce file fields for `'file'` and `external_url` for `'link'`.)
- **`enrolments`:** `id` (`uuid`, PK), `academy_id` (FK → `academies.id` cascade), `course_id` (FK → `courses.id` cascade), `student_id` (FK → `profiles.id` cascade), `status` (`'pending' | 'active' | 'rejected'`), `payment_reference`, `payment_claimed_at` (`timestamptz`), `enrolled_at` (`timestamptz`), `created_at`, `updated_at`. (`unique(course_id, student_id)`.)

---

## 6. Agreed RLS Policy Matrix (Row-Level Security)
- **`profiles`:** `SELECT` self, academy owner (for their enrolled students), or admin; `INSERT` auth trigger or self; `UPDATE` self; `DELETE` blocked.
- **`platform_admins`:** `SELECT` self (`auth.uid() = user_id`); `INSERT / UPDATE / DELETE` blocked for all JWT users (SQL/migrations only).
- **`plans`:** `SELECT` public/authenticated (`is_active = true`); `INSERT / UPDATE / DELETE` blocked (migrations/admin only).
- **`academies`:** `SELECT` public (`status = 'published'`), owner, or admin; `INSERT` authenticated (`owner_id = auth.uid()`); `UPDATE` owner or admin; `DELETE` blocked.
- **`academy_bank_details`:** `SELECT` academy owner or signed-in student with a `pending` enrolment in that academy; `INSERT / UPDATE` academy owner only; `DELETE` blocked.
- **`courses`:** `SELECT` public (`status = 'published'` & academy published), owner, or admin; `INSERT / UPDATE / DELETE` academy owner only.
- **`materials`:** `SELECT` academy owner or student with `enrolments.status = 'active'` for that `course_id`; `INSERT / UPDATE / DELETE` academy owner only.
- **`enrolments`:** `SELECT` student (`student_id = auth.uid()`) or academy owner; `INSERT` student (`pending` for paid, `active` only if `price_minor = 0`); `UPDATE` student (claim payment / `rejected → pending` only) or academy owner (`pending → active/rejected`); `DELETE` blocked.

---

## 7. Open / Deferred Items (Do Not Hardcode Yet)
- Educator subscription pricing, billing intervals, and exact free-plan course/student limits.
- Whether Lumabela will charge a transaction-related service fee in future releases.
- Payment-provider selection (deferred until commercial model is settled).

---

## 8. Immediate Next Steps (Backend & Database)
1. Scaffold `backend/` (FastAPI) and `supabase/migrations/`.
2. Write the initial Supabase SQL migration, RLS policies, private storage bucket rules, and `pilot_free` plan seed.
3. Build and test the two-tenant isolation boundary before frontend integration.
