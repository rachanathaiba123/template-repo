import { describe, expect, it } from "vitest";
import {
  redactAnalyticsEvent,
  redactAnalyticsUrl,
  redactVitalEvent,
} from "@/lib/analytics-redaction";

describe("analytics redaction", () => {
  it("strips query strings and fragments from absolute URLs", () => {
    expect(redactAnalyticsUrl("https://example.com/pricing?email=a@b.c#plans")).toBe(
      "https://example.com/pricing",
    );
  });

  it("keeps relative paths usable and strips their query strings", () => {
    expect(redactAnalyticsUrl("/docs/getting-started?token=secret")).toBe("/docs/getting-started");
  });

  it.each([
    "/api/health",
    "/auth/callback?code=123",
    "/login",
    "/account/settings",
    "/billing",
    "/checkout",
    "/reset-password?token=abc",
  ])("drops sensitive route %s", (url) => {
    expect(redactAnalyticsUrl(url)).toBeNull();
  });

  it("drops events for sensitive routes while preserving other event fields", () => {
    expect(redactAnalyticsEvent({ type: "pageview", url: "/billing?plan=pro" })).toBeNull();
    expect(
      redactAnalyticsEvent({
        type: "pageview",
        url: "https://example.com/about?utm_source=test",
      }),
    ).toEqual({ type: "pageview", url: "https://example.com/about" });
  });

  it("redacts speed insights routes and drops sensitive routes", () => {
    expect(
      redactVitalEvent({
        type: "vital",
        url: "https://example.com/docs?x=1",
        route: "/docs?x=1",
      }),
    ).toEqual({ type: "vital", url: "https://example.com/docs", route: "/docs" });

    expect(
      redactVitalEvent({
        type: "vital",
        url: "https://example.com/login",
        route: "/login",
      }),
    ).toBeNull();
  });
});
