---
name: api-contract
description: Use when adding or changing Route Handlers, Server Actions, request/response schemas, validation at boundaries, or client fetch helpers.
---

# API and Server Action contracts

## Defaults

- Server Actions and Route Handlers are the API layer unless a separate service is justified.
- Validate every external boundary with Zod: request JSON, form data, query params, route params, headers that affect behavior, and environment variables. Do not reuse client-side validation as the only check.
- Share schemas between server and client through a module that has no server-only imports. Keep secrets and database clients in separate server-only modules.
- Return typed, minimal JSON. Do not forward raw Supabase, auth, SMTP or stack errors to clients; log details server-side without tokens or PII.

## Route Handler pattern

```ts
export async function GET() {
  return Response.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
}
```

For mutations: parse input with `schema.safeParse`, return 400 on validation failure, 401/403 on authz failure, 404 for missing resources, 429 for rate limits and 500 for unexpected errors. Use consistent envelopes so clients can parse errors.

For dynamic authenticated handlers: call `await connection()` or use request data so Next.js does not treat the route as static (`cacheComponents: true` is enabled in this project). Keep public GETs cacheable only when they are truly user-independent.

## Server Actions

- Begin with `"use server"` in a server-only module.
- Re-authenticate inside the action with `supabase.auth.getUser()`; never rely on the calling page's check alone.
- Validate arguments with Zod; resolve org IDs from the session and re-check membership in SQL/RLS.
- Return serializable result objects (`{ ok: true, ... } | { ok: false, error }`), not thrown internal errors.
- Revalidate only the affected paths/tags.

## Client helpers and tests

- Validate responses with Zod before use (see `src/lib/api/health.ts`).
- Unit-test contracts with Vitest + MSW v3 (`setupServer`, `http`, `HttpResponse`, `server.listen({ onUnhandledFrame: "error" })`).
- Add an integration or E2E test when auth, tenancy or database behavior changes.
- Keep API error messages free of secrets, tokens, emails and raw SQL details.
