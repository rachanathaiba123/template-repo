"use client";

import { createBrowserClient } from "@supabase/ssr";
import { requireSupabaseEnv } from "@/lib/env";
import type { Database } from "@/lib/db/types";

export function createClient() {
  const { url, publishableKey } = requireSupabaseEnv();

  return createBrowserClient<Database>(url, publishableKey);
}
