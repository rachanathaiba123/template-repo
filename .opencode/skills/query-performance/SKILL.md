---
name: query-performance
description: Use when diagnosing slow Postgres queries, designing indexes, reading EXPLAIN plans, fixing N+1 patterns, or tuning Supabase/PostgREST access.
---

# Query performance

## Process

1. Reproduce with realistic data volume and capture the query/PostgREST request. Measure before changing anything.
2. Run `EXPLAIN (ANALYZE, BUFFERS)` on the actual SQL (Use `psql` against the designated dev/local database; never run destructive statements on production).
3. Look for sequential scans on large tables, missing indexes on join/filter/sort columns, bad row estimates, nested loops over large sets, and repeated RLS helper evaluation.
4. Add the smallest useful index; check write cost and duplication. Composite index column order should match equality filters first, then range/sort columns.
5. Index foreign keys and columns used by RLS policies. Starter examples: `notes (organization_id, created_at desc)`, `notes (author_id)`, `memberships (user_id)`.
6. Keep policies sargable: wrap `auth.uid()` as `(select auth.uid())`, avoid functions on indexed columns, and avoid calling volatile functions per row.
7. Avoid N+1 queries from loops in server code. Use selects with explicit column lists and embedded resources where appropriate, and paginate list endpoints (`range` or keyset pagination). Never rely on PostgREST's default row cap for correctness.
8. Use `EXPLAIN` evidence in PR notes; document any deliberate denormalization or unused index.

## Guardrails

- Load the `supabase-postgres-best-practices` skill for index/RLS performance rules.
- Never use `SELECT *` in production application queries unless the payload is deliberately small and stable.
- Check RLS policy cost after adding helpers: security-definer functions must be `STABLE` and indexed on membership lookups.
- Do not disable RLS or use the service-role client to make a slow authenticated query faster.
