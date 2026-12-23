import { describe, expect, it } from "vitest";
import { hasSupabaseEnv, parsePublicEnv } from "@/lib/env";

describe("public env parsing", () => {
  it("falls back to localhost and treats empty strings as unset", () => {
    const env = parsePublicEnv({
      NEXT_PUBLIC_SITE_URL: "",
      NEXT_PUBLIC_SUPABASE_URL: "",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "  ",
      NEXT_PUBLIC_SENTRY_DSN: "",
    });

    expect(env.NEXT_PUBLIC_SITE_URL).toBe("http://localhost:3000");
    expect(env.NEXT_PUBLIC_SUPABASE_URL).toBeUndefined();
    expect(env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY).toBeUndefined();
    expect(env.NEXT_PUBLIC_SENTRY_DSN).toBeUndefined();
    expect(hasSupabaseEnv(env)).toBe(false);
  });

  it("accepts valid Supabase and site configuration", () => {
    const env = parsePublicEnv({
      NEXT_PUBLIC_SITE_URL: "https://example.com",
      NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_example",
    });

    expect(env.NEXT_PUBLIC_SITE_URL).toBe("https://example.com");
    expect(hasSupabaseEnv(env)).toBe(true);
  });

  it("rejects malformed URLs at the boundary", () => {
    expect(() => parsePublicEnv({ NEXT_PUBLIC_SITE_URL: "not-a-url" })).toThrow();
    expect(() => parsePublicEnv({ NEXT_PUBLIC_SUPABASE_URL: "ftp://example.com" })).toThrow();
  });
});
