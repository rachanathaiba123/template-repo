---
name: pr-review
description: Use when reviewing a diff, preparing a pull request, or self-reviewing changes for correctness, security, tests, accessibility, and scope.
---

# Pull request review

## Before review

- Confirm the change is one concern, matches the request and has no secrets, `.env*` files, debug logs or dead code.
- Required local checks: `pnpm format:check && pnpm lint && pnpm typecheck && pnpm test:unit`; run `pnpm verify` (includes build) for app changes. Mention checks you could not run (for example Supabase integration or Playwright in environments without Docker).
- Bug fix includes a regression test; behaviour change updates tests and docs.

## Review checklist

- [ ] Correctness: edge cases, error paths, null/empty states and async boundaries handled. No `any`, no unjustified non-null assertions.
- [ ] Validation: external input (body, query, params, env) parsed with Zod; errors do not leak internals.
- [ ] Auth/RLS: server uses `getUser()`; privileged actions verify membership and AAL2; `service_role` stays server-only; policies and grants updated with tests.
- [ ] Supabase migrations: replayable, expand/contract for destructive changes, indexes/RLS checks, generated types updated or CI typegen task noted.
- [ ] Accessibility: semantic landmarks, names, keyboard/focus, contrast; axe tests updated for new routes; no unaudited conformance claims.
- [ ] Privacy/analytics: no new PII flows; inventory and cookie notice match deployed scripts; consent gate exists when needed.
- [ ] Performance: no N+1, indexed filters, bounded list queries.
- [ ] Security headers/CSP: new external origins or inline scripts are reflected in `next.config.ts` and reviewed.
- [ ] Tests meaningful and deterministic; no sleeps or arbitrary retries; fixtures cleaned up.
- [ ] Docs/AGENTS/skills updated when conventions change.

## Output

Order findings by severity (blocker, major, minor) with file:line references and concrete fixes. Distinguish verified failures from questions. If the diff is clean, say what was checked and what was not executed.
