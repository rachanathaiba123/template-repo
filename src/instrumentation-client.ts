import * as Sentry from "@sentry/nextjs";
import { privacySafeDataCollection } from "@/lib/observability/sentry-data-collection";

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
const isProduction = process.env.NODE_ENV === "production";

if (dsn) {
  Sentry.init({
    dsn,
    enabled: isProduction,
    environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? process.env.NODE_ENV,
    tracesSampleRate: isProduction ? 0.1 : 0,
    dataCollection: privacySafeDataCollection,
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 0,
  });
}

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
