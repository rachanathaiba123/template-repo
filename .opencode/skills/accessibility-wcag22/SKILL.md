---
name: accessibility-wcag22
description: Use when building or auditing UI accessibility, keyboard and focus behaviour, forms, legal accessibility statements, or Playwright axe checks against WCAG 2.2 AA.
---

# Accessibility baseline (WCAG 2.2 AA)

## Build rules

- Use semantic HTML first: one `<main id="main-content">` per page, header/footer landmarks, labeled navigation regions, heading hierarchy without skipped levels.
- Every page starts with a working skip link. Keep focus visible (do not remove outlines; use `focus-visible` styles). `html lang` must match content.
- All controls have accessible names. Prefer visible `<label>` elements; use `aria-label` only when visual design truly has no room. Buttons do actions, links navigate.
- Images need meaningful alt text or empty alt when decorative. Icons used as controls need accessible names.
- Target WCAG 2.2 AA contrast (4.5:1 normal text, 3:1 large text/UI boundaries). Verify tokens in `src/app/globals.css`, especially muted text on tinted backgrounds.
- Do not rely on colour alone. Errors must be announced and linked to fields. Keep visible instructions and avoid cognitive tests; no CAPTCHA without an accessible alternative.
- Target size (minimum) 24x24 CSS px, focus not obscured, dragging alternatives, and consistent help requirements apply under WCAG 2.2.
- Respect `prefers-reduced-motion`; avoid auto-playing motion and animation that traps focus.
- Accessibility overlays are never a substitute for fixing underlying markup or workflows.

## Testing

- Automated: `pnpm test:a11y` runs Playwright + axe on `/`, `/privacy`, `/terms`, `/cookies`, `/accessibility` for WCAG A/AA tags. Add new public routes to `tests/a11y/pages.spec.ts`.
- Manual per change: keyboard-only walkthrough, visible focus order, 200%/400% zoom reflow, screen-reader name/role announcement, error recovery.
- axe finding? Fix the underlying issue; do not add broad disable rules.
- Record manual checks in the PR when UI changes.

## Statements and claims

- Keep `/accessibility` and `docs/legal/accessibility.yaml` aligned with the current feedback channel, remediation targets (acknowledge within 2 business days, substantive response within 10 business days as service targets) and known limitations.
- Never state "WCAG compliant" or "AA compliant" before independent audit and assistive-technology user testing. `pnpm launch:check` enforces that `audited` status includes audit evidence.
- Publish an ACR/VPAT only where procurement requires it.
