import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { parse as parseYaml } from "yaml";
import { z } from "zod";

export type CheckResult = {
  name: string;
  ok: boolean;
  errors: string[];
};

export type LaunchCheckReport = {
  ok: boolean;
  checks: CheckResult[];
};

const LEGAL_PAGE_FILES = [
  "src/app/privacy/page.tsx",
  "src/app/terms/page.tsx",
  "src/app/cookies/page.tsx",
  "src/app/accessibility/page.tsx",
] as const;

const DRAFT_SOURCE_FILES = [...LEGAL_PAGE_FILES, "src/components/legal-page.tsx"];

export const REQUIRED_LAUNCH_FILES = [
  "docs/legal/operator.yaml",
  "docs/legal/accessibility.yaml",
  "claims.yaml",
  "docs/analytics/inventory.json",
  "analytics.schema.json",
  "public/.well-known/security.txt",
  ...LEGAL_PAGE_FILES,
] as const;

const OPERATOR_PATH = "docs/legal/operator.yaml";
const ACCESSIBILITY_PATH = "docs/legal/accessibility.yaml";
const CLAIMS_PATH = "claims.yaml";
const INVENTORY_PATH = "docs/analytics/inventory.json";
const SCHEMA_PATH = "analytics.schema.json";
const SECURITY_TXT_PATH = "public/.well-known/security.txt";

const PLACEHOLDER_REGEX = /\[(?:SOURCE_NEEDED|UNVERIFIED_INPUT|TODO|TBD)\b[^\]]*\]/gi;
const DRAFT_MARKER_REGEX = /\b(?:not ready for launch|template draft)\b/gi;
const MAX_SECURITY_TXT_AGE_MS = 366 * 24 * 60 * 60 * 1000;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const ISO_DATE_TIME_PATTERN =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;
const BASELINE_VENDOR_IDS = ["vercel-web-analytics", "vercel-speed-insights"] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function uniqueMatches(text: string, regex: RegExp): string[] {
  return Array.from(new Set(text.match(regex) ?? []));
}

export function findPlaceholderTokens(text: string): string[] {
  return uniqueMatches(text, PLACEHOLDER_REGEX);
}

export function findDraftMarkers(text: string): string[] {
  return uniqueMatches(text, DRAFT_MARKER_REGEX).map((marker) => marker.toLowerCase());
}

function collectPlaceholderErrors(value: unknown, pathLabel: string): string[] {
  if (typeof value === "string") {
    return findPlaceholderTokens(value).map(
      (token) => `${pathLabel}: unresolved placeholder ${token}`,
    );
  }

  if (Array.isArray(value)) {
    return value.flatMap((item, index) => collectPlaceholderErrors(item, `${pathLabel}[${index}]`));
  }

  if (isRecord(value)) {
    return Object.entries(value).flatMap(([key, nested]) =>
      collectPlaceholderErrors(nested, `${pathLabel}.${key}`),
    );
  }

  return [];
}

function formatZodIssues(error: z.ZodError): string[] {
  return error.issues.map((issue) => {
    const field = issue.path.length > 0 ? issue.path.map(String).join(".") : "root";
    return `${field}: ${issue.message}`;
  });
}

function parseIsoDate(value: string): Date | null {
  if (!ISO_DATE_PATTERN.test(value)) {
    return null;
  }

  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    return null;
  }

  return parsed;
}

function parseIsoDateTime(value: string): Date | null {
  if (!ISO_DATE_TIME_PATTERN.test(value)) {
    return null;
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function startOfUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function isEmailAddress(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isValidHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.length > 0;
  } catch {
    return false;
  }
}

function isPosthogEuEndpoint(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.hostname.startsWith("eu.") &&
      url.hostname.endsWith("posthog.com")
    );
  } catch {
    return false;
  }
}

function isConsentGate(value: string): boolean {
  return /(cmp|cookiebot|cookieyes|axeptio)/i.test(value);
}

const nonEmptyString = z.string().trim().min(1, "Must not be empty.");
const httpsUrlSchema = z
  .string()
  .trim()
  .refine((value) => isValidHttpsUrl(value), "Must be an https URL.");
const emailOrHttpsSchema = z
  .string()
  .trim()
  .refine(
    (value) => isEmailAddress(value) || isValidHttpsUrl(value),
    "Must be an email address or https URL.",
  );
const isoDateSchema = z
  .string()
  .trim()
  .refine((value) => parseIsoDate(value) !== null, "Must be an ISO date (YYYY-MM-DD).");

const operatorProfileSchema = z
  .object({
    operator: z
      .object({
        legal_name: nonEmptyString,
        trading_name: nonEmptyString,
        entity_type: nonEmptyString,
        registration_number: nonEmptyString,
        vat_id: nonEmptyString,
        registered_address: nonEmptyString,
        business_address: nonEmptyString,
        country: z
          .string()
          .trim()
          .regex(/^[A-Z]{2}$/, "Must be an ISO 3166-1 alpha-2 country code."),
        representative: nonEmptyString,
      })
      .strict(),
    contacts: z
      .object({
        privacy: emailOrHttpsSchema,
        security: emailOrHttpsSchema,
        accessibility: emailOrHttpsSchema,
        legal: emailOrHttpsSchema,
        dpo: z
          .string()
          .trim()
          .refine(
            (value) =>
              isEmailAddress(value) || isValidHttpsUrl(value) || /^not required\b/i.test(value),
            "Must be an email address, https URL, or 'Not required: <reason>'.",
          ),
      })
      .strict(),
    legal_inputs: z
      .object({
        retention: nonEmptyString,
        dpa: nonEmptyString,
        eaa_scope: nonEmptyString,
        legal_signoff: nonEmptyString,
      })
      .strict(),
  })
  .strict();

export function validateOperatorProfile(data: unknown): string[] {
  const errors = collectPlaceholderErrors(data, "operator");
  const parsed = operatorProfileSchema.safeParse(data);
  if (!parsed.success) {
    errors.push(...formatZodIssues(parsed.error));
  }
  return errors;
}

const claimSchema = z
  .object({
    id: nonEmptyString,
    claim: nonEmptyString,
    source_url: httpsUrlSchema,
    retrieved_at: isoDateSchema,
    owner: nonEmptyString,
    legal_basis: nonEmptyString,
    approved_by: nonEmptyString,
    expires_at: isoDateSchema,
  })
  .strict();

const claimsRegisterSchema = z
  .object({
    claims: z.array(claimSchema),
  })
  .strict();

export function validateClaimsRegister(data: unknown, now: Date): string[] {
  const errors = collectPlaceholderErrors(data, "claims");
  const parsed = claimsRegisterSchema.safeParse(data);
  if (!parsed.success) {
    errors.push(...formatZodIssues(parsed.error));
    return errors;
  }

  const today = startOfUtcDay(now).getTime();
  const seenIds = new Set<string>();

  for (const claim of parsed.data.claims) {
    if (seenIds.has(claim.id)) {
      errors.push(`claims.${claim.id}: duplicate claim id.`);
    }
    seenIds.add(claim.id);

    const retrieved = parseIsoDate(claim.retrieved_at);
    const expires = parseIsoDate(claim.expires_at);

    if (retrieved && retrieved.getTime() > today) {
      errors.push(`claims.${claim.id}: retrieved_at must not be in the future.`);
    }
    if (expires && expires.getTime() < today) {
      errors.push(`claims.${claim.id}: claim expired on ${claim.expires_at}.`);
    }
    if (retrieved && expires && expires.getTime() < retrieved.getTime()) {
      errors.push(`claims.${claim.id}: expires_at must not precede retrieved_at.`);
    }
  }

  return errors;
}

const auditSchema = z
  .object({
    date: isoDateSchema,
    auditor: nonEmptyString,
    report_url: httpsUrlSchema,
  })
  .strict();

const accessibilitySchema = z
  .object({
    statement_url: z
      .string()
      .trim()
      .refine(
        (value) => value === "/accessibility" || isValidHttpsUrl(value),
        "Must be /accessibility or an https URL.",
      ),
    conformance_status: z.enum(["not_assessed", "audit_in_progress", "audited"]),
    target_standard: nonEmptyString,
    feedback_channel: z
      .string()
      .trim()
      .refine(
        (value) => isEmailAddress(value) || isValidHttpsUrl(value),
        "Must be an accessible email address or https form URL.",
      ),
    acknowledge_business_days: z.number().int().min(1).max(2),
    substantive_response_business_days: z.number().int().min(1).max(10),
    last_reviewed_at: isoDateSchema,
    audit: auditSchema.nullable(),
    uses_overlay: z.literal(false),
  })
  .strict();

export function validateAccessibilityCommitments(data: unknown, now: Date): string[] {
  const errors = collectPlaceholderErrors(data, "accessibility");
  const parsed = accessibilitySchema.safeParse(data);
  if (!parsed.success) {
    errors.push(...formatZodIssues(parsed.error));
    return errors;
  }

  const value = parsed.data;
  const today = startOfUtcDay(now).getTime();
  const reviewed = parseIsoDate(value.last_reviewed_at);

  if (reviewed && reviewed.getTime() > today) {
    errors.push("accessibility: last_reviewed_at must not be in the future.");
  }

  if (!/WCAG\s*2\.2/i.test(value.target_standard) || !/\bAA\b/.test(value.target_standard)) {
    errors.push("accessibility: target_standard must reference WCAG 2.2 Level AA.");
  }

  if (value.conformance_status === "audited") {
    if (!value.audit) {
      errors.push("accessibility: audited status requires audit date, auditor and report_url.");
    } else {
      const auditDate = parseIsoDate(value.audit.date);
      if (auditDate && auditDate.getTime() > today) {
        errors.push("accessibility: audit.date must not be in the future.");
      }
    }
  } else if (value.audit !== null) {
    errors.push("accessibility: audit details must be null until conformance_status is audited.");
  }

  return errors;
}

const vendorSchema = z
  .object({
    id: z
      .string()
      .trim()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Must be kebab-case."),
    name: nonEmptyString,
    purpose: nonEmptyString,
    enabled: z.boolean(),
    requires_consent: z.boolean(),
    cookies: z.boolean(),
    sends_pii: z.literal(false),
    data_region: nonEmptyString,
    redaction: nonEmptyString,
    consent_gate: nonEmptyString.optional(),
    endpoint: httpsUrlSchema.optional(),
    notes: nonEmptyString.optional(),
  })
  .strict();

const analyticsInventorySchema = z
  .object({
    version: z.literal(1),
    updated_at: isoDateSchema,
    vendors: z.array(vendorSchema).min(1),
  })
  .strict();

export function validateAnalyticsInventory(data: unknown): string[] {
  const errors = collectPlaceholderErrors(data, "analytics");
  const parsed = analyticsInventorySchema.safeParse(data);
  if (!parsed.success) {
    errors.push(...formatZodIssues(parsed.error));
    return errors;
  }

  const inventory = parsed.data;
  const seenIds = new Set<string>();
  const vendorsById = new Map<string, (typeof inventory.vendors)[number]>();

  for (const vendor of inventory.vendors) {
    if (seenIds.has(vendor.id)) {
      errors.push(`analytics.vendors: duplicate vendor id "${vendor.id}".`);
    }
    seenIds.add(vendor.id);
    vendorsById.set(vendor.id, vendor);

    if (vendor.cookies && !vendor.requires_consent) {
      errors.push(
        `analytics.${vendor.id}: cookie-setting vendors must require consent in the inventory.`,
      );
    }

    if (vendor.enabled) {
      if (vendor.requires_consent) {
        if (!vendor.consent_gate) {
          errors.push(`analytics.${vendor.id}: enabled consent-gated vendor needs consent_gate.`);
        } else if (!isConsentGate(vendor.consent_gate)) {
          errors.push(
            `analytics.${vendor.id}: consent_gate must name a CMP (Cookiebot, CookieYes, Axeptio or equivalent).`,
          );
        }
      }

      if (vendor.endpoint && !isValidHttpsUrl(vendor.endpoint)) {
        errors.push(`analytics.${vendor.id}: endpoint must be an https URL.`);
      }
    }

    if (vendor.id === "posthog-cloud-eu" && vendor.enabled) {
      if (!vendor.requires_consent || !vendor.cookies) {
        errors.push("analytics.posthog-cloud-eu: must remain consent-gated and cookie-based.");
      }
      if (!vendor.endpoint || !isPosthogEuEndpoint(vendor.endpoint)) {
        errors.push("analytics.posthog-cloud-eu: endpoint must use an EU PostHog host.");
      }
      if (!vendor.consent_gate || !isConsentGate(vendor.consent_gate)) {
        errors.push("analytics.posthog-cloud-eu: a named CMP consent gate is required.");
      }
      if (!/replay/i.test(vendor.redaction) || !/mask/i.test(vendor.redaction)) {
        errors.push(
          "analytics.posthog-cloud-eu: redaction must document input masking and replay restrictions.",
        );
      }
      if (!/\beu\b/i.test(vendor.data_region)) {
        errors.push("analytics.posthog-cloud-eu: data_region must be EU.");
      }
    }
  }

  for (const baselineId of BASELINE_VENDOR_IDS) {
    const vendor = vendorsById.get(baselineId);
    if (!vendor) {
      errors.push(`analytics.vendors: baseline vendor "${baselineId}" is missing.`);
      continue;
    }
    if (!vendor.enabled) {
      errors.push(`analytics.${baselineId}: baseline analytics must stay enabled.`);
    }
    if (vendor.requires_consent || vendor.cookies) {
      errors.push(
        `analytics.${baselineId}: baseline analytics must remain cookieless and consent-free.`,
      );
    }
    if (!/beforeSend/i.test(vendor.redaction)) {
      errors.push(`analytics.${baselineId}: redaction must document the beforeSend hook.`);
    }
  }

  return errors;
}

export function validateAnalyticsSchema(data: unknown): string[] {
  const errors: string[] = [];

  if (!isRecord(data)) {
    return ["analytics.schema.json must be a JSON object."];
  }

  if (typeof data.$schema !== "string" || !data.$schema.includes("2020-12")) {
    errors.push("analytics.schema.json: $schema must reference JSON Schema draft 2020-12.");
  }

  if (data.type !== "object") {
    errors.push("analytics.schema.json: root type must be object.");
  }

  const required = Array.isArray(data.required) ? data.required : [];
  for (const key of ["version", "updated_at", "vendors"]) {
    if (!required.includes(key)) {
      errors.push(`analytics.schema.json: root required must include "${key}".`);
    }
  }

  const properties = isRecord(data.properties) ? data.properties : {};
  const version = isRecord(properties.version) ? properties.version : {};
  if (version.const !== 1) {
    errors.push("analytics.schema.json: properties.version.const must be 1.");
  }

  const vendors = isRecord(properties.vendors) ? properties.vendors : {};
  const items = isRecord(vendors.items) ? vendors.items : {};
  const itemProperties = isRecord(items.properties) ? items.properties : {};
  const itemRequired = Array.isArray(items.required) ? items.required : [];

  for (const key of [
    "id",
    "name",
    "purpose",
    "enabled",
    "requires_consent",
    "cookies",
    "sends_pii",
    "data_region",
    "redaction",
  ]) {
    if (!itemRequired.includes(key)) {
      errors.push(`analytics.schema.json: vendor required must include "${key}".`);
    }
  }

  for (const key of [
    "id",
    "name",
    "purpose",
    "enabled",
    "requires_consent",
    "cookies",
    "sends_pii",
    "data_region",
    "redaction",
    "consent_gate",
    "endpoint",
    "notes",
  ]) {
    if (!(key in itemProperties)) {
      errors.push(`analytics.schema.json: vendor properties must include "${key}".`);
    }
  }

  const sendsPii = isRecord(itemProperties.sends_pii) ? itemProperties.sends_pii : {};
  if (sendsPii.const !== false) {
    errors.push("analytics.schema.json: sends_pii.const must be false.");
  }

  return errors;
}

export function validateSecurityTxt(text: string, now: Date): string[] {
  const errors: string[] = [];

  for (const token of findPlaceholderTokens(text)) {
    errors.push(`security.txt: unresolved placeholder ${token}`);
  }

  const fields = new Map<string, string[]>();
  const lines = text.split(/\r?\n/);

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (line.length === 0 || line.startsWith("#")) {
      return;
    }

    const match = /^([A-Za-z][A-Za-z0-9-]*):\s*(.*)$/.exec(line);
    if (!match) {
      errors.push(`security.txt:${index + 1}: expected "Field: value".`);
      return;
    }

    const field = match[1].toLowerCase();
    const value = match[2].trim();
    if (value.length === 0) {
      errors.push(`security.txt:${index + 1}: ${match[1]} must not be empty.`);
      return;
    }

    const existing = fields.get(field) ?? [];
    existing.push(value);
    fields.set(field, existing);
  });

  const contacts = fields.get("contact") ?? [];
  if (contacts.length === 0) {
    errors.push("security.txt: at least one Contact field is required.");
  }
  for (const contact of contacts) {
    const isMailto =
      contact.startsWith("mailto:") && isEmailAddress(contact.slice("mailto:".length));
    if (!isMailto && !isValidHttpsUrl(contact)) {
      errors.push(`security.txt: Contact "${contact}" must be a mailto: email or an https URL.`);
    }
  }

  const expiresValues = fields.get("expires") ?? [];
  if (expiresValues.length !== 1) {
    errors.push("security.txt: exactly one Expires field is required.");
  } else {
    const expires = parseIsoDateTime(expiresValues[0]);
    if (!expires) {
      errors.push("security.txt: Expires must be an ISO 8601 date-time with timezone.");
    } else {
      if (expires.getTime() <= now.getTime()) {
        errors.push("security.txt: Expires must be in the future.");
      }
      if (expires.getTime() > now.getTime() + MAX_SECURITY_TXT_AGE_MS) {
        errors.push("security.txt: Expires must be within the next 366 days.");
      }
    }
  }

  const policyValues = fields.get("policy") ?? [];
  const canonicalValues = fields.get("canonical") ?? [];
  if (policyValues.length === 0 && canonicalValues.length === 0) {
    errors.push("security.txt: a Policy or Canonical field is required.");
  }
  for (const value of [...policyValues, ...canonicalValues]) {
    if (!isValidHttpsUrl(value)) {
      errors.push("security.txt: Policy and Canonical values must be https URLs.");
    }
  }

  return errors;
}

function toCheck(name: string, errors: string[]): CheckResult {
  return { name, ok: errors.length === 0, errors };
}

function parseYamlForCheck(
  relativePath: string,
  validate: (data: unknown) => string[],
  contents: Map<string, string>,
): string[] {
  const text = contents.get(relativePath);
  if (text === undefined) {
    return [`Cannot validate ${relativePath}: file is missing.`];
  }

  let data: unknown;
  try {
    data = parseYaml(text);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return [`${relativePath}: invalid YAML: ${message}`];
  }

  return validate(data);
}

function parseJsonForCheck(
  relativePath: string,
  contents: Map<string, string>,
): { data?: unknown; errors: string[] } {
  const text = contents.get(relativePath);
  if (text === undefined) {
    return { errors: [`Cannot validate ${relativePath}: file is missing.`] };
  }

  try {
    return { data: JSON.parse(text) as unknown, errors: [] };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { errors: [`${relativePath}: invalid JSON: ${message}`] };
  }
}

export function validateLaunchReadiness(
  rootDir: string,
  options: { now?: Date } = {},
): LaunchCheckReport {
  const now = options.now ?? new Date();
  const contents = new Map<string, string>();
  const missingErrors: string[] = [];

  for (const relativePath of REQUIRED_LAUNCH_FILES) {
    const absolutePath = path.join(rootDir, relativePath);
    try {
      contents.set(relativePath, readFileSync(absolutePath, "utf8"));
    } catch {
      missingErrors.push(`Missing required file: ${relativePath}`);
    }
  }

  const checks: CheckResult[] = [toCheck("required-files", missingErrors)];

  const placeholderErrors: string[] = [];
  for (const relativePath of REQUIRED_LAUNCH_FILES) {
    const text = contents.get(relativePath);
    if (text === undefined) {
      continue;
    }
    for (const token of findPlaceholderTokens(text)) {
      placeholderErrors.push(`${relativePath}: unresolved placeholder ${token}`);
    }
  }

  for (const relativePath of DRAFT_SOURCE_FILES) {
    let text = contents.get(relativePath);
    if (text === undefined) {
      const absolutePath = path.join(rootDir, relativePath);
      if (!existsSync(absolutePath)) {
        continue;
      }
      text = readFileSync(absolutePath, "utf8");
    }
    for (const marker of findDraftMarkers(text)) {
      placeholderErrors.push(`${relativePath}: draft marker still present ("${marker}")`);
    }
  }
  checks.push(toCheck("placeholders-and-drafts", placeholderErrors));

  checks.push(
    toCheck(
      "operator-profile",
      parseYamlForCheck(OPERATOR_PATH, validateOperatorProfile, contents),
    ),
  );

  checks.push(
    toCheck(
      "claims-register",
      parseYamlForCheck(CLAIMS_PATH, (data) => validateClaimsRegister(data, now), contents),
    ),
  );

  checks.push(
    toCheck(
      "accessibility-statement",
      parseYamlForCheck(
        ACCESSIBILITY_PATH,
        (data) => validateAccessibilityCommitments(data, now),
        contents,
      ),
    ),
  );

  const inventoryResult = parseJsonForCheck(INVENTORY_PATH, contents);
  checks.push(
    toCheck("analytics-inventory", [
      ...inventoryResult.errors,
      ...(inventoryResult.data === undefined
        ? []
        : validateAnalyticsInventory(inventoryResult.data)),
    ]),
  );

  const schemaResult = parseJsonForCheck(SCHEMA_PATH, contents);
  checks.push(
    toCheck("analytics-schema", [
      ...schemaResult.errors,
      ...(schemaResult.data === undefined ? [] : validateAnalyticsSchema(schemaResult.data)),
    ]),
  );

  const securityTxt = contents.get(SECURITY_TXT_PATH);
  checks.push(
    toCheck(
      "security-txt",
      securityTxt === undefined
        ? [`Cannot validate ${SECURITY_TXT_PATH}: file is missing.`]
        : validateSecurityTxt(securityTxt, now),
    ),
  );

  return { ok: checks.every((check) => check.ok), checks };
}
