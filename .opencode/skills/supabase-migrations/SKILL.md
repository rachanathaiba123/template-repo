---
name: supabase-migrations
description: Use when adding or changing Supabase SQL migrations, RLS policies, grants, functions, triggers, generated TypeScript types, or seed data.
---

# Supabase migrations

## Source of truth

`supabase/migrations/*.sql` is the only source of truth for DDL, RLS, grants, functions, triggers and indexes. Do not create schema with an ORM, ad hoc dashboard SQL or a script that bypasses migrations.

## Workflow

1. Load the `supabase` and `supabase-postgres-best-practices` skills before writing SQL.
2. Create a migration with `pnpm db:new <snake_case_name>`.
3. Write forward-only, reversible-by-expand/contract SQL. For destructive changes use: add new shape, backfill, switch reads, deploy, then remove old shape in a later migration.
4. Inspect existing tables/policies first. Keep one concern per migration and make it replayable from an empty database.
5. Start from the reviewed patterns in `supabase/migrations/*_starter_tenancy.sql`:
   - enable RLS on every table;
   - explicit `TO authenticated` policies and `WITH CHECK` for writes;
   - `(select auth.uid())` in policies for initplan caching;
   - security-definer helpers in `private` with `set search_path = ''`, fully qualified names, revoked `PUBLIC`/`anon` execute and explicit `authenticated` execute;
   - explicit table grants (`revoke` from `anon, authenticated`; grant only needed verbs);
   - indexes on foreign keys and policy filter columns.
6. Add or update integration tests in `tests/integration/` covering anon, user A, user B, cross-tenant access and privileged actions. A policy change without a denial test is incomplete.
7. Generate types from the migrated database with `pnpm db:types` and commit the changed `src/lib/db/types.ts`. CI fails on drift. Local generation needs a running local Supabase stack; if Docker is unavailable, let CI generate and download the artifact or use the reviewed CI output.
8. Never run `supabase db push`, `supabase db reset --remote`, or equivalent against a remote project from an agent shell. Remote migrations go through protected CI/CD with the project's deploy credentials.

## SQL guardrails

- `auth.uid()` is nullable: policies for `anon` must not assume an authenticated user. Prefer no grants to `anon` unless a public-read policy is explicitly designed and tested.
- Qualify every object when `search_path = ''`.
- Do not use `security definer` unless an RLS helper or privileged atomic operation needs it; always fix `search_path`, revoke default execute and narrow grants.
- Avoid `user_metadata` for authorization. Membership tables and helper checks decide access.
- Seed files must not contain secrets, real user data or service-role keys. Keep `supabase/seed.sql` safe for local resets.
- New tables, functions and views need explicit grants and RLS (or documented reason plus tests for reference data).

## Verification

- Migration replay runs through local Supabase in CI (Docker available there) including `supabase db reset`.
- `pnpm test:integration` passes against the local stack.
- Generated types match committed types (`pnpm db:types:check` in CI).
- Run `pnpm verify` before opening a PR.
