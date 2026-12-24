import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Cookie notice (draft)",
};

export default function CookiesPage() {
  return (
    <LegalPage
      title="Cookie notice (draft)"
      summary="Template draft. Keep this inventory synchronized with the deployed analytics and authentication configuration."
    >
      <p>
        [SOURCE_NEEDED: legal entity name, contact channel and the date this notice was last
        reviewed.]
      </p>

      <h2>Current inventory</h2>
      <table>
        <caption className="pb-2 text-left text-sm text-muted-foreground">
          Baseline vendors in this template
        </caption>
        <thead>
          <tr>
            <th scope="col">Vendor or feature</th>
            <th scope="col">Purpose</th>
            <th scope="col">Cookies</th>
            <th scope="col">Consent</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Supabase Auth</td>
            <td>Keeps a signed-in session active</td>
            <td>Essential session cookies</td>
            <td>Strictly necessary when auth is used</td>
          </tr>
          <tr>
            <td>Vercel Web Analytics</td>
            <td>Anonymous page-visit measurement</td>
            <td>None</td>
            <td>Not required in the baseline</td>
          </tr>
          <tr>
            <td>Vercel Speed Insights</td>
            <td>Anonymous performance measurement</td>
            <td>None</td>
            <td>Not required in the baseline</td>
          </tr>
          <tr>
            <td>Sentry</td>
            <td>Error diagnostics with default PII disabled</td>
            <td>None by default</td>
            <td>Not required in the baseline</td>
          </tr>
          <tr>
            <td>PostHog Cloud EU</td>
            <td>Product analytics only when a product needs it</td>
            <td>Disabled by default</td>
            <td>Consent-gated before any cookie or identification</td>
          </tr>
        </tbody>
      </table>

      <h2>Consent and choices</h2>
      <p>
        [SOURCE_NEEDED: consent mechanism (for example a CMP), withdrawal instructions, cookie
        retention details and contact channel. Update docs/analytics/inventory.json whenever a
        vendor, cookie, consent gate or data flow changes.]
      </p>
    </LegalPage>
  );
}
