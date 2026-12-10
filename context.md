# Lumabela — Pilot v1.0 Context & Agreed Decisions

> **Source of truth:** `Lumabela_Product_Blueprint_Condensed.pdf` (Pilot Version 1.0)  
> **Positioning:** The Shopify for Educators — multi-tenant platform for independent tutors in Nigeria to run their own branded online academies.

---

## 1. Team & Ownership
- **Charles (Frontend):** React + TypeScript + Vite (Vercel) — public academy pages, educator workspace, student portal, mobile-first UI.
- **Goodness (Backend):** Python + FastAPI (Render / Railway) — Supabase schema, migrations, RLS policies, auth/permissions, file access security, API contracts.
- **Solomon (Full-stack):** End-to-end vertical slices across frontend and backend, integration, and testing.

---

## 2. Repository & Tech Stack
- **Repository:** Monorepo (`frontend/`, `backend/`, `supabase/`).
- **Frontend:** React + TypeScript + Vite (Vercel).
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
- **Educator setup:** Academies store `bank_name`, `account_number`, and `account_name`. Publishing a paid course is blocked unless bank details are configured.
- **Privacy:** Bank details are **never** exposed on unauthenticated public pages—only shown to signed-in students who initiate enrolment for a paid course.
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

## 5. Open / Deferred Items (Do Not Hardcode Yet)
- Educator subscription pricing, billing intervals, and exact free-plan course/student limits.
- Whether Lumabela will charge a transaction-related service fee in future releases.
- Payment-provider selection (deferred until commercial model is settled).

---

## 6. Immediate Next Steps
1. Design the 6-table PostgreSQL schema (`users`/`profiles`, `academies`, `courses`, `materials`, `enrolments`, `plans`) and RLS policy matrix.
2. Scaffold the monorepo (`frontend/`, `backend/`, `supabase/migrations/`).
3. Build and test the two-tenant isolation boundary before shipping feature slices.
