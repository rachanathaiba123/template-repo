"use client";

import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { redactAnalyticsEvent, redactVitalEvent } from "@/lib/analytics-redaction";

export function AnalyticsProviders() {
  return (
    <>
      <Analytics beforeSend={(event) => redactAnalyticsEvent(event)} />
      <SpeedInsights beforeSend={(event) => redactVitalEvent(event)} />
    </>
  );
}
