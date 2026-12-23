# Launch checklist

This template ships with `pnpm verify` green and `pnpm launch:check` intentionally **failing** because legal/operator/claims/accessibility/security inputs are placeholders. Do not mark a product launch-ready until every applicable item below has a named owner and evidence.

## 1. Technical verification

- [ ] `pnpm install --frozen-lockfile`
- [ ] `pnpm verify` passes (format, lint, typecheck, unit tests, production build)
- [ ] CI is green on the release PR, including `db` (migrations replay, RLS integration tests, generated-type drift) and `e2e-a11y` jobs
- [ ] `src/lib/db/types.ts` matches the generated artifact from the migrated database
- [ ] `pnpm test:integration`, `pnpm test:e2e` and `pnpm test:a11y` pass (locally where possible and in CI)
- [ ] Branch protection requires the CI checks; no direct pushes to `main` (GitHub Free cannot protect private personal repos; use a public repo or paid plan)
- [ ] Vercel preview deployment verified: home, legal pages, `/api/health`, auth flow, error page; `main` production deployments remain disabled until launch sign-off
- [ ] Sentry receives a non-PII test error from the preview release (no replay, no default PII)
- [ ] Vercel Web Analytics + Speed Insights load on the deployed domain and `/account`, `/billing`, `/api` etc. are excluded; no PII in payloads
- [ ] `docs/runbooks/security-headers.md` CSP gaps resolved or explicitly accepted with an expiry; headers verified on the deployed domain

## 2. Supabase and auth

- [ ] Dev, staging/preview and production projects are separate; `supabase/config.jsonc` Postgres major version matches hosted
- [ ] Remote migrations deployed via protected CI/CD only; production backups/PITR enabled and a restore rehearsed
- [ ] Auth: custom SMTP, exact redirect URL allowlist, leaked-password protection, CAPTCHA, rate limits enabled
- [ ] MFA/TOTP required for administrators and AAL2 verified server-side for privileged actions
- [ ] RLS enabled on every exposed table; policies and grants least privilege; integration tests cover anon/user A/user B/cross-tenant/privileged denials
- [ ] Roles and tenancy come from membership tables, not `user_metadata` or client-supplied tenant IDs
- [ ] `SUPABASE_SERVICE_ROLE_KEY` exists only in server environments; browser bundle contains only `NEXT_PUBLIC_*` values

## 3. Legal, privacy and claims (`pnpm launch:check`)

- [ ] `docs/legal/operator.yaml` completed with real legal entity, addresses, registration/VAT details, representative, contacts, retention, DPA approach, EAA scope and legal sign-off (no placeholders)
- [ ] `/privacy`, `/terms`, `/cookies`, `/accessibility` finalised by counsel: all `[SOURCE_NEEDED]` placeholders removed, draft labels/banner removed from pages and `src/components/legal-page.tsx`
- [ ] `claims.yaml` contains every public claim with primary https source, retrieval date, owner, legal basis, approver and future expiry; example claim removed
- [ ] Cookie notice tables and retention text match `docs/analytics/inventory.json` and deployed scripts
- [ ] If PostHog Cloud EU or any cookie/tracking vendor is enabled: consent-management platform live, non-essential scripts blocked before opt-in, masking and replay restrictions verified, inventory updated; otherwise remains disabled
- [ ] `public/.well-known/security.txt` has real `Contact`, `Policy`/`Canonical`, and future `Expires` (≤366 days) values; renewal reminder scheduled
- [ ] `pnpm launch:check` passes and the manual `launch-check` workflow has been run for the release candidate

## 4. Accessibility (WCAG 2.2 AA target)

- [ ] `docs/legal/accessibility.yaml` has real feedback channel, review date, SLA targets (acknowledge within 2 business days, substantive response within 10 business days), `uses_overlay: false`, and a truthful conformance status
- [ ] No conformance claim ("WCAG compliant", "AA compliant") is published before an independent audit; `audited` status includes audit date, auditor and report URL
- [ ] Automated axe checks cover all public routes (`pnpm test:a11y`)
- [ ] Manual checks recorded in the PR/release: keyboard-only navigation and visible focus, skip link, screen-reader names/roles/reading order, 200%/400% zoom reflow, 24×24px target sizes, contrast, reduced motion, error identification/recovery
- [ ] `/accessibility` statement matches the actual feedback channel, known limitations, alternative access arrangements and enforcement body; no accessibility overlay used

## 5. Operations

- [ ] Incident contacts, severity definitions and escalation path filled from operator details; team knows `docs/runbooks/incident-response.md`
- [ ] Rollback plan documented (Vercel promote previous verified deployment; database changes are expand/contract and fixed forward)
- [ ] Monitoring/alert routing checked; no secrets or personal data in logs, analytics, Sentry or tickets
- [ ] Renewal calendar covers `security.txt` expiry, claim sources and legal page reviews

## Sign-off

| Area                   | Owner | Evidence link | Date |
| ---------------------- | ----- | ------------- | ---- |
| Technical / deployment |       |               |      |
| Database / RLS         |       |               |      |
| Accessibility          |       |               |      |
| Privacy / legal        |       |               |      |
| Operations / incident  |       |               |      |

`pnpm launch:check` is a structural safeguard, not legal advice or an accessibility audit. Sign-off still requires qualified counsel and manual/assistive-technology testing.
