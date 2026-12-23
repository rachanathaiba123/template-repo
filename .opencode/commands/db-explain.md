---
description: Explain a slow SQL query with EXPLAIN evidence and recommend indexes or query changes.
---

Analyze query performance for: $ARGUMENTS

1. Load the `query-performance` and `supabase-postgres-best-practices` skills.
2. Read the query and relevant migration schema/indexes. Refuse to run destructive SQL or commands against production or remote linked databases from this shell.
3. If a local/dev database URL is available via the project's documented setup, run `EXPLAIN (ANALYZE, BUFFERS)` using `psql` inside a read-only transaction (`BEGIN READ ONLY; ... ROLLBACK;`) for SELECT statements only. Otherwise provide a plan-analysis checklist and ask for the EXPLAIN output.
4. Identify sequential scans, missing FK/RLS-filter indexes, poor estimates, N+1 access patterns, missing pagination and RLS function costs. Check existing indexes before recommending new ones.
5. Propose the smallest schema/query change with expected impact and verification steps (new EXPLAIN output, integration tests, typegen if schema changes). Do not add indexes without evidence and write-cost consideration.
