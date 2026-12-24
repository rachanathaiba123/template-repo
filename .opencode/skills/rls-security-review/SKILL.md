---
name: rls-security-review
description: Use when reviewing or designing row level security, Supabase Auth authorization, tenancy boundaries, grants, security-definer helpers, or privileged/AAL2 actions.
---

# RLS and authorization review

## Threat model first

For every table and operation, answer: who is the caller (anon, authenticated user, service role), which rows may they read/write, and how is tenant membership proven? Treat the browser and client library as hostile.

## Checklist

- [ ] RLS is enabled on every table in exposed schemas (`public`). Views use `security_invoker = true` or equivalent protection.
- [ ] `anon` has no table grants unless the feature is deliberately public, and its SELECT policy/query is tested.
- [ ] Each policy targets a role (`TO authenticated`/`TO anon`) and specifies `USING` and `WITH CHECK` where relevant.
- [ ] `auth.uid()` is wrapped as `(select auth.uid())` in policies to avoid per-row re-evaluation.
- [ ] Tenant checks use membership tables (`private.is_org_member`, `private.has_org_role`) instead of `user_metadata` or client-supplied org IDs alone.
- [ ] Security-definer functions: `set search_path = ''`, fully qualified names, explicit `auth.uid()` handling, no dynamic SQL, `EXECUTE` revoked from `PUBLIC`/`anon` and granted only to roles that need it.
- [ ] Insert policies cannot assign another user's `author_id`/`created_by`; defaults (`auth.uid()`) and `WITH CHECK` agree.
- [ ] Update policies constrain both old and new rows (`USING` + `WITH CHECK`), including tenant and author columns.
- [ ] Delete policies cannot remove another tenant's rows or lock out an owner (document ownership-transfer rules; add constraints/triggers where required).
- [ ] Grants follow least privilege; `service_role` remains server-only and is never used in browser code.
- [ ] Privileged actions (admin, billing, destructive changes) enforce AAL2/MFA server-side and are tested or documented as pending.
- [ ] Rate limiting, CAPTCHA, leaked-password protection, custom SMTP and redirect allowlists are configured for production auth.
- [ ] RLS tests cover anon denied, user A own rows, user B isolation, cross-tenant read/insert/update/delete denial, and role escalation attempts.

## Review output

Report findings by severity with file/line references. For each finding, name the vulnerable operation and the minimal policy/constraint fix. If a policy is intentionally permissive, require a comment and a matching test.
