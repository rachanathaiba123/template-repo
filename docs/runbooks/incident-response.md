# Incident response runbook

This is the starter procedure. Fill contact details, escalation paths and breach-notification timelines from `docs/legal/operator.yaml` and counsel before production launch. Never invent contacts or regulatory deadlines.

## Severity and first actions

| Severity | Examples                                                                                 | First action                                                           |
| -------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| SEV1     | Site unavailable, data loss/corruption, active security incident or credential exposure  | Stabilize traffic/user impact immediately and notify the incident lead |
| SEV2     | Core flow broken for many users, elevated 5xx rate, auth failures, privacy-impacting bug | Roll back or disable the suspect feature, then diagnose                |
| SEV3     | Degraded non-core feature or single-tenant issue                                         | Mitigate and schedule a fix                                            |
| SEV4     | Minor issue or cosmetic defect                                                           | Normal PR flow with a regression test                                  |

1. **Stabilize first.** Check the recent deployments and consider promoting/rolling back to the last verified Vercel deployment. Disable risky behaviour through environment variables, Edge Config or deployment controls — never through analytics feature flags.
2. **Protect people and data.** For suspected credential exposure, rotate the affected keys immediately in the provider and update deployment environment variables. Preserve logs/evidence; never paste secrets, tokens or personal data into chat, tickets or incident notes.
3. **Open an incident timeline.** Record detection time, symptoms, affected routes, suspected change window, mitigation and the next update time in UTC.
4. **Gather evidence in parallel:**
   - **Sentry:** issues/events filtered by release and environment; stack traces, breadcrumbs, request metadata. `sendDefaultPii`/`dataCollection` is intentionally privacy-restrictive — do not weaken it to debug. Use error digests/non-PII request IDs.
   - **Vercel:** failed/promoted deployments, build logs, runtime/function errors, traffic spikes, environment variable changes (names only).
   - **Supabase:** project health, connection/rate limits, auth errors (SMTP, CAPTCHA, redirect URLs), slow queries and recent migrations. Use read-only inspection for dev/staging; production access follows the incident policy and requires break-glass approval.
   - **Analytics:** Vercel Web Analytics / Speed Insights trends for traffic drops or performance regressions; check for CSP/script blocking as a possible symptom.
   - **Repository:** recent commits and PR diffs around the suspected window (`git log`, `git show`, `git diff`).

## Database incidents

- Never reset, truncate or delete production data to "fix" a deployment.
- Application regressions: roll back application code first. Migrations should be backward compatible (expand/contract), so old code keeps working.
- Migration incidents: fix forward with a reviewed corrective migration; use environment/Edge Config flags or RLS/feature gating to disable the affected path. Promote a hotfix through an emergency PR with review; document any break-glass exception.
- Restore only from a verified backup/PITR plan with explicit approval; do not test restores on production data.

## Communication

- SEV1/SEV2: provide an initial status update as soon as impact is understood, then updates at the promised cadence (for example every 30 minutes) even when there is no new information.
- State facts separately from hypotheses. Include affected services, user impact, mitigation status and next update time.
- **Security or personal-data incidents:** follow the organisation's breach process and counsel's notification timelines. Notify the security contact from `docs/legal/operator.yaml` and preserve evidence before remediating beyond containment.

## After mitigation

1. Confirm recovery with concrete signals: error rate, latency, `/api/health`, auth success and smoke tests.
2. Write a blameless postmortem within the agreed window:
   - timeline and impact;
   - root cause and contributing factors;
   - what detection missed and what worked;
   - action items with owners and due dates.
3. Add a regression test for the bug at the lowest meaningful layer (unit, integration/RLS, e2e or a11y).
4. Update runbooks, headers/CSP, RLS policies or monitoring if the incident exposed a gap.
5. Keep the Sentry release and Vercel deployment IDs linked in the postmortem.
