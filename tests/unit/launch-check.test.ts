// @vitest-environment node
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { stringify as stringifyYaml } from "yaml";
import {
  validateAccessibilityCommitments,
  validateAnalyticsInventory,
  validateAnalyticsSchema,
  validateClaimsRegister,
  validateLaunchReadiness,
  validateOperatorProfile,
  validateSecurityTxt,
} from "@/lib/compliance/launch-check";

const NOW = new Date("2026-12-21T12:00:00.000Z");

type OperatorFixture = {
  operator: Record<string, string>;
  contacts: Record<string, string>;
  legal_inputs: Record<string, string>;
};

const validOperator: OperatorFixture = {
  operator: {
    legal_name: "Example Studio Ltd",
    trading_name: "Example Studio",
    entity_type: "Private limited company",
    registration_number: "12345678",
    vat_id: "GB123456789",
    registered_address: "1 Example Street, London, EC1A 1AA, United Kingdom",
    business_address: "Same as registered address",
    country: "GB",
    representative: "Not required: a director is the authorised representative",
  },
  contacts: {
    privacy: "privacy@example.com",
    security: "https://example.com/security",
    accessibility: "accessibility@example.com",
    legal: "legal@example.com",
    dpo: "Not required: no large-scale monitoring",
  },
  legal_inputs: {
    retention: "Account data deleted within 30 days of account closure; logs kept 90 days.",
    dpa: "Customer DPA available on request; subprocessors are Vercel and Supabase.",
    eaa_scope: "Not in scope: B2B developer tooling with no consumer e-commerce.",
    legal_signoff: "Example Legal LLP, 2026-12-18; re-review annually.",
  },
};

type ClaimFixture = {
  id: string;
  claim: string;
  source_url: string;
  retrieved_at: string;
  owner: string;
  legal_basis: string;
  approved_by: string;
  expires_at: string;
};

type ClaimsFixture = { claims: ClaimFixture[] };

const validClaims: ClaimsFixture = {
  claims: [
    {
      id: "baseline-cookieless",
      claim: "Baseline analytics runs without third-party cookies.",
      source_url: "https://example.com/analytics-docs",
      retrieved_at: "2026-12-01",
      owner: "Engineering",
      legal_basis: "Vendor documentation reviewed by the privacy lead",
      approved_by: "Privacy lead",
      expires_at: "2027-06-30",
    },
  ],
};

type AccessibilityFixture = {
  statement_url: string;
  conformance_status: "not_assessed" | "audit_in_progress" | "audited";
  target_standard: string;
  feedback_channel: string;
  acknowledge_business_days: number;
  substantive_response_business_days: number;
  last_reviewed_at: string;
  audit: { date: string; auditor: string; report_url: string } | null;
  uses_overlay: boolean;
};

const validAccessibility: AccessibilityFixture = {
  statement_url: "/accessibility",
  conformance_status: "not_assessed",
  target_standard: "WCAG 2.2 AA",
  feedback_channel: "accessibility@example.com",
  acknowledge_business_days: 2,
  substantive_response_business_days: 10,
  last_reviewed_at: "2026-12-15",
  audit: null,
  uses_overlay: false,
};

type VendorFixture = {
  id: string;
  name: string;
  purpose: string;
  enabled: boolean;
  requires_consent: boolean;
  cookies: boolean;
  sends_pii: boolean;
  data_region: string;
  redaction: string;
  consent_gate?: string;
  endpoint?: string;
};

type InventoryFixture = {
  version: 1;
  updated_at: string;
  vendors: VendorFixture[];
};

const validInventory: InventoryFixture = {
  version: 1,
  updated_at: "2026-12-21",
  vendors: [
    {
      id: "vercel-web-analytics",
      name: "Vercel Web Analytics",
      purpose: "Anonymous page-view measurement without cookies.",
      enabled: true,
      requires_consent: false,
      cookies: false,
      sends_pii: false,
      data_region: "Vercel global edge network.",
      redaction: "beforeSend strips query strings and drops sensitive routes.",
    },
    {
      id: "vercel-speed-insights",
      name: "Vercel Speed Insights",
      purpose: "Anonymous performance measurement without cookies.",
      enabled: true,
      requires_consent: false,
      cookies: false,
      sends_pii: false,
      data_region: "Vercel global edge network.",
      redaction: "beforeSend strips query strings and drops sensitive routes.",
    },
    {
      id: "sentry",
      name: "Sentry",
      purpose: "Error and performance monitoring when a DSN is configured.",
      enabled: true,
      requires_consent: false,
      cookies: false,
      sends_pii: false,
      data_region: "Sentry region selected by the DSN.",
      redaction: "sendDefaultPii is false; session replay is disabled.",
    },
    {
      id: "posthog-cloud-eu",
      name: "PostHog Cloud EU",
      purpose: "Product analytics when needed.",
      enabled: false,
      requires_consent: true,
      cookies: true,
      sends_pii: false,
      data_region: "EU (Frankfurt).",
      endpoint: "https://eu.i.posthog.com",
      redaction: "Mask all inputs and text; disable replay on sensitive routes.",
      consent_gate:
        "Not installed. Add an approved CMP (Cookiebot, CookieYes or Axeptio) before enabling.",
    },
  ],
};

const validSchema = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  type: "object",
  required: ["version", "updated_at", "vendors"],
  properties: {
    version: { const: 1 },
    updated_at: { type: "string" },
    vendors: {
      type: "array",
      items: {
        type: "object",
        required: [
          "id",
          "name",
          "purpose",
          "enabled",
          "requires_consent",
          "cookies",
          "sends_pii",
          "data_region",
          "redaction",
        ],
        properties: {
          id: { type: "string" },
          name: { type: "string" },
          purpose: { type: "string" },
          enabled: { type: "boolean" },
          requires_consent: { type: "boolean" },
          cookies: { type: "boolean" },
          sends_pii: { const: false },
          data_region: { type: "string" },
          redaction: { type: "string" },
          consent_gate: { type: "string" },
          endpoint: { type: "string" },
          notes: { type: "string" },
        },
      },
    },
  },
};

const validSecurityTxt = [
  "Contact: mailto:security@example.com",
  "Expires: 2027-06-30T00:00:00.000Z",
  "Policy: https://example.com/security-policy",
  "Preferred-Languages: en",
].join("\n");

function validFixtureFiles(): Record<string, string> {
  const page = (name: string) =>
    `export default function ${name}Page() { return <main><h1>${name}</h1></main>; }\n`;

  return {
    "docs/legal/operator.yaml": stringifyYaml(validOperator),
    "docs/legal/accessibility.yaml": stringifyYaml(validAccessibility),
    "claims.yaml": stringifyYaml(validClaims),
    "docs/analytics/inventory.json": JSON.stringify(validInventory, null, 2),
    "analytics.schema.json": JSON.stringify(validSchema, null, 2),
    "public/.well-known/security.txt": validSecurityTxt,
    "src/app/privacy/page.tsx": page("Privacy"),
    "src/app/terms/page.tsx": page("Terms"),
    "src/app/cookies/page.tsx": page("Cookies"),
    "src/app/accessibility/page.tsx": page("Accessibility"),
  };
}

const tempDirs: string[] = [];

async function writeFixture(files: Record<string, string>): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), "launch-check-"));
  tempDirs.push(dir);
  for (const [relativePath, content] of Object.entries(files)) {
    const absolutePath = path.join(dir, relativePath);
    await mkdir(path.dirname(absolutePath), { recursive: true });
    await writeFile(absolutePath, content, "utf8");
  }
  return dir;
}

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe("operator profile validation", () => {
  it("accepts a complete profile", () => {
    expect(validateOperatorProfile(validOperator)).toEqual([]);
  });

  it("rejects placeholders and malformed contacts", () => {
    const placeholder = structuredClone(validOperator);
    placeholder.operator.legal_name = "[SOURCE_NEEDED: legal name]";
    expect(validateOperatorProfile(placeholder).join(" ")).toContain("unresolved placeholder");

    const badContact = structuredClone(validOperator);
    badContact.contacts.privacy = "not a contact";
    expect(validateOperatorProfile(badContact).join(" ")).toContain("privacy");
  });
});

describe("claims register validation", () => {
  it("accepts a complete unexpired register", () => {
    expect(validateClaimsRegister(validClaims, NOW)).toEqual([]);
  });

  it("rejects expired claims, future retrievals and duplicate ids", () => {
    const expired = structuredClone(validClaims);
    expired.claims[0].retrieved_at = "2026-01-01";
    expired.claims[0].expires_at = "2026-06-01";
    expect(validateClaimsRegister(expired, NOW).join(" ")).toContain("expired");

    const future = structuredClone(validClaims);
    future.claims[0].retrieved_at = "2026-12-22";
    future.claims[0].expires_at = "2027-06-30";
    expect(validateClaimsRegister(future, NOW).join(" ")).toContain("retrieved_at");

    const duplicate = structuredClone(validClaims);
    duplicate.claims.push({ ...duplicate.claims[0] });
    expect(validateClaimsRegister(duplicate, NOW).join(" ")).toContain("duplicate");

    const missingOwner = structuredClone(validClaims);
    (missingOwner.claims[0] as Partial<ClaimFixture>).owner = "";
    expect(validateClaimsRegister(missingOwner, NOW).join(" ")).toContain("owner");
  });
});

describe("accessibility commitment validation", () => {
  it("accepts compliant unpublished targets without an audit", () => {
    expect(validateAccessibilityCommitments(validAccessibility, NOW)).toEqual([]);
  });

  it("rejects targets beyond the published SLA and overlay use", () => {
    const slow = { ...validAccessibility, acknowledge_business_days: 3 };
    expect(validateAccessibilityCommitments(slow, NOW).join(" ")).toContain(
      "acknowledge_business_days",
    );

    const overlay = { ...validAccessibility, uses_overlay: true };
    expect(validateAccessibilityCommitments(overlay, NOW).join(" ")).toContain("uses_overlay");
  });

  it("requires audit evidence only for audited status", () => {
    const auditedWithoutEvidence: AccessibilityFixture = {
      ...validAccessibility,
      conformance_status: "audited",
    };
    expect(validateAccessibilityCommitments(auditedWithoutEvidence, NOW).join(" ")).toContain(
      "audit",
    );

    const auditedWithEvidence: AccessibilityFixture = {
      ...validAccessibility,
      conformance_status: "audited",
      audit: {
        date: "2026-11-30",
        auditor: "Independent Access Ltd",
        report_url: "https://example.com/audit-report",
      },
    };
    expect(validateAccessibilityCommitments(auditedWithEvidence, NOW)).toEqual([]);

    const prematureEvidence: AccessibilityFixture = {
      ...validAccessibility,
      conformance_status: "audit_in_progress",
      audit: auditedWithEvidence.audit,
    };
    expect(validateAccessibilityCommitments(prematureEvidence, NOW).join(" ")).toContain(
      "audit details must be null",
    );
  });
});

describe("analytics inventory validation", () => {
  it("accepts the default baseline with PostHog disabled", () => {
    expect(validateAnalyticsInventory(validInventory)).toEqual([]);
  });

  it("fails closed when PII is enabled or baseline analytics are disabled", () => {
    const sendsPii = structuredClone(validInventory);
    sendsPii.vendors[0].sends_pii = true;
    expect(validateAnalyticsInventory(sendsPii).join(" ")).toContain("sends_pii");

    const disabledBaseline = structuredClone(validInventory);
    disabledBaseline.vendors[0].enabled = false;
    expect(validateAnalyticsInventory(disabledBaseline).join(" ")).toContain(
      "baseline analytics must stay enabled",
    );
  });

  it("requires consent gate, EU endpoint and redaction when PostHog is enabled", () => {
    const enabled = structuredClone(validInventory);
    const posthog = enabled.vendors.find((vendor) => vendor.id === "posthog-cloud-eu");
    if (!posthog) {
      throw new Error("fixture is missing PostHog");
    }
    posthog.enabled = true;
    delete posthog.consent_gate;
    expect(validateAnalyticsInventory(enabled).join(" ")).toContain("consent gate");

    posthog.consent_gate = "Cookiebot CMP blocks cookies and identify until opt-in.";
    posthog.endpoint = "https://us.i.posthog.com";
    expect(validateAnalyticsInventory(enabled).join(" ")).toContain("EU PostHog host");

    posthog.endpoint = "https://eu.i.posthog.com";
    posthog.redaction = "No redaction configured.";
    expect(validateAnalyticsInventory(enabled).join(" ")).toContain("input masking");

    posthog.redaction = "Mask all inputs and text; disable replay on sensitive routes.";
    expect(validateAnalyticsInventory(enabled)).toEqual([]);
  });

  it("requires beforeSend documentation for baseline vendors", () => {
    const unredacted = structuredClone(validInventory);
    unredacted.vendors[0].redaction = "Query strings are removed.";
    expect(validateAnalyticsInventory(unredacted).join(" ")).toContain("beforeSend");
  });
});

describe("analytics schema validation", () => {
  it("accepts the committed schema shape", () => {
    expect(validateAnalyticsSchema(validSchema)).toEqual([]);
  });

  it("rejects a schema missing vendor fields", () => {
    const { endpoint: _endpoint, ...withoutEndpoint } =
      validSchema.properties.vendors.items.properties;
    void _endpoint;
    const incomplete = {
      ...validSchema,
      properties: {
        ...validSchema.properties,
        vendors: {
          ...validSchema.properties.vendors,
          items: {
            ...validSchema.properties.vendors.items,
            properties: withoutEndpoint,
          },
        },
      },
    };
    expect(validateAnalyticsSchema(incomplete).join(" ")).toContain("endpoint");
  });
});

describe("security.txt validation", () => {
  it("accepts a complete future-dated file", () => {
    expect(validateSecurityTxt(validSecurityTxt, NOW)).toEqual([]);
  });

  it("rejects missing contacts, insecure policy URLs and placeholders", () => {
    const missingContact = validSecurityTxt.replace(
      "Contact: mailto:security@example.com",
      "Contact: [SOURCE_NEEDED: security email]",
    );
    expect(validateSecurityTxt(missingContact, NOW).join(" ")).toContain("unresolved placeholder");

    const insecure = validSecurityTxt.replace(
      "https://example.com/security-policy",
      "http://example.com/security-policy",
    );
    expect(validateSecurityTxt(insecure, NOW).join(" ")).toContain("https URLs");
  });

  it("rejects expired and overlong Expires values", () => {
    const expired = validSecurityTxt.replace(
      "2027-06-30T00:00:00.000Z",
      "2026-12-01T00:00:00.000Z",
    );
    expect(validateSecurityTxt(expired, NOW).join(" ")).toContain("future");

    const tooFar = validSecurityTxt.replace("2027-06-30T00:00:00.000Z", "2028-06-30T00:00:00.000Z");
    expect(validateSecurityTxt(tooFar, NOW).join(" ")).toContain("366 days");

    const malformed = validSecurityTxt.replace("2027-06-30T00:00:00.000Z", "2027-06-30");
    expect(validateSecurityTxt(malformed, NOW).join(" ")).toContain("ISO 8601");
  });
});

describe("launch readiness orchestration", () => {
  it("passes with a complete fixture", async () => {
    const dir = await writeFixture(validFixtureFiles());
    const report = validateLaunchReadiness(dir, { now: NOW });

    expect(report.checks.filter((check) => !check.ok)).toEqual([]);
    expect(report.ok).toBe(true);
  });

  it("fails when placeholders or draft labels remain", async () => {
    const files = validFixtureFiles();
    files["src/app/privacy/page.tsx"] =
      "export default function Page() { return <main>[SOURCE_NEEDED: address] Template draft.</main>; }\n";
    const dir = await writeFixture(files);
    const report = validateLaunchReadiness(dir, { now: NOW });

    expect(report.ok).toBe(false);
    const findings = report.checks.find((check) => check.name === "placeholders-and-drafts");
    expect(findings?.errors.join(" ")).toContain("unresolved placeholder");
    expect(findings?.errors.join(" ")).toContain("draft marker");
  });

  it("fails when required files are missing or claims are expired", async () => {
    const files = validFixtureFiles();
    delete files["docs/legal/operator.yaml"];
    const expiredClaims = structuredClone(validClaims);
    expiredClaims.claims[0].retrieved_at = "2026-01-01";
    expiredClaims.claims[0].expires_at = "2026-06-01";
    files["claims.yaml"] = stringifyYaml(expiredClaims);
    const dir = await writeFixture(files);
    const report = validateLaunchReadiness(dir, { now: NOW });

    expect(report.ok).toBe(false);
    expect(
      report.checks.find((check) => check.name === "required-files")?.errors.join(" "),
    ).toContain("docs/legal/operator.yaml");
    expect(
      report.checks.find((check) => check.name === "claims-register")?.errors.join(" "),
    ).toContain("expired");
    expect(
      report.checks.find((check) => check.name === "operator-profile")?.errors.join(" "),
    ).toContain("missing");
  });
});
