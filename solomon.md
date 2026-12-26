# Solomon — Full-Stack Integration Source of Truth

> Owner: Solomon
> Area: End-to-end workflows, frontend-backend integration, testing
> Project: Lumabela
> Status: Living decision log

---

## 1. Purpose and authority

This file records the decisions, contracts, and test results for
work that crosses frontend and backend boundaries.

- Charles owns frontend decisions in `Charles.md`.
- Goodness owns backend, database, and security decisions in `goodness.md`.
- I own making sure a complete user workflow works across both.
- If frontend and backend disagree on a contract, I record the
  mismatch here and coordinate the fix. I do not silently change
  either side's contract.

## 2. My responsibility

- Connect frontend screens to real backend API endpoints.
- Verify request/response shapes match between `frontend/lib/api.ts`,
  `frontend/types/index.ts`, and `backend/app/schemas.py`.
- Test complete vertical slices, not isolated pages.
- Test academy isolation and private material access.
- Report integration bugs with exact steps to reproduce.
- Keep mock/frontend-only behaviour clearly identified until it
  is connected to real persisted data.

I do not unilaterally redefine UI design (Charles) or database
schema, RLS, or security rules (Goodness).

## 3. Actual repository baseline

Observed in the cloned monorepo:

- Frontend: Next.js + TypeScript + Tailwind (`frontend/`)
  Note: blueprint/goodness.md mention Vite. The repo is Next.js.
  I follow the repo unless the team decides otherwise.
- Backend: Python + FastAPI (`backend/app/`)
  Routers: academies, courses, enrolments, materials
- Database/Auth/Storage: Supabase (`supabase/migrations/`)
  0001 initial schema, 0002 RLS policies, 0003 storage and seed
- My main connection points:
  `frontend/lib/api.ts`, `frontend/lib/supabase.ts`,
  `frontend/types/index.ts`, `backend/app/main.py`,
  `backend/app/schemas.py`

## 4. Core workflows I must keep working

### Educator slice
1. Register / sign in
2. Create academy (unique slug, reserved slugs blocked)
3. Add bank details before publishing a paid course
4. Create course, set price_minor (0 = free, never float money)
5. Upload material (max 25MB, no direct video upload)
   or attach external link (【entity-Zoom¦canonical_name=Zoom】 / Meet / unlisted YouTube)
6. Publish academy and course, share public link
7. View enrolments, approve or reject paid enrolments

### Student slice
1. Open public academy link: /academy/[slug]
2. View published courses only
3. Register / sign in
4. Free course: enrolment becomes active immediately
5. Paid course: enrolment becomes pending, student sees bank
   details + amount + reference code (e.g. LUM-XXXX),
   educator approves to active or rejects
6. Access materials only when enrolment is active

### Security slice (must never break)
- Academy A cannot access Academy B private courses, materials,
  enrolments, student info, or bank details
- Changing an ID in the URL/API must not bypass isolation
- Non-enrolled and pending students cannot access private materials
- Students can never set their own enrolment to active
- Bank details never appear on public academy queries
- Private files only via short-lived signed URLs after
  backend verifies active enrolment or ownership

## 5. Integration rules

- Frontend sends Supabase JWT as Authorization: Bearer <jwt>
- FastAPI validates JWT and business rules, forwards JWT to
  Supabase so RLS stays enforced
- service_role is server-only, never in frontend code or .env
  exposed to the browser
- Do not invent endpoints, fields, or response shapes.
  Confirm contract with Goodness, record it here.
- Handle loading, empty, error, unauthorised, and success
  states on every connected screen (per Charles.md)
- Never show fake success. Success means backend persisted it.

## 6. Definition of done for my work

- [ ] Full workflow tested end-to-end, not just one page
- [ ] Frontend types match backend schemas
- [ ] Error states tested (wrong slug, duplicate enrolment,
      pending access, other academy's ID)
- [ ] Mobile width checked for the workflow
- [ ] No secrets committed
- [ ] Result recorded in the log below with date and status

## 7. Status labels

- DECIDED / PROPOSED / IMPLEMENTED / BLOCKED / SUPERSEDED
- IMPLEMENTED means tested working end-to-end, not just coded.

## 8. Decision / integration log

Append new entries at the top. Include date, workflow,
what was tested, result, and status.

### 2026-12-27 — Academy creation recovery slice
- Status: PROPOSED (code complete, real test pending backend keys)
- Gap found: POST /academies was only called from /get-started.
  If Supabase email confirmation is on, signup returns no session,
  academy name/slug are lost, and user is sent to /sign-in.
  Studio empty state then linked back to /get-started signup form,
  so a signed-in educator with no academy was stuck in a circle.
  Same stuck state if backend failed during signup.
- Fix: frontend/app/(educator)/studio/academy/page.tsx empty state
  now shows a real create form (name + slug, same validation as
  get-started) calling existing POST /academies, then refresh().
  Store already maps GET /academies/me 404 to academy=null, so
  page switches to academy settings after creation.
- Verified: frontend typecheck passes.
- Not yet verified: real creation with live Supabase session and
  backend running with service role key + JWT secret from Goodness.
- Also consolidated to one working copy: ~/Lumabela.
  Removed salty-finch worktree, copied env files, reinstalled
  frontend (npm ci) and backend (.venv, pytest 7/7).

### 2026-12-21 — Student material access slice
- Status: PROPOSED (code complete, real download test pending Supabase keys)
- Gap found: backend had GET /courses/{id}/materials and
  GET /materials/{id}/download-url, but student portal never called
  them. Approved students could not access any materials.
  Student page also showed raw course_id UUID instead of title.
- Added frontend/components/student-portal/course-materials.tsx:
  active enrolment loads materials, file opens via signed_url,
  link opens external_url, pending/rejected show status message
  with no materials request. Loading/empty/error states included.
- Wired into frontend/app/(student)/learn/courses/page.tsx (2 lines).
- Backend GET /enrolments/me now joins courses(title, slug,
  academies(name, slug)) so student sees course + academy name.
  Frontend Enrolment type updated with optional courses field.
- Verified: frontend typecheck passes, backend pytest 7/7.
- Not yet verified: real signed URL download with live Supabase
  and a real active enrolment. Do not mark IMPLEMENTED until then.

### 2026-12-21 — Local setup and first integration baseline
- Status: IMPLEMENTED
- Environment: Ubuntu, Node v22.24.0, npm 10.9.9, Python 3.14.4, Zed
- Frontend: npm ci done, typecheck passes, homepage loads on localhost:3000
- Backend: venv created, packages installed, /health returns {"status":"ok"}
- Tests: backend pytest 7/7 passed, including cross-tenant denial
- Fix 1: frontend/app/(marketing)/page.tsx used undefined `index`
  in .map(); added index parameter. Homepage was crashing.
- Fix 2: CORS ALLOWED_ORIGINS was http://localhost:5173 (old Vite
  port). Changed to http://localhost:3000 (Next.js) in
  backend/.env.example and backend/app/config.py default.
  Verified access-control-allow-origin: http://localhost:3000
- Fix 3: Added backend/pytest.ini (pythonpath = .) so pytest runs
  without manual PYTHONPATH=. prefix.
- Blocked: Real Supabase keys pending from team. Local .env files
  use placeholders and are git-ignored.
- Next: Connect real Supabase, test educator -> student slice,
  check unused GET /materials/{id}/download-url in student portal.

### 2026-12-19 — Solomon integration source of truth created
- Status: DECIDED
- Decision: Maintain this file as the integration record
  between Charles.md (frontend) and goodness.md (backend).
- Impact: Contract mismatches and end-to-end test results
  are recorded here.

## 9. Open items I am tracking

| Item | Status | Owner to confirm |
|---|---|---|
| Exact API contracts (paths, payloads, errors) | BLOCKED | Goodness |
| Frontend is Next.js vs Vite in docs | PROPOSED | Team |
| Educator subscription pricing / plan limits | Deferred | Team |
| Transaction fee / payment provider | Deferred | Team |

## 10. Current task

- [x] Clone repo, set up in Zed on Ubuntu
- [x] Create Solomon.md
- [x] Inspect frontend/lib/api.ts vs backend routers — contracts match
- [x] Run frontend locally
- [x] Run backend locally
- [ ] Test first end-to-end slice (waiting for real Supabase keys)

---
**This document belongs to Solomon's full-stack integration work.**
