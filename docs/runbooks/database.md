# Database and Supabase runbook

`supabase/migrations/*.sql` is the single source of truth for tables, row level security (RLS), grants, functions, triggers and indexes. `supabase/seed.sql` is intentionally safe to replay; never put real users, personal data or service-role keys in seeds.

## Local workflow (Docker required)

Requirements: Node 26.15.1, pnpm 12.30.1, Supabase CLI 3.7.0 and Docker.

```bash
pnpm install --frozen-lockfile
pnpm db:start        # start local Supabase containers
pnpm db:reset        # replay all migrations + seed.sql from zero
pnpm test:integration
pnpm db:types        # regenerate src/lib/db/types.ts
pnpm verify
```

- `pnpm db:start` and `pnpm db:reset` only ever target the local Docker stack. `supabase db reset --remote` is forbidden outside protected CI/CD.
- Local endpoints default to API `http://127.0.0.1:54321`, Postgres `postgresql://postgres:postgres@127.0.0.1:54322/postgres` and Studio `http://127.0.0.1:54323`.
- Load the local client environment into your shell without echoing key values:

```bash
set -a
eval "$(supabase status -o env \
  --override-name api.url=NEXT_PUBLIC_SUPABASE_URL \
  --override-name auth.publishable_key=NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY \
  --override-name auth.secret_key=SUPABASE_SERVICE_ROLE_KEY \
  | grep -E '^(NEXT_PUBLIC_SUPABASE_URL|NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY|SUPABASE_SERVICE_ROLE_KEY)=')"
set +a
pnpm test:integration
```

Legacy local API keys are available with `auth.anon_key` / `auth.service_role_key` overrides if needed. Never print, paste or commit `.env*` files; `.env.example` lists names only.

## Making a schema change

1. Read the current migrations and `docs/analytics/inventory.json` (update the latter if data collection changes).
2. `pnpm db:new add_something` creates a timestamped file in `supabase/migrations/`.
3. Write forward-only, expand/contract SQL for breaking changes:
   - add the new column/table/function and backfill;
   - switch application reads/writes;
   - remove the old shape in a later deployment.
4. For every new exposed table:
   - enable RLS and create explicit policies `TO authenticated` (and `TO anon` only for intentionally public data);
   - use `(select auth.uid())` and security-definer helpers in `private` with `set search_path = ''`, schema-qualified names and revoked default execute;
   - add explicit grants/revokes (`anon` gets nothing by default);
   - index foreign keys and columns used by RLS filters and ordering.
5. Extend `tests/integration/rls.test.ts` (or add a sibling test) with denial cases: anonymous, another user, cross-tenant read/insert/update/delete and privilege escalation. A policy change without denial tests is incomplete.
6. `pnpm db:reset` then `pnpm test:integration`.
7. `pnpm db:types`, inspect the diff in `src/lib/db/types.ts`, and commit it with the migration.

## Generated TypeScript types

`src/lib/db/types.ts` must match `supabase gen types typescript --schema public` for the migrated local database. CI (`db` job in `.github/workflows/ci.yml`) resets the local stack, runs the RLS tests, regenerates types and fails on drift.

When drift fails in CI:

1. Download the `generated-db-types` artifact from the failed `db` job.
2. Replace `src/lib/db/types.ts` with the artifact contents and commit it.
3. Re-run `pnpm verify` locally and push.

Local type generation needs a running local database. If Docker is unavailable on your machine, use the CI `generated-db-types` artifact instead of hand-editing types.

`supabase gen types typescript --remote` can emit different formatting/metadata from local generation (observed an extra `__InternalSupabase` block and quoting differences). The CI drift check and `pnpm db:types:check` compare against local generation, so do not replace the committed file with remote output. Use remote generation for inspection only.

`supabase link` may prompt for the database password; never put it in shell history, logs or chat. Do not link or run migrations against production from a workstation.

## Hosted environments and remote migrations

- Remote migrations happen only through protected CI/CD with scoped deployment credentials, after PR review and green checks. Agent shells must never run `supabase db push`, `supabase db reset --remote`, or ad hoc dashboard SQL against dev, staging or production.
- Migration history versions are derived from migration filename timestamps. If a hosted database is bootstrapped outside CI (for example through API/MCP/dashboard tooling), align the migration filename with the version recorded in remote history before enabling CI pushes; otherwise `supabase db push` will try to reapply an already-applied migration.
- Scope MCP/database tooling to the designated dev project for inspection. Production database access is read-only by default and break-glass actions need an incident record.
- Prefer a small number of separate projects (dev, staging/preview, production) with matching Postgres major version (`config.jsonc` pins 17; verify the hosted project with `SHOW server_version;`).
- Configure authentication in each hosted environment before launch: custom SMTP, exact redirect URL allowlists, leaked-password protection, CAPTCHA, rate limits, MFA/TOTP for admins and AAL2 checks for privileged actions.
- Enable backups / point-in-time recovery for production and rehearse a restore before launch. Never test restore procedures against production data.

## Troubleshooting

- **Migration replays locally but fails on hosted:** check extension availability, role names and default privileges; migrations run as the database owner on hosted Supabase.
- **RLS tests fail only for anon:** `anon` should have no table grants by default. A policy without `GRANT` is unreachable; do not add grants to silence a test unless the data is intentionally public.
- **Empty update/delete results instead of an error:** PostgREST filters rows via `USING`. Tests should assert both the empty result and that the admin client sees no change.
- **Type drift after changing only functions:** private helper functions are not part of the `public` generated types, but public tables, enums and functions are. Regenerate and commit.
- **Security advisor warns about `public.rls_auto_enable()`:** a hosted project with Supabase's optional automatic-RLS event trigger exposes that SECURITY DEFINER helper to anon/authenticated. Confirm ownership before removing or restricting it; it is not created by the starter migration.
