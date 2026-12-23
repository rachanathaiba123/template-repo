---
description: Run a security, auth, RLS, secret-boundary and privacy review of the current changes or a given scope.
---

Run a security review for: $ARGUMENTS (default to the current working tree diff).

1. Load the `rls-security-review`, `nextjs-supabase-ssr` and `pr-review` skills.
2. Inspect the relevant diff and files for:
   - hardcoded secrets, `.env*` access, `NEXT_PUBLIC_*` misuse and `server-only` boundary violations;
   - server authorization using `getUser()`/`getClaims`, missing AAL2 for privileged actions, tenant checks trusting client input or `user_metadata`;
   - RLS policies, grants, security-definer helpers, `search_path` and migration safety;
   - input validation at boundaries, error leakage, open redirects, SSRF, injection and unsafe HTML;
   - security headers/CSP in `next.config.ts`, and analytics/Sentry PII or redaction regressions.
3. Check tests exist for each denial path and authz rule; note gaps explicitly.
4. Report findings by severity with file/line references and minimal fixes. Never print or summarize secrets. Do not modify files unless the user separately asks for fixes.
