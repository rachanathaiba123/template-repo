---
name: release-and-rollback
description: Use when preparing a production deployment, promoting a Vercel preview, planning migration rollout, or rolling back a release.
---

# Release and rollback

## Pre-release

1. `pnpm verify` passes locally/CI; PR checks green; no placeholders or secrets in the diff.
2. `pnpm launch:check` passes for launch-critical releases. It is intentionally fail-closed in the template until operator data, claims, legal pages, accessibility commitments and `security.txt` are complete.
3. Migrations: review expand/contract order. Remote migrations run only through protected CI/CD, never from an agent shell. Back up or verify point-in-time recovery before destructive steps.
4. Env vars: confirm Vercel preview/production scopes and server-only names. Never expose `SUPABASE_SERVICE_ROLE_KEY` as `NEXT_PUBLIC_*`. Sentry source map upload needs `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT` in build env only.
5. Deploy to a Vercel preview first; smoke-test `/`, `/api/health`, auth flow and legal pages. Check Sentry, Web Analytics and Speed Insights are receiving expected data without PII.
6. Document the release/commit, migration IDs, feature flags/kill switches and rollback decision owner.

## Promote

- Promote the verified preview artifact; do not rebuild from an unverified local state.
- Run post-deploy smoke checks and watch error rate, latency, auth failures and database health.
- Use feature flags/environment toggles for risky behaviour; never analytics flags.

## Rollback

- Vercel: promote/rollback to the previous healthy deployment immediately for app regressions. Roll back code first; migrations should be backward compatible (expand/contract) so old code still works.
- Supabase: do not run destructive down-migrations in an incident. Fix forward or disable the feature via flags/RLS until a corrective migration is reviewed.
- Sentry: use release health/issues to confirm the regression is new; note that rollback changes the deployed release.
- Communicate status, impact, mitigation and next update time. Open an incident record and schedule a blameless postmortem.

## Guardrails

- Never push directly to `main`; use PRs and required checks. Emergency changes still require review or an explicit documented break-glass process.
- Never reset or delete production data to "fix" a deployment.
