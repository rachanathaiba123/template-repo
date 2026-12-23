# Analytics and privacy inventory

Baseline deployed with this template:

| Vendor                | Enabled                              | Cookies                            | Consent      | Redaction                                                                                                                                                      |
| --------------------- | ------------------------------------ | ---------------------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Vercel Web Analytics  | yes                                  | no                                 | not required | `beforeSend` strips query/hash and drops sensitive routes                                                                                                      |
| Vercel Speed Insights | yes                                  | no                                 | not required | same `beforeSend` redaction                                                                                                                                    |
| Sentry                | when `NEXT_PUBLIC_SENTRY_DSN` is set | no                                 | not required | replay integrations not loaded; `dataCollection` disables user info, cookies, headers, query params, bodies, stack variables, DB query data, queues, genAI/MCP |
| PostHog Cloud EU      | no (default)                         | yes, only if enabled after consent | required     | CMP gate, mask inputs/text, disable replay on sensitive routes, EU endpoint (`https://eu.i.posthog.com`)                                                       |

## Rules

- Never send PII to analytics or Sentry. Do not weaken `src/lib/observability/sentry-data-collection.ts` or the analytics redaction without privacy review.
- No third-party CMP is needed while only the cookieless Vercel baseline runs. Once cookies, replay, ads, third-party tags or PostHog are introduced, deploy a CMP (Cookiebot default; CookieYes alternative; Axeptio when consent UI is part of the design) and block non-essential scripts until opt-in.
- PostHog Cloud EU (Frankfurt) is the only pre-approved product analytics vendor when genuinely needed; update `inventory.json`, `/cookies`, `/privacy` and `docs/legal/operator.yaml` legal inputs together.
- Operational kill switches belong in env/Edge Config, not analytics flags.
- `analytics.schema.json` describes the inventory format; `src/lib/compliance/launch-check.ts` enforces the baseline, PII ban, consent-gate rules and EU PostHog constraints.

## Update checklist

1. Change code/config (redaction, `beforeSend`, CMP, routes).
2. Update `docs/analytics/inventory.json` (vendor list, enabled, cookies, consent gate, endpoint, data region, redaction).
3. Update `/cookies` and `/privacy` content and any retention/DPA notes in `docs/legal/operator.yaml`.
4. Run `pnpm test:unit` and `pnpm launch:check`; verify no PII appears in vendor payloads (check Sentry/analytics debug output locally or inspect events in the vendor dashboard).
