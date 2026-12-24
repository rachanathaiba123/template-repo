---
description: Create a reviewed Supabase migration with RLS, grants, indexes, integration tests and type-generation reminders.
---

Create a Supabase migration named `$ARGUMENTS`. If no name was provided, ask for one.

1. Read the current schema in `supabase/migrations/`, `src/lib/db/types.ts`, and the `supabase-migrations` and `rls-security-review` skills.
2. Inspect existing tables, policies, grants and functions before editing. Plan expand/contract steps for destructive or renaming changes.
3. Run `pnpm db:new <snake_case_name>` to create the migration, then write SQL that:
   - keeps `supabase/migrations/` as the source of truth;
   - enables RLS and defines explicit `TO authenticated` policies with `WITH CHECK` where needed;
   - uses `(select auth.uid())`, indexed foreign keys/filter columns, and reviewed security-definer helpers in `private` with fixed `search_path` and revoked default execute;
   - includes explicit grants/revokes.
4. Add or update integration tests in `tests/integration/` for anon, user A, user B and cross-tenant denials; add unit tests for any pure contract changes.
5. Update `docs/analytics/inventory.json` or legal docs only if the change affects data collection or processing purposes.
6. Do not run `supabase db push`, remote resets, or link credentials from the shell. Remote migrations run through protected CI/CD.
7. Remind the user that `pnpm db:types` must regenerate `src/lib/db/types.ts` once migrations are applied (locally or via the CI artifact), then run `pnpm verify` and report what could not be executed locally.
