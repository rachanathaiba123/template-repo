# Deployment and service provisioning runbook

Use this runbook to wire a product built from this template to Vercel, Sentry and Supabase. Never commit `.env*` files, print secret values in logs/CI, or expose `SUPABASE_SERVICE_ROLE_KEY` to the browser.

## Vercel

1. Import the GitHub repository into the intended Vercel team/personal scope. Vercel builds on Node.js 26 via `engines.node` in `package.json`.
2. Set environment variables per environment. Preview deployments need only public client values plus any server-only values the deployed feature actually uses:

| Variable                               | Environments          | Notes                                                                        |
| -------------------------------------- | --------------------- | ---------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | Preview, Production   | Hosted Supabase API URL                                                      |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Preview, Production   | Publishable/anon key only                                                    |
| `NEXT_PUBLIC_SENTRY_DSN`               | Preview, Production   | Public DSN; leave unset to keep Sentry disabled                              |
| `NEXT_PUBLIC_SITE_URL`                 | Production (optional) | Canonical https URL; defaults to `http://localhost:3000` when unset          |
| `SUPABASE_SERVICE_ROLE_KEY`            | Server runtimes only  | Add only when a server feature needs it; never expose or use `NEXT_PUBLIC_*` |
| `SENTRY_AUTH_TOKEN`                    | Build only            | Scoped token for source map uploads; never expose to the browser             |
| `SENTRY_ORG`, `SENTRY_PROJECT`         | Build only            | Required with `SENTRY_AUTH_TOKEN` for source map uploads                     |

3. `vercel.json` disables Git deployments from `main` (`git.deploymentEnabled.main: false`) so previews do not silently become a production launch. Pushes to other branches and pull requests still create preview deployments. Remove or change this setting only after legal sign-off, a passing `pnpm launch:check`, and production env/secrets are configured. This is a deployment guardrail, not a replacement for Git branch protection.
4. Vercel classifies the first deployment of any new project as `production`, even when triggered from a non-production branch or an explicit preview target. During preview-only bootstrap, set only Preview env vars (no production secrets), keep Deployment Protection/Vercel Authentication enabled and add no custom domain. Every later deployment from a non-`main` branch is a preview; `vercel.json` keeps future `main` production deployments disabled until launch.
5. Configure any custom domain only when launching; verify DNS/TLS and update `NEXT_PUBLIC_SITE_URL`. Preview/practice environments do not need a custom domain.
6. Verify each preview deployment for `/`, legal pages, `/api/health`, security headers and CSP (see `docs/runbooks/security-headers.md`). Vercel Web Analytics and Speed Insights are cookieless and need no env vars; keep `beforeSend` redaction. Do not enable PostHog before consent gating is approved.

## Sentry

1. Create a Next.js project under the intended Sentry organization. Keep `SENTRY_ORG` and `SENTRY_PROJECT` aligned with the slugs.
2. Set `NEXT_PUBLIC_SENTRY_DSN` in preview/production to enable client and server reporting. Leave it unset locally to skip Sentry initialization.
3. For source maps, create a scoped organization auth token with only the permissions required to upload releases/source maps. Store it as a build-only sensitive variable (`SENTRY_AUTH_TOKEN`). `next.config.ts` enables uploads only when the token, org and project are all present. Rotate any token that appears in logs or chat.
4. Keep the privacy baseline: replay integrations are not loaded, and `dataCollection` blocks user info, cookies, headers, bodies, query strings and local variables. Do not weaken it or send PII without privacy review.
5. After deployment, trigger one non-PII test error from the preview and confirm it arrives. Never use real user data for testing.

## Supabase

1. Use separate hosted projects for dev/staging-preview and production (separate projects preferred in every environment). Match the Postgres major pinned in `supabase/config.jsonc` (currently 17).
2. Remote migrations run only through protected CI/CD with project- and environment-scoped credentials. Never run `supabase db push` or `supabase db reset --remote` from workstation or agent shells.
3. Migration history versions come from migration filename timestamps. If a hosted project was bootstrapped outside CI (for example through API/MCP tooling), align the filename/history before enabling CLI/CI pushes. See `docs/runbooks/database.md`.
4. Before real users: configure custom SMTP, exact redirect URL allowlists, leaked-password protection, CAPTCHA, rate limits, TOTP MFA for admins and AAL2 checks for privileged actions. Confirm every exposed table has RLS and least-privilege grants.
5. Use the publishable key for browser/SSR clients. Keep service-role keys and database URLs server-only. Redirect `supabase start` output and never print `supabase status` key values in CI logs; use the parsing/masking pattern in `.github/workflows/ci.yml`.

## Branch protection and checks

- Require pull requests on `main`, block force pushes/deletions, and make these CI jobs required checks using their exact names from `.github/workflows/ci.yml`: `Quality (format, lint, types, unit tests)`, `Production build`, `Database (migrations, RLS, generated types)` and `E2E and accessibility`.
- GitHub personal accounts on the Free plan cannot enable branch protection or rulesets on private repositories. Make the practice repo public (only with scrubbed history/secrets) or use a paid plan; document any gap instead of bypassing protection on a product repo.
- `.github/workflows/launch-check.yml` stays manual and intentionally failing while legal/compliance placeholders remain.

## Provisioning pitfalls seen in practice

- Fresh CI checkouts fail `tsc` until `next typegen` has produced Next route types; `pnpm typecheck` runs both.
- Local/CI Supabase type generation and `supabase gen types --remote` can differ in formatting and extra metadata. Commit local/CI output and let the `db` job enforce drift.
- `INSERT ... RETURNING` applies SELECT policies before AFTER INSERT triggers create memberships. The starter policy lets creators read their organization; do not weaken the INSERT policy.
- Light `--muted-foreground` in `src/app/globals.css` is `oklch(0.5 0 0)` to keep muted code chips above WCAG AA contrast; recheck contrast if theme tokens change.
- Quote-safe `supabase status -o env` parsing matters: strip surrounding double quotes without leaking values, mask publishable/service-role values, and keep them in the test step only (never `$GITHUB_ENV` or raw logs).
- Hosted Supabase projects with the optional automatic-RLS event trigger include `public.rls_auto_enable()`, a SECURITY DEFINER helper that can raise anon/authenticated advisor warnings. Confirm ownership before changing platform tooling; it is not created by the starter migration.
- Pin `engines.node` to `26.x` rather than `>=26.0.0`: Vercel treats an open-ended engine range as permission to auto-upgrade to future major versions and logs a warning.
- Sentry's bundler plugin deprecated `sourcemaps.disable`; use `sourcemaps.upload` and `sourcemaps.injectDebugIds` booleans (and `telemetry: false` if desired) with `withSentryConfig`.
