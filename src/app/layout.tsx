import type { Metadata } from "next";
import { AnalyticsProviders } from "@/components/analytics-providers";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getPublicEnv } from "@/lib/env";
import "./globals.css";

export function generateMetadata(): Metadata {
  const { NEXT_PUBLIC_SITE_URL } = getPublicEnv();

  return {
    metadataBase: new URL(NEXT_PUBLIC_SITE_URL),
    title: {
      default: "Project Template",
      template: "%s | Project Template",
    },
    description:
      "Production-minded Next.js starter with Supabase SSR, Sentry, privacy-aware analytics, tests and launch compliance gates.",
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full">
      <body className="flex min-h-full flex-col antialiased">
        <a
          href="#main-content"
          className="sr-only rounded-md bg-background px-4 py-2 text-sm font-medium text-foreground shadow focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:outline-2 focus:outline-offset-2 focus:outline-ring"
        >
          Skip to main content
        </a>
        <SiteHeader />
        {children}
        <SiteFooter />
        <AnalyticsProviders />
      </body>
    </html>
  );
}
