import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Privacy notice (draft)",
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy notice (draft)"
      summary="Template draft. Complete every bracket and obtain legal review before launch."
    >
      <p>
        [SOURCE_NEEDED: legal entity name, registered address, privacy contact and representative
        details.]
      </p>

      <h2>Data this starter processes</h2>
      <p>
        When configured, Supabase Auth stores account identifiers and authentication cookies needed
        to keep users signed in. Application tables store the content users choose to submit.
      </p>
      <p>
        Vercel Web Analytics and Speed Insights provide anonymous, cookieless traffic and
        performance measurement. URLs are redacted with a beforeSend hook. Sentry error monitoring
        runs only when a DSN is configured, with default PII and session replay disabled. PostHog
        Cloud EU is not enabled by default; if a product enables it, it must remain consent-gated
        and send no personal data to analytics.
      </p>

      <h2>Purposes, legal bases and retention</h2>
      <p>
        [SOURCE_NEEDED: purposes, lawful bases, retention periods for account, application,
        error-log and analytics data, and international transfer safeguards.]
      </p>

      <h2>Your rights and complaints</h2>
      <p>
        [SOURCE_NEEDED: rights available in each market, verification process, response timelines,
        supervisory authority contact details and DPO details if required.]
      </p>
    </LegalPage>
  );
}
