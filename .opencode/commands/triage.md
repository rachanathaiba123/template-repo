---
description: Triage an incident or error report, stabilize impact and produce a timeline with evidence and next steps.
---

Triage this incident: $ARGUMENTS

Load the `incident-triage` skill and follow it:

1. State the likely severity and impact, and what is still unknown.
2. Recommend the fastest safe stabilization step first (Vercel rollback of the last verified deployment, feature disable via env/Edge Config, or traffic mitigation). Never suggest destructive database actions or deleting production data.
3. Gather evidence with the available tools:
   - Sentry: issues/events filtered by release/environment, stack traces and breadcrumbs (do not weaken PII settings);
   - Vercel: failed deployments, runtime errors/logs, analytics/performance anomalies;
   - Supabase: project health/logs and recent migrations via read-only tooling;
   - repository: recent diff/commits around the suspected change window.
4. Distinguish verified facts from hypotheses. Do not paste secrets or PII into the report.
5. Output a timeline, suspected causes ranked by evidence, verification steps, rollback/forward-fix plan, communication update, and follow-up actions with owners.
