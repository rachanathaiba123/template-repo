import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Accessibility statement (draft)",
};

export default function AccessibilityPage() {
  return (
    <LegalPage
      title="Accessibility statement (draft)"
      summary="Template draft. Do not claim conformance until an independent audit and assistive-technology user testing are complete."
    >
      <p>
        [SOURCE_NEEDED: service name, operator details and the accessibility contact channel, such
        as an email address or accessible form.]
      </p>

      <h2>Our target</h2>
      <p>
        This service aims to meet WCAG 2.2 Level AA. This is a target, not a claim of current
        conformance. An independent audit has not yet been completed, and this template does not
        publish an ACR or VPAT unless procurement requires one.
      </p>

      <h2>Feedback and response targets</h2>
      <p>
        Accessibility feedback is acknowledged within 2 business days. We aim to provide a
        substantive response within 10 business days. These are service targets, not statutory
        deadlines.
      </p>
      <p>
        [SOURCE_NEEDED: accessible feedback mechanism, escalation route if a response is not
        received, and the date the statement was last reviewed.]
      </p>

      <h2>Known limitations and enforcement</h2>
      <p>
        [SOURCE_NEEDED: known accessibility limitations, alternative access arrangements,
        remediation plans with dates, and the relevant enforcement or supervisory body.]
      </p>
      <p>
        Automated checks such as axe are a safety net and do not replace manual keyboard,
        zoom/reflow and screen-reader testing. Overlays are not used as a substitute for
        accessibility work.
      </p>
    </LegalPage>
  );
}
