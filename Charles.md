# Charles — Frontend Source of Truth

> Owner: Charles Hyellafiya Jeremiah  
> Area: Frontend, UI/UX, client-side architecture, responsive experience  
> Project: Lumabela  
> Status: Living decision log

---

## 1. Purpose and authority

This file records the decisions, standards, assumptions, and implementation notes that Charles owns for the Lumabela frontend.

- This is Charles's independent frontend source of truth.
- This file governs frontend implementation decisions made by Charles. Where a decision crosses frontend and backend boundaries, record the frontend requirement here and coordinate the contract with the relevant owner.
- If a decision changes, add a dated entry to the decision log. Do not silently erase important history.
- A recorded decision is not proof that a feature is implemented. Use the implementation status labels in this document.

## 2. Product understanding


The product direction is **Shopify for educators**: give educators the tools to create and operate their own branded online academies, publish courses, manage learners, and run their education business from one platform.

The experience should reduce the need to stitch together separate tools for academy websites, course delivery, learner administration, communication, payments, and learning operations.

### Primary audiences

- **Educators / academy owners:** create and brand an academy, publish courses, manage enrolments, and operate their learning business.
- **Students / learners:** discover academies, enrol in courses, access learning materials, and manage their learning.
- **Platform administrators:** future operational and support capabilities, subject to an agreed product scope.

### Product principles

1. Educators should feel they are building and running their own academy, not merely filling in a generic course form.
2. Each academy should have a distinct identity and public-facing presence.
3. The experience should be clear to non-technical educators.
4. Learner-facing pages should feel like a real learning destination, not an internal admin panel.
5. Keep the product coherent across public marketing pages, academy storefronts, educator studio, and student learning areas.
6. Build real, integration-ready interfaces. Never imply that a frontend-only interaction has persisted or completed a backend operation when it has not.
7. Lumabela is not limited to a single school or institution; the product model must support multiple independent academies.

## 3. My responsibility

Charles is the frontend lead and owns:

- Frontend architecture and route organisation.
- UI/UX direction and design system.
- Public marketing and product pages.
- Authentication and onboarding screens from the client side.
- Educator Studio and academy-builder experience.
- Public academy storefront and course discovery pages.
- Student learning portal and profile experience.
- Responsive layouts for mobile, tablet, and desktop.
- Reusable components, client-side state, loading, empty, error, and success states.
- Accessibility, frontend performance, visual consistency, and frontend quality checks.
- Integration of frontend screens with backend contracts supplied by the backend owner.

Backend infrastructure, database schema, row-level security, privileged secrets, payment verification, and server-side business rules are not mine to redefine unilaterally. Coordinate those decisions with Goodness.

## 4. Existing repository baseline

The active frontend repository is a Next.js application using TypeScript, React, Tailwind CSS, and reusable UI components.

Observed route areas in the repository:

| Area | Current route / location |
|---|---|
| Marketing home | `app/(marketing)/page.tsx` |
| Product, solutions, pricing | `app/(marketing)/product`, `solutions`, `pricing` |
| Sign in | `app/(auth)/sign-in` |
| Get started | `app/(auth)/get-started` |
| Educator Studio | `app/(educator)/studio` |
| Academy settings | `app/(educator)/studio/academy` |
| Course management | `app/(educator)/studio/courses` |
| Enrolment management | `app/(educator)/studio/enrolments` |
| Student learning | `app/(student)/learn` |
| Student courses and profile | `app/(student)/learn/courses`, `profile` |
| Public academy | `app/academy/[slug]` |
| Public academy course | `app/academy/[slug]/courses/[courseId]` |
| Course checkout | `app/academy/[slug]/checkout/[courseId]` |

Existing shared UI is organised under `components/`; application helpers and client state are under `lib/`; shared types are under `types/`.

### Baseline rules

- Extend the existing repository and route structure before proposing a rewrite.
- Do not replace the project with a new scaffold without an explicit team decision.
- Inspect the current implementation before editing a feature.
- Preserve working routes and existing integrations unless the change explicitly requires otherwise.
- Keep page components focused; extract reusable UI and feature-specific components.
- Do not introduce a second design system or duplicate shared components without a clear reason.

## 5. Frontend experience direction

### Overall visual quality

Lumabela should look and behave like a polished, modern SaaS product for educators. The interface must be purposeful, consistent, and production-minded rather than looking like a generic admin template or a static prototype.

- Use clear hierarchy, intentional spacing, readable typography, and restrained visual decoration.
- Prioritise clarity and usability over excessive gradients, glass effects, animations, or decorative cards.
- Use consistent patterns for navigation, page headers, forms, dialogs, tables, filters, badges, and feedback.
- Avoid unnecessary metadata, development labels, prototype labels, debug text, and placeholder copy in user-facing screens.
- Do not use fake testimonials, fake customer counts, invented ratings, or fabricated institutional claims.
- Use realistic sample content only where the interface needs sample data, and keep it clearly separated from real persisted data.

### Responsive behaviour

- Design mobile-first, then scale up for tablet and desktop.
- On small screens, navigation must remain accessible and content must not overflow horizontally.
- Convert wide tables into responsive cards or controlled horizontal scrolling where appropriate.
- Forms, dialogs, menus, and primary actions must be usable by touch.
- Desktop layouts should use available space without stretching text and forms excessively wide.
- Test key flows at narrow mobile, tablet, and desktop widths.

### Accessibility

- Use semantic HTML and correct heading order.
- Every input must have a visible or programmatic label.
- Ensure keyboard navigation and visible focus states.
- Provide sufficient text contrast.
- Give icon-only controls accessible names.
- Do not communicate status by colour alone.
- Respect reduced-motion preferences.

## 6. Core frontend surfaces

These are the principal experience areas. Their exact feature scope must stay aligned with the agreed product plan and backend capabilities.

### Public marketing site

- Explain the educator-first academy platform clearly.
- Show how educators can create and operate a branded academy.
- Provide clear paths to get started, sign in, explore product capabilities, and review pricing where applicable.
- Keep public copy truthful; do not claim unavailable capabilities are live.

### Authentication and onboarding

- Keep sign-in and account creation straightforward.
- Explain validation errors in plain language.
- Show clear pending, success, and failure feedback.
- Onboarding should collect only information needed for the next step.
- Reflect the actual authentication provider and backend contract; do not simulate successful authentication.

### Educator Studio

- Provide a consistent workspace shell and navigation.
- Make academy setup, branding, course management, and enrolment management discoverable.
- Give each screen a clear page title, purpose, and primary action.
- Include loading, empty, error, and success states.
- Keep academy-level context visible where it helps prevent educators from confusing one academy or workspace with another.

### Academy storefront

- Each academy should have its own public identity and branded presentation.
- Display academy information and published courses using data supplied by the backend.
- Keep public pages responsive, accessible, and shareable.
- Do not expose private educator or learner information.

### Student learning area

- Give learners a clear view of their enrolled learning and course access.
- Make course materials easy to find and use.
- Communicate enrolment and access states clearly.
- Keep learner navigation distinct from educator administration.

### Checkout and enrolment

- Display course and payment information from trusted backend data.
- Clearly distinguish pending, confirmed, rejected, and failed states where supported.
- Never treat a client-side button click or payment reference submission as proof of payment.
- Payment confirmation and enrolment activation must come from verified backend state.

## 7. Frontend integration contract

The frontend consumes backend capabilities; it does not become the security boundary.

- Treat backend responses as the source of persisted truth.
- Validate user input for usability, while relying on the server for authoritative validation and permissions.
- Handle API loading, empty, success, validation-error, unauthorised, and server-error responses.
- Do not hardcode secrets or privileged keys in client code.
- Do not assume a route is protected merely because its navigation link is hidden.
- Do not invent API endpoints, request fields, response shapes, or database columns. Confirm contracts with Goodness before integration.
- Keep API access in shared service/helper modules rather than scattering raw requests through page components.
- Make frontend state recover gracefully after refresh and failed requests.
- Clearly identify any temporary mock data or frontend-only behaviour in code and in this decision log.

## 8. Engineering standards

- Use the existing TypeScript and Next.js conventions.
- Prefer small, reusable, typed components.
- Keep business presentation separate from data-fetching and mutation logic.
- Avoid unnecessary dependencies; explain the value of any new dependency.
- Keep environment variable names consistent with the repository's configuration.
- Never commit credentials, access tokens, private keys, or real user data.
- Do not suppress TypeScript or lint errors merely to make a check pass.
- Use clear component, function, and variable names.
- Remove dead code only when its impact is understood.
- Do not change backend-owned files or configuration without coordination.

## 9. Definition of done for frontend work

A frontend task is complete only when the relevant items below have been checked:

- [ ] The change matches the agreed product behaviour and this source of truth.
- [ ] Existing routes and adjacent workflows still work.
- [ ] Mobile, tablet, and desktop layouts have been considered.
- [ ] Loading, empty, error, and success states are handled where relevant.
- [ ] Forms have labels and useful validation feedback.
- [ ] Keyboard and focus behaviour are usable.
- [ ] No fake success state or misleading product claim was introduced.
- [ ] No secret or private data is exposed in the browser.
- [ ] Type checking passes.
- [ ] Production build passes, or any existing unrelated failure is documented.
- [ ] Screenshots or a preview link are included in the pull request when the UI changes.

## 10. Collaboration boundaries

| Person | Primary area | Frontend collaboration |
|---|---|---|
| Charles | Frontend, UI/UX, client-side architecture | Owns frontend decisions and reviews shared UI consistency. |
| Goodness Akuba | Backend, data, infrastructure, security | Defines backend contracts and reviews security-sensitive integration requirements. |
| Solomon | Full-stack feature delivery | Coordinates complete workflows that span frontend and backend. |

- Do not edit Goodness's `context.md` as part of frontend work.
- Do not assume a frontend decision changes backend architecture.
- Agree on API contracts before building dependent integration behaviour.
- Avoid simultaneous uncoordinated edits to the same files.
- Use branches and pull requests for reviewable changes where the repository workflow allows it.
- Call out cross-team dependencies early.

## 11. Decision status labels

Use these labels when recording work:

- **DECIDED** — agreed direction; use it for new implementation.
- **PROPOSED** — recommendation awaiting agreement.
- **IMPLEMENTED** — present in the codebase and checked.
- **BLOCKED** — cannot proceed until a dependency or decision is resolved.
- **SUPERSEDED** — replaced by a later decision; retain the historical entry.

Do not mark a feature IMPLEMENTED just because its screen exists. The behaviour must work to the extent claimed.

## 12. Decision log

Append new decisions at the top of this section. Include the date, decision, reason, impact, and status. Use the exact date on which the team makes the decision.


### 2026-12-13 — Refresh the public landing page

- **Status:** IMPLEMENTED
- **Decision:** Replace the marketing home page in `frontend/app/(marketing)/page.tsx` with the academy-focused landing-page design transferred from the separate frontend reference repository, adapted to the Lumabela Pilot v1.0 scope.
- **Reason:** Give the public site a clearer, more complete presentation of the educator-first academy product while retaining the existing monorepo, frontend framework, navigation, and backend.
- **Impact:** The page now highlights academy branding, course publishing, course materials, enrolments, and the direct bank-transfer workflow. It does not claim AI, analytics, payment processing, or other deferred capabilities are available.

### 2026-12-12 — Separate frontend source of truth

- **Status:** DECIDED
- **Decision:** Maintain this file as Charles's frontend decision record, separately from Goodness's `context.md`.
- **Reason:** Frontend decisions need a clear owner and must not overwrite backend-owned project decisions.
- **Impact:** Record future frontend architecture, UI/UX, route, accessibility, and implementation decisions here.

### 2026-12-12 — Lumabela product positioning

- **Status:** DECIDED
- **Decision:** Lumabela is an independent product positioned as a Shopify-like platform for educators to create and operate branded online academies.
- **Reason:** The product should provide a connected academy-business experience rather than being framed only as a basic online course or AI tutoring tool.
- **Impact:** Frontend navigation, page hierarchy, public messaging, educator workflows, and student experience should support the academy platform model.

### 2026-12-12 — Preserve the existing frontend project

- **Status:** DECIDED
- **Decision:** Continue from the current `lumabela-frontend` Next.js repository and preserve its existing route and component structure unless a specific, reviewed change requires otherwise.
- **Reason:** The active repository already contains marketing, authentication, educator, student, academy, course, and checkout surfaces.
- **Impact:** Prefer incremental improvements over an unnecessary rewrite.

### 2026-12-12 — Frontend ownership

- **Status:** DECIDED
- **Decision:** Charles owns frontend UI/UX, frontend architecture, responsive experience, and client-side integration.
- **Reason:** Clear ownership reduces conflicting changes and makes review responsibilities explicit.
- **Impact:** Charles records frontend decisions here; backend-owned decisions remain with the backend owner and the shared project record.

## 13. Open decisions and items to confirm

Keep unresolved matters here until the team agrees on them.

| Item | Status | Notes |
|---|---|---|
| Final design tokens and complete visual system | PROPOSED | Audit the current UI, then document approved colours, typography, spacing, radii, and component states. |
| Final navigation and information architecture | PROPOSED | Validate educator, student, and public academy journeys against the agreed MVP scope. |
| Exact backend API contracts | BLOCKED | Confirm endpoint paths, payloads, response types, and error formats with Goodness. |
| Final feature-by-feature MVP scope | PROPOSED | Confirm which existing screens represent live functionality versus future interface work. |
| Browser and device support matrix | PROPOSED | Agree minimum supported browsers and test devices. |

---

## 14. Update instructions for future work

Whenever a frontend decision is made or changed:

1. Check this file before making the change.
2. Confirm whether the decision is frontend-owned or crosses into backend/product ownership.
3. Discuss cross-boundary changes with the relevant owner.
4. Implement only what has been agreed.
5. Add a dated decision-log entry here.
6. Update the relevant status in the open-decisions table.
7. Keep this file consistent with the actual repository. If implementation differs from the decision, record the gap instead of pretending it is complete.

**This document belongs to Charles's frontend work.**
