---
name: nextjs-supabase-ssr
description: Use when implementing or reviewing Supabase Auth, SSR cookie handling, route protection, or Supabase client setup in the Next.js App Router.
---

# Next.js + Supabase SSR

## Project pattern

- Browser client: `src/lib/supabase/client.ts` (`createBrowserClient`, public URL + publishable key only).
- Server client: `src/lib/supabase/server.ts` (`createServerClient`, `cookies()` from `next/headers`).
- Admin client: `src/lib/supabase/admin.ts` (service-role key, `import "server-only"`). Import only from Server Actions, Route Handlers or server-only modules.
- Session refresh: `src/proxy.ts` (Next.js 16 replaced `middleware.ts` with `proxy.ts`). It calls `supabase.auth.getUser()` and copies refreshed cookies onto the response.
- Env boundary: `src/lib/env.ts` validates public `NEXT_PUBLIC_*` values; `src/lib/env.server.ts` validates server-only secrets. Never add server secrets to `src/lib/env.ts` or anything imported by a Client Component.

## Rules

1. Server code authorizes with `supabase.auth.getUser()` (or `getClaims()` / `getUser()` via the SSR client). Never trust `getSession()` in server code for auth decisions.
2. Keep the `getAll` / `setAll` cookie adapter in every SSR client. In Server Components, catch `setAll` failures and let the proxy refresh the session on the next request.
3. Validate every Server Action, Route Handler, search param and form input with Zod. Return typed, minimal errors; never leak raw database, auth or provider errors to clients.
4. Keep public env vars limited to `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SENTRY_DSN` and optional PostHog public values. Never expose `SUPABASE_SERVICE_ROLE_KEY`.
5. Store roles and tenancy in tables (`organizations`, `memberships`), never in `user_metadata`. Custom access token claims are cache hints, not an authorization boundary.
6. For privileged actions (admin changes, billing, destructive operations), verify MFA/AAL2 server-side using the user's authenticator assurance level; do not rely on UI gating.
7. Use `proxy.ts` for session refresh and cheap redirects only. Do real authorization close to data access and repeat it in the database with RLS.
8. If Supabase env is absent, keep the app buildable and render useful setup errors; do not silently fall back to a fake authenticated user.
9. When adding a new Supabase feature (Auth, Storage, Realtime), update env examples, auth redirect allowlists, RLS/policies and integration tests together.

## Next.js 16 notes

- Read the relevant guide in `node_modules/next/dist/docs/` before changing framework APIs; this version has breaking changes.
- `cookies()`, `headers()` and route params are async.
- The proxy matcher must exclude static assets; do not broaden it without checking cookie refresh and caching behaviour.
- Prefer Server Components; add `"use client"` only for interactivity so Supabase browser clients do not leak into server paths.

## Verification

Run `pnpm typecheck`, `pnpm lint`, `pnpm test:unit`, and integration tests where a Supabase stack is available. Any data-access change also needs RLS evidence (see `rls-security-review`).
