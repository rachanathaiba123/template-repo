---
name: incident-triage
description: Use when investigating a production outage, elevated errors, security concern, performance regression, or when the /triage command is invoked.
---

# Incident triage

## First 5 minutes

1. Classify impact and severity: user-facing outage/data loss/security (SEV1-2) vs degraded feature (SEV3) vs minor (SEV4). Start communication early for SEV1-2.
2. Stabilize before diagnosing: check recent deployments and consider Vercel rollback; disable risky features via env/Edge Config/feature flags; avoid destructive DB actions.
3. Gather evidence concurrently: Sentry issues/events (release, environment), Vercel runtime errors/logs, Speed Insights/Web Analytics trends, Supabase project health/logs and recent migrations.
4. Write a short timeline: detection time, symptoms, affected routes, suspected change window, current mitigation and next update time.

## Where to look

- Sentry: filter by release/environment; inspect stack traces, breadcrumbs and request context. Remember PII is intentionally disabled, so do not relax data collection to debug; reproduce locally or use non-PII diagnostic IDs.
- Vercel: failed deployments/build logs, function errors/logs, traffic spikes, environment variable changes.
- Supabase: database health, connection limits, slow queries, auth errors, rate limits, recent migration history. Use read-only queries against the designated dev/staging project; production access follows the project's incident policy.
- Browser/CI: failing smoke tests, CSP violations (check `Content-Security-Policy`), missing env vars.

## Remediation and follow-up

- Confirm mitigation with concrete signals (error rate down, health checks green, auth restored).
- Roll back only the suspected change; if DB migration caused it, fix forward with a reviewed migration.
- Record root cause, contributing factors, what detection missed, and action items with owners/dates. Update runbooks and tests. A bug fix needs a regression test.
- Security incidents: preserve evidence, rotate exposed credentials immediately, notify the designated security contact and follow legal/privacy breach timelines; do not paste secrets in chat or tickets.
