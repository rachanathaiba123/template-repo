import Link from "next/link";

const includedItems = [
  {
    title: "Next.js App Router",
    description:
      "React Server Components first, strict TypeScript, Tailwind CSS and shadcn/ui primitives.",
  },
  {
    title: "Supabase SSR and RLS",
    description:
      "Cookie-based auth refresh in the proxy, browser/server/admin clients and an RLS-protected starter schema.",
  },
  {
    title: "Observability",
    description:
      "Sentry error monitoring without default PII or session replay, plus Vercel Web Analytics and Speed Insights with URL redaction.",
  },
  {
    title: "Testing harness",
    description:
      "Vitest, Testing Library and MSW for units, hosted or local Supabase integration tests, and Playwright with axe checks.",
  },
  {
    title: "Launch compliance gate",
    description:
      "Fail-closed validation for operator details, claims, accessibility commitments, analytics inventory and security.txt.",
  },
  {
    title: "Agent workflow assets",
    description:
      "Project skills, commands and read-only reviewers for OpenCode, grounded in the same verification commands.",
  },
];

export default function Home() {
  return (
    <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
      <section className="mx-auto w-full max-w-5xl px-6 py-16 sm:py-24">
        <div className="max-w-3xl space-y-6">
          <p className="text-sm font-medium tracking-[0.18em] text-muted-foreground uppercase">
            Reusable project foundation
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            Ship accessible, observable, privacy-aware web apps faster.
          </h1>
          <p className="text-lg leading-8 text-muted-foreground">
            A Next.js App Router starter with Supabase SSR and row level security, Sentry, Vercel
            Analytics and Speed Insights, unit and browser tests, and fail-closed launch checks.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/#included"
              className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Explore what is included
            </Link>
            <Link
              href="/accessibility"
              className="inline-flex h-10 items-center justify-center rounded-md border border-border bg-background px-4 text-sm font-medium transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Accessibility statement
            </Link>
          </div>
        </div>
      </section>

      <section
        id="included"
        aria-labelledby="included-heading"
        className="scroll-mt-8 border-t border-border bg-muted/40"
      >
        <div className="mx-auto w-full max-w-5xl px-6 py-16">
          <div className="max-w-2xl space-y-3">
            <h2 id="included-heading" className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Included in the baseline
            </h2>
            <p className="leading-7 text-muted-foreground">
              Replace the starter schema and legal drafts with product-specific decisions, then keep
              the verification gates green.
            </p>
          </div>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {includedItems.map((item) => (
              <li key={item.title} className="rounded-xl border border-border bg-card p-5">
                <h3 className="font-semibold">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{item.description}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section
        id="launch"
        aria-labelledby="launch-heading"
        className="scroll-mt-8 border-t border-border"
      >
        <div className="mx-auto w-full max-w-5xl px-6 py-16">
          <div className="max-w-2xl space-y-3">
            <h2 id="launch-heading" className="text-2xl font-semibold tracking-tight sm:text-3xl">
              A launch gate that fails closed
            </h2>
            <p className="leading-7 text-muted-foreground">
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-sm">pnpm verify</code>{" "}
              keeps the technical baseline green.{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-sm">
                pnpm launch:check
              </code>{" "}
              intentionally fails in this template until real operator details, resolved claims,
              accessible feedback channels and an up-to-date analytics inventory replace every
              placeholder.
            </p>
          </div>
          <div className="mt-8 rounded-xl border border-border bg-card p-5 text-sm leading-6">
            <p className="font-medium">Before production</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
              <li>Complete the operator profile and legal pages; remove every placeholder.</li>
              <li>Record each public claim with a source, owner, approval and expiry date.</li>
              <li>Verify the analytics inventory and consent gates match deployed scripts.</li>
              <li>
                Publish a future-dated security.txt and an accessibility statement without an
                unaudited conformance claim.
              </li>
            </ul>
          </div>
        </div>
      </section>
    </main>
  );
}
