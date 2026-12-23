# ADR 0001: Template baseline decisions

- Status: accepted
- Date: 2026-12-21

## Context

We need a reusable foundation for future websites, apps, marketing and design projects. The baseline must be fast to start, safe by default, observable without collecting personal data, accessible by construction, and gated by tests and a fail-closed launch check.

## Decisions

1. **Next.js 16 App Router + React 19 + TypeScript strict + Tailwind 4 + shadcn/ui (Base UI).** Server Components are the default; client components are limited to interactive pieces. `proxy.ts` replaces `middleware.ts` for Supabase SSR session refresh.
2. **Supabase SQL migrations are the single source of truth.** The starter schema (`organizations`, `memberships`, `notes`) uses RLS on every table, explicit `TO authenticated` policies, `(select auth.uid())`, security-definer helpers in `private` with `search_path = ''`, least-privilege grants and indexes on FKs/RLS filters. Generated types are committed and drift-checked in CI.
3. **Privacy-safe observability.** Sentry initializes only when `NEXT_PUBLIC_SENTRY_DSN` is set, is enabled in production, has session replay integrations absent and sample rates zero, and configures `dataCollection` to disable user info, cookies, headers, bodies, query params, stack variables, DB query data, queues and genAI/MCP content. Vercel Web Analytics + Speed Insights are the cookieless baseline; `beforeSend` hooks strip query/fragment data and drop sensitive routes. PostHog Cloud EU is not installed and is only permitted later with an approved CMP and EU endpoint.
4. **Fail-closed launch gate.** `pnpm verify` stays green for technical checks. `pnpm launch:check` separately validates real operator details, claims sources/expiry, accessibility commitments, analytics inventory/schema and `security.txt`; it intentionally fails on template placeholders and draft legal pages. It never fabricates legal data, and unaudited conformance statements are blocked.
5. **Test layering.** Vitest + Testing Library + MSW 3 (with `onUnhandledFrame: "error"`) for unit/component tests; Supabase integration tests against a local stack for RLS denial cases; Playwright e2e + axe for routes and WCAG A/AA tags. CI runs quality, build, database and browser jobs separately.
6. **Security headers baseline with documented gaps.** `next.config.ts` sets CSP, COOP, Permissions-Policy, Referrer-Policy, nosniff and frame protections. CSP still allows inline scripts/styles for static pages; nonce/hash hardening is documented in `docs/runbooks/security-headers.md` as required work before a product launch.
7. **OpenCode project assets.** Reusable skills, commands and read-only subagents live under `.opencode/` and reference the same verification commands as humans. No model IDs or paid provider assumptions are hardcoded.

## Consequences

- Docker is required for local Supabase integration tests and local type generation; environments without Docker rely on GitHub Actions to replay migrations and produce the generated-type artifact.
- Remote migrations are deliberately excluded from agent shells and local scripts; they run only through protected CI/CD.
- New vendors, cookies, data flows or public claims require updates to code, the analytics inventory/legal pages, or `claims.yaml`; otherwise the launch gate or review checklist blocks release.
- The template is not launch-ready by design. The launch gate is expected to stay red until a real product supplies its operator, legal and accessibility inputs.
