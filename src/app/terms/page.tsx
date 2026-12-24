import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Terms of service (draft)",
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of service (draft)"
      summary="Template draft. Replace with product terms reviewed by qualified counsel."
    >
      <p>[SOURCE_NEEDED: legal entity name, registered address, governing law and jurisdiction.]</p>

      <h2>Using the service</h2>
      <p>
        [SOURCE_NEEDED: eligibility, acceptable use, account security responsibilities, service
        availability expectations and suspension rights.]
      </p>

      <h2>Content, fees and liability</h2>
      <p>
        [SOURCE_NEEDED: ownership and licences for user content, pricing and taxes, warranty
        disclaimers, liability limits, indemnities and dispute resolution.]
      </p>

      <h2>Changes and contact</h2>
      <p>
        [SOURCE_NEEDED: process for updating terms, notice period, termination rights and legal
        contact channel.]
      </p>
    </LegalPage>
  );
}
