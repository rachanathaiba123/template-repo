---
name: analytics-consent
description: Use when adding or changing analytics, cookies, consent, Error monitoring data collection, privacy notices, analytics inventory, or URL redaction.
---

# Analytics, privacy and consent

## Baseline (no CMP required)

- Vercel Web Analytics + Speed Insights: anonymous/cookieless measurement through `src/components/analytics-providers.tsx`.
- `beforeSend` hooks (`src/lib/analytics-redaction.ts`) strip query strings/fragments and drop sensitive paths (`/api`, `/auth`, `/account`, `/billing`, `/checkout`, `/login`, `/register`, `/reset-password`, `/signup`). Extend the pattern when adding sensitive routes.
- Sentry error monitoring is opt-in via `NEXT_PUBLIC_SENTRY_DSN`. Replay integrations are not loaded; sample rates are zero. `src/lib/observability/sentry-data-collection.ts` disables user info, cookies, headers, query params, bodies, stack local variables, DB query data, queues, genAI and MCP content. Do not weaken this without legal/privacy review.
- Never send PII to analytics or Sentry. Do not add user email/name/IDs to event properties or Sentry events.

## When a product needs more

1. Prefer PostHog Cloud EU (Frankfurt, `https://eu.i.posthog.com`) only when behavioural analytics is genuinely required.
2. It is consent-gated: install a CMP (Cookiebot, CookieYes or Axeptio; TCF 2.2 only when ad tech applies), block scripts/cookies/identify before opt-in, and allow withdrawal.
3. Mask all inputs and text; disable session replay on auth, billing, account and other sensitive routes, and never record PII in replay.
4. Update `docs/analytics/inventory.json` **and** the `/cookies` and `/privacy` pages whenever a vendor, cookie, endpoint, consent gate or data flow changes.
5. Track consent state/withdrawal and test that no non-essential script loads before opt-in.

## Compliance files

- `analytics.schema.json`: JSON Schema (draft 2020-12) for the inventory structure.
- `docs/analytics/inventory.json`: actual vendors and status. `pnpm launch:check` requires enabled baseline vendors, forbids PII, requires consent gates for consent-requiring/cookie vendors and restricts PostHog to EU hosts.
- `claims.yaml`: every public claim needs a primary source, owner, legal basis, approver and expiry. Do not invent metrics or customer stories; mark gaps `[SOURCE_NEEDED]`.
- Keep cookie tables in `src/app/cookies/page.tsx` synchronized with the inventory.

## Operational kill switches

Use environment variables/Edge Config/deployment controls, not analytics feature flags, for operational kill switches. Adding any script beyond the baseline requires the CMP and legal review before release.
