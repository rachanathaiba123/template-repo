---
description: Run the fail-closed launch readiness gate and explain every missing legal, claims, accessibility, analytics or security input.
---

Run the launch readiness gate:

1. Execute `pnpm launch:check` and capture the full output.
2. Summarize each failing check by area:
   - operator profile (`docs/legal/operator.yaml`);
   - claims register (`claims.yaml`);
   - accessibility statement (`docs/legal/accessibility.yaml`, `/accessibility`);
   - analytics inventory/schema (`docs/analytics/inventory.json`, `analytics.schema.json`, `/cookies`, `/privacy`);
   - `public/.well-known/security.txt`;
   - unresolved `[SOURCE_NEEDED]`, `[UNVERIFIED_INPUT]` placeholders and draft labels in legal pages.
3. List the exact real inputs the user/operator must provide. Never invent legal entity details, addresses, contacts, claims sources, approvers, audit results or conformance. Never mark `conformance_status: audited` without a real independent audit report.
4. For each non-placeholder validation error (expired claims, bad URLs, missing consent gate, SLA numbers), propose the minimal correction to the relevant file.
5. After fixes, rerun `pnpm launch:check` and report pass/fail. Remind the user that technical `pnpm verify` does not replace legal sign-off or manual accessibility review.
