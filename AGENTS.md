<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project context

- Next.js 16 App Router starter template (`project-template`), not a live product. It demonstrates a production-minded baseline and a fail-closed launch gate.
- `pnpm verify` must stay green. `pnpm launch:check` intentionally fails in the template until real operator/legal/claims/accessibility inputs replace placeholders. Never fabricate those inputs.
- Local environment notes: Node 26.15.1 + pnpm 12.30.1 are pinned (`.node-version`, `packageManager`). Docker is required for `pnpm db:start`, `pnpm db:reset`, `pnpm test:integration`, `pnpm db:types` and local browser checks; where Docker is unavailable, rely on GitHub Actions. Agent shells must never run `supabase db push` or `supabase db reset --remote` against hosted projects.

## Commands

```bash
pnpm dev                # local dev server
pnpm build              # production build
pnpm format             # prettier --write
pnpm format:check       # prettier --check
pnpm lint               # eslint
pnpm typecheck          # next typegen && tsc --noEmit
pnpm test:unit          # vitest unit/component tests
pnpm test:integration   # Supabase RLS tests (local stack required)
pnpm test:e2e           # Playwright e2e
pnpm test:a11y          # Playwright + axe WCAG A/AA checks
pnpm verify             # format:check + lint + typecheck + test:unit + build
pnpm launch:check       # fail-closed launch readiness gate
pnpm db:new <name>      # supabase migration new <name>
pnpm db:start           # start local Supabase
pnpm db:reset           # replay local migrations + seed
pnpm db:types           # regenerate src/lib/db/types.ts
pnpm db:types:check     # compare generated types with committed types
```

## Rules

### Secrets and environment

- Never read, print, summarize or commit `.env`, `.env.local` or any `.env.*` file. Use `.env.example` for variable names only.
- The browser may receive only `NEXT_PUBLIC_*` values and the Supabase publishable key. `SUPABASE_SERVICE_ROLE_KEY` is server-only: import `src/lib/supabase/admin.ts` only from server code and keep `import "server-only"` in it.
- Never place tokens, keys or PII in logs, errors, analytics, Sentry events, issues or chat.
- Validate env and request boundaries with Zod (`src/lib/env.ts`, `src/lib/env.server.ts`, Route Handlers/Server Actions).

### Database and auth

- `supabase/migrations/*.sql` is the single source of truth for DDL, RLS, grants, functions, triggers and indexes. Never use Drizzle, ad hoc SQL or dashboard edits as a migration source.
- Every exposed table has RLS enabled and policies for intended roles. Test anon, user A, user B, cross-tenant and privileged access; never rely on UI hiding. Roles/tenancy come from `memberships`, not `user_metadata`.
- Server code authenticates with `supabase.auth.getUser()` (or `getClaims()`), never `getSession()` alone. Privileged actions verify AAL2/MFA server-side.
- Index foreign keys and RLS filter/sort columns; wrap `auth.uid()` as `(select auth.uid())` in policies; keep security-definer helpers in `private` with `set search_path = ''` and revoked default execute.
- Use expand/contract migrations for destructive changes. Commit regenerated `src/lib/db/types.ts`; CI fails on drift. If Docker is unavailable locally, download the `generated-db-types` artifact from the `db` CI job.
- Remote migrations only run through protected CI/CD, never agent shells.

### Application and tests

- Prefer Server Components; add `"use client"` only for interactivity. Keep business logic in `features/` or `lib/`, not components. No `any`, no unjustified non-null assertions.
- Create a browser/server/admin Supabase client per request using the existing helpers; never cache a server client across requests.
- A bug fix includes a regression test at the lowest meaningful layer; behaviour changes update tests and docs. Unit/component tests use Vitest + Testing Library + MSW 3 (`onUnhandledFrame: "error"`).
- `tests/a11y/pages.spec.ts` must include new public routes. axe is a safety net, not a substitute for manual keyboard/screen-reader/zoom checks.

### Accessibility, privacy, analytics and launch

- Target WCAG 2.2 AA: semantic landmarks, one `h1`, skip link, visible focus, labeled controls, 24×24px targets, reduced motion, and readable contrast. Never publish a conformance claim before an independent audit; `docs/legal/accessibility.yaml` enforces SLA targets and audit evidence rules. No accessibility overlays.
- Baseline analytics are Vercel Web Analytics + Speed Insights with `beforeSend` redaction. Sentry runs only when `NEXT_PUBLIC_SENTRY_DSN` is set and uses `dataCollection` with replay disabled. Never weaken these or add PII without privacy review.
- PostHog Cloud EU is not installed; enabling it requires a consent gate (CMP), masking, replay restrictions, EU endpoint, and updates to `docs/analytics/inventory.json`, `/cookies` and `/privacy`. Operational kill switches use env/Edge Config, not analytics flags.
- Every public claim belongs in `claims.yaml` with source, owner, legal basis, approver and expiry. Unresolved gaps stay `[SOURCE_NEEDED]` and fail `pnpm launch:check`. Do not fabricate operator details, metrics or audit results.
- CSP/security headers live in `next.config.ts`; read `docs/runbooks/security-headers.md` before changing them. Current inline-script allowance is a documented pre-launch gap, not a pattern to expand.

### Git and review

- Small, focused changes; conventional commits (`feat:`, `fix:`, `chore:`, `docs:`, `test:`). Never push directly to `main`; open a PR with summary, test plan and risk notes. Use the `reviewer`/`security-auditor`/`db-reviewer`/`a11y-auditor` subagents for independent read-only review where available.

## Definition of done

- [ ] Behaviour matches the request; edge cases and error states handled
- [ ] No new lint/type warnings; `pnpm verify` passes (or unrun checks are explicitly reported with reasons)
- [ ] Tests added/updated: unit, integration/RLS for data changes, e2e/a11y for user-flow or route changes
- [ ] RLS/authz verified for data-access changes, including denial cases and AAL2 for privileged actions
- [ ] Migration replayable, indexed and reversible via expand/contract; generated types regenerated or CI artifact noted
- [ ] Accessibility checked automatically and manual keyboard/screen-reader/zoom checks recorded for UI changes
- [ ] No secrets, debug logs or dead code; `.env.example` updated for new variable names only
- [ ] Docs/runbooks/AGENTS updated when conventions change
- [ ] Public surfaces (operator profile, legal pages, claims, accessibility statement, analytics inventory, `security.txt`) remain truthful and `pnpm launch:check` status reported; never claim launch-readiness while placeholders remain
