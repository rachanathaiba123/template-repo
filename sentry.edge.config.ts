import * as Sentry from "@sentry/nextjs";
import { privacySafeDataCollection } from "@/lib/observability/sentry-data-collection";

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn) {
  Sentry.init({
    dsn,
    enabled: process.env.NODE_ENV === "production",
    environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV,
    tracesSampleRate: 0,
    dataCollection: privacySafeDataCollection,
  });
}
