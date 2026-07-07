# forvado-app-ui

Vite + React frontend for Forvado (football tournament tracker). Pairs with the Express API in `forvado-app-backend`.

## Stack

React 19, TypeScript, Vite, MUI v7 (+ `@mui/icons-material`), SCSS Modules, TanStack Query + Axios, React Router v7, Supabase Auth/Realtime (client SDK), react-hook-form + Zod.

## Setup

```bash
pnpm install
cp .env.example .env.local   # fill in Supabase + API URL values
pnpm dev                     # http://localhost:5173
```

Requires the backend running at `VITE_API_URL` (see `../forvado-app-backend`).

## Environment variables

| Var | Description |
|---|---|
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase anon/publishable key |
| `VITE_API_URL` | Base URL of the Express API (e.g. `http://localhost:4000`) |

## Auth flow

Supabase JS SDK handles Google OAuth entirely client-side (`detectSessionInUrl`). The access token is attached as a `Authorization: Bearer` header to every API request (see `src/lib/axios.ts`). There is no server-rendered session — route protection is handled client-side in `src/layouts/ProtectedLayout.tsx` / `RoleGate.tsx`.

## Structure

- `src/pages/` — one folder per route, matching `src/router.tsx`
- `src/components/` — feature components, organized by domain (teams/tournaments/matches/notifications/admin/...)
- `src/hooks/queries/` — TanStack Query hooks per domain, calling the Express API via `src/lib/axios.ts`
- `src/hooks/auth/useAuth.tsx` — Supabase session + backend profile, exposed via context
- `src/theme/` — MUI theme + SCSS design tokens (ported from the original Next.js app's CSS variables)
- `src/layouts/` — route guards and shared chrome (dashboard nav, auth gate, role gate)

## Commands

```bash
pnpm dev          # dev server
pnpm build        # typecheck + production build
pnpm lint         # eslint
pnpm format       # prettier
pnpm test:e2e     # Playwright (boots this app + the backend)
```
