import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * The one Supabase client this app has.
 *
 * It carries the service_role key, which bypasses RLS, so it may only ever be
 * imported by server code: `server-only` turns an accidental import from a
 * client component into a build error instead of a leaked key.
 */
export function createServerClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Supabase is not configured: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are both required.",
    );
  }

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
