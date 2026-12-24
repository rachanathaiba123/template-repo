---
description: Run the full verification suite, self-review the diff, and draft a PR summary without committing or pushing.
---

Prepare this change for review. Optional context: $ARGUMENTS

1. Inspect `git status` and `git diff --stat` and review the full diff for secrets, debug code, scope creep and missing tests.
2. Run `pnpm verify` (format check, lint, typecheck, unit tests, build). Then run any additional relevant checks:
   - `pnpm test:integration` when Supabase is available;
   - `pnpm test:e2e` and `pnpm test:a11y` when a browser/server is available.
3. If a check fails, fix the root cause and rerun it. Do not weaken tests, disable lint rules or add retries to hide failures.
4. Load the `pr-review` skill and review the final diff against its checklist, including accessibility, RLS/authz, env boundaries and docs.
5. Report:
   - summary of changes (one concern per PR);
   - exact commands run and their results, including anything not run and why;
   - risks and rollback notes;
   - a suggested conventional commit title and PR description.

Do not commit, push or open a PR unless the user explicitly asks.
