const SENSITIVE_PATH =
  /\/(?:api|auth|account|billing|checkout|login|logout|register|reset-password|signup)(?:\/|$)/i;

/**
 * Removes query strings and fragments and drops events for sensitive routes.
 * Returns null when the URL cannot be parsed or must not be reported.
 */
export function redactAnalyticsUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl, "http://localhost");
    if (SENSITIVE_PATH.test(parsed.pathname)) {
      return null;
    }

    const isAbsolute = /^[a-z][a-z\d+.-]*:\/\//i.test(rawUrl);
    return isAbsolute ? `${parsed.origin}${parsed.pathname}` : parsed.pathname;
  } catch {
    return null;
  }
}

export function redactAnalyticsEvent<T extends { url: string }>(event: T): T | null {
  const url = redactAnalyticsUrl(event.url);
  if (!url) {
    return null;
  }

  return { ...event, url };
}

export function redactVitalEvent<T extends { url: string; route?: string | null }>(
  event: T,
): T | null {
  const url = redactAnalyticsUrl(event.url);
  if (!url) {
    return null;
  }

  const route = typeof event.route === "string" ? redactAnalyticsUrl(event.route) : event.route;
  if (typeof event.route === "string" && route === null) {
    return null;
  }

  return { ...event, url, route };
}
