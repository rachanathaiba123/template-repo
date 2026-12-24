import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/types";
import { requireSupabaseEnv } from "@/lib/env";
import { getServerEnv } from "@/lib/env.server";

/**
 * Privileged client that bypasses row level security. Import it only from
 * server-only modules and never expose its key or results to the browser.
 */
export function createAdminClient() {
  const { url } = requireSupabaseEnv();
  const { SUPABASE_SERVICE_ROLE_KEY } = getServerEnv();

  if (!SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is not configured for the Supabase admin client.");
  }

  return createSupabaseClient<Database>(url, SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
