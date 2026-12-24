# Legal inputs before launch

This directory holds the facts that the fail-closed launch gate validates and the draft legal pages depend on. Nothing here is legal advice or a substitute for review by qualified counsel in each target market.

## Required inputs

1. **`docs/legal/operator.yaml`** — real operator details:
   - legal name, trading name, entity type, registration number, VAT ID;
   - registered address, business address and ISO country;
   - authorised representative if required;
   - privacy, security, accessibility and legal contacts, plus DPO status (email/https URL or `Not required: <reason>`);
   - `legal_inputs`: retention periods, DPA/subprocessor approach, EAA scope and legal sign-off record per market.
2. **`claims.yaml`** — every public claim (marketing, performance, security, customer stories, metrics) with:
   - exact public wording;
   - primary `source_url` (https);
   - `retrieved_at` (not in the future);
   - `owner`, `legal_basis`, `approved_by`;
   - `expires_at` (not expired).
     Remove the example entry once real claims exist. Never invent metrics, case studies, review counts or local entity data. Unresolved gaps stay `[SOURCE_NEEDED]` and fail the gate.
3. **`docs/legal/accessibility.yaml`** — feedback channel (email or accessible https form), SLA targets (acknowledge ≤2 business days, substantive response ≤10 business days as service targets), review date, WCAG 2.2 AA target, `uses_overlay: false`. `conformance_status` stays `not_assessed` or `audit_in_progress` until an independent audit exists; `audited` requires audit date, auditor and report URL.
4. **Legal pages** — `src/app/privacy`, `terms`, `cookies`, `accessibility`:
   - replace every `[SOURCE_NEEDED: ...]` placeholder;
   - replace the draft summary/label text (`Template draft`, `not ready for launch`) and update `src/components/legal-page.tsx` so the published page no longer displays a draft banner;
   - keep the cookie table synchronized with `docs/analytics/inventory.json`;
   - publish the accessibility feedback channel and SLA, and do not claim conformance before an audit.
5. **`public/.well-known/security.txt`** — `Contact` (mailto or https), `Expires` (future ISO date-time, ≤366 days ahead), `Policy` and/or `Canonical` https URLs, `Preferred-Languages`. Replace placeholders and refresh before expiry.
6. **`docs/analytics/inventory.json`** — keep every analytics/monitoring vendor, consent requirement, cookie status, endpoint, data region and redaction note aligned with deployed code and `/cookies`. Schema: `analytics.schema.json`.

## Workflow

1. Gather real facts from the operator and counsel. Record DPA/EAA/retention/sign-off details in `operator.yaml`.
2. Fill files and replace draft pages. Do not mark items complete optimistically.
3. Run `pnpm launch:check`. It prints every failing area; resolve all findings.
4. Run `pnpm verify` plus `pnpm launch:check` before launch sign-off. The manual `launch-check` workflow can be triggered in CI after inputs are filled.
5. Keep `claims.yaml` sources unexpired; re-review legal pages and the accessibility statement on a schedule.

## Boundaries

- `pnpm launch:check` is a structural safeguard, not legal advice or an accessibility audit.
- No "WCAG compliant" / conformance claim before independent audit and assistive-technology user testing. Publish an ACR/VPAT only when procurement requires it.
- Keep `[SOURCE_NEEDED]` placeholders rather than converting unknown facts into plausible text.
- Never put secrets, credentials or personal user data in this directory.
- `pnpm verify` does not run `launch:check`; CI keeps technical checks green while the launch gate is tracked separately as a release requirement.
