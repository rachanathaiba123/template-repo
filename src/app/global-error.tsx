"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          background: "#ffffff",
          color: "#171717",
          fontFamily: "system-ui, -apple-system, sans-serif",
          margin: 0,
          padding: "3rem 1.5rem",
        }}
      >
        <main style={{ margin: "0 auto", maxWidth: "36rem" }}>
          <h1 style={{ fontSize: "1.75rem", marginBottom: "0.75rem" }}>Something went wrong</h1>
          <p style={{ lineHeight: 1.6, marginBottom: "1.25rem" }}>
            An unexpected error was recorded. Please try again or return to the home page.
          </p>
          {error.digest ? (
            <p
              style={{
                color: "#525252",
                fontFamily: "ui-monospace, monospace",
                fontSize: "0.875rem",
              }}
            >
              Error reference: {error.digest}
            </p>
          ) : null}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- global-error replaces the root layout; a plain anchor forces a clean reload. */}
          <a href="/" style={{ color: "#171717", fontWeight: 600 }}>
            Return to home
          </a>
        </main>
      </body>
    </html>
  );
}
