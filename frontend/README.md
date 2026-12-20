# Lumabela Frontend

Next.js frontend for the Lumabela Pilot v1.0 backend.

## Configuration

Copy `.env.example` to `.env.local` and set:

- `NEXT_PUBLIC_API_URL` - FastAPI base URL
- `NEXT_PUBLIC_SUPABASE_URL` - Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Supabase anonymous key

## Pilot scope

- Supabase authentication
- Authenticated requests to the FastAPI backend using the current Supabase access token
- One academy per educator
- Academy branding and publication
- Course creation and publication
- Private file and external-link course materials
- Free and paid enrolments
- Direct bank-transfer payment references
- Educator approval or rejection of pending enrolments
- Active students can access course materials through RLS-protected API endpoints and short-lived signed file URLs

For production, set `NEXT_PUBLIC_API_URL` to the deployed FastAPI origin and configure the backend's `ALLOWED_ORIGINS` with the exact deployed frontend origin(s). Keep the Supabase service-role key exclusively in the backend environment; it must never be exposed to the frontend.

## Development

```bash
npm install
npm run dev
npm run typecheck
npm run build
```
