# Security headers and CSP runbook

Baseline headers are defined in `next.config.ts` and applied to every route by the `headers()` hook.

| Header                       | Baseline value                             | Purpose                                                               |
| ---------------------------- | ------------------------------------------ | --------------------------------------------------------------------- |
| `Content-Security-Policy`    | see below                                  | Restricts scripts, connections and framing                            |
| `Cross-Origin-Opener-Policy` | `same-origin`                              | Isolates the browsing context                                         |
| `Permissions-Policy`         | `camera=(), geolocation=(), microphone=()` | Disables unused powerful features                                     |
| `Referrer-Policy`            | `strict-origin-when-cross-origin`          | Limits referrer leakage                                               |
| `X-Content-Type-Options`     | `nosniff`                                  | Blocks MIME sniffing                                                  |
| `X-Frame-Options`            | `DENY`                                     | Legacy clickjacking defence (CSP `frame-ancestors 'none'` is primary) |

`poweredByHeader: false` removes `X-Powered-By`.

## Current CSP and known gaps

```text
default-src 'self';
script-src 'self' 'unsafe-inline' https://va.vercel-scripts.com;
style-src 'self' 'unsafe-inline';
img-src 'self' data: blob:;
font-src 'self';
connect-src 'self' https://va.vercel-scripts.com https://vitals.vercel-insights.com https://*.ingest.sentry.io https://*.ingest.de.sentry.io;
frame-ancestors 'none';
base-uri 'self';
form-action 'self';
object-src 'none'
```

`'unsafe-eval'` is added to `script-src` only when `NODE_ENV !== "production"` for development tooling.

Known weaknesses, acceptable only for the starter baseline:

- `script-src` includes `'unsafe-inline'` because the statically rendered App Router pages have no per-request nonce yet. Inline scripts would bypass script injection protections.
- `style-src` includes `'unsafe-inline'` for Next.js/Tailwind inline styles.
- The baseline relies on the Vercel platform for HSTS if the site is hosted there; confirm the response on the real domain includes `Strict-Transport-Security` and add it at the edge/platform when it does not.
- Trusted Types and nonce-based CSP are not enabled.

## Hardening before a real launch

1. Decide which pages must stay static and which can be dynamic. Next.js documents nonce-based CSP with per-request headers applied in `proxy.ts`; dynamic rendering is required for per-request nonces. With `cacheComponents: true`, read the installed Next.js guide in `node_modules/next/dist/docs/` before changing rendering or proxy behaviour.
2. Replace `'unsafe-inline'` in `script-src` with a per-request nonce (and `'strict-dynamic'` where supported) or hashes for static scripts. Keep `frame-ancestors 'none'`, `base-uri 'self'` and `form-action 'self'`.
3. Add any new vendor explicitly to `script-src` and `connect-src` only after privacy review and after updating `docs/analytics/inventory.json` and the cookie notice.
4. Remove stale origins that no longer match deployed scripts (for example verify whether `https://va.vercel-scripts.com` is still requested by the installed `@vercel/analytics` version).
5. Consider `Trusted-Types` once inline scripts are removed. Run the full browser test suite and check the browser console for CSP violations.
6. Do not add `<meta http-equiv="Content-Security-Policy">`, broad `unsafe-eval` overrides or per-route header weakening to make errors disappear. Fix the source or document an approved exception with an expiry date.

## Verification

After `pnpm dev` or a Vercel preview deploy:

```bash
curl -sS -D - -o /dev/null http://localhost:3000/ | grep -iE 'content-security-policy|x-frame|cross-origin-opener|permissions-policy|referrer-policy|x-content-type|strict-transport'
```

- Load `/`, the legal pages and any authenticated flow with DevTools open; resolve CSP violation reports instead of ignoring them.
- Playwright e2e/a11y tests (`pnpm test:e2e`, `pnpm test:a11y`) exercise the main routes but do not yet fail on every console CSP warning — check them manually for header changes.
- When a header changes, update this runbook, the PR description and any relevant tests or threat-model notes.
