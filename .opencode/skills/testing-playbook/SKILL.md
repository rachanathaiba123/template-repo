---
name: testing-playbook
description: Use when adding or fixing tests, selecting the right test layer, debugging Vitest/MSW/Playwright failures, or checking test coverage expectations.
---

# Testing playbook

## Layers and commands

| Layer          | Scope                                   | Command                                                                  |
| -------------- | --------------------------------------- | ------------------------------------------------------------------------ |
| Unit/component | `src/**/*.test.{ts,tsx}`, `tests/unit/` | `pnpm test:unit` (Vitest + jsdom, Testing Library, MSW v3)               |
| Integration    | `tests/integration/`                    | `pnpm test:integration` (needs local Supabase stack; Node + supabase-js) |
| E2E            | `tests/e2e/`                            | `pnpm test:e2e` (Playwright, builds/starts app in CI)                    |
| A11y           | `tests/a11y/`                           | `pnpm test:a11y` (Playwright + axe)                                      |
| Verify         | all static + unit + build               | `pnpm verify`                                                            |

## Rules

1. A bug fix includes a regression test at the lowest layer that reproduces it. A behaviour change updates affected tests.
2. Query by role/label/text (`getByRole`, `getByLabelText`) rather than implementation details or test IDs when possible. Use `userEvent` for interaction.
3. Prefer MSW for network boundaries instead of mocking modules. MSW v3 uses `onUnhandledFrame`, not the old `onUnhandledRequest` option.
4. Use `// @vitest-environment node` for filesystem/network-only unit tests to avoid jsdom overhead.
5. Integration tests manage their own unique fixtures and clean up organizations before users (the starter schema uses `ON DELETE RESTRICT` on `organizations.created_by`). Never point tests at production or shared staging data.
6. RLS tests must include denial cases, not only happy paths. Check that denied writes did not change rows using the admin client.
7. Playwright tests use accessible roles/labels and avoid fixed sleeps. The a11y project checks WCAG A/AA axe rules; axe does not replace manual keyboard/screen-reader checks.
8. Flaky test? Fix the race or isolation issue; do not add arbitrary retries/sleeps locally. Keep `workers: 1` in CI as configured.
9. Test fixtures in `tests/unit/launch-check.test.ts` demonstrate valid and invalid compliance inputs; extend them when validator rules change.
10. Never write real secrets or personal data into fixtures, snapshots or logs.

## Debugging

- Vitest: run `pnpm exec vitest run --config vitest.config.mts <path>`.
- Playwright: use `--project=e2e`/`--project=a11y` and read `playwright-report/` artifacts; retraces are on first retry.
- MSW: unhandled requests fail fast in the health client test; add explicit handlers rather than changing `onUnhandledFrame`.
