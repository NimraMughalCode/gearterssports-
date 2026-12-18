import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/**
 * Creates a request-scoped Supabase client authenticated with a user's JWT
 * so Postgres Row Level Security (auth.uid() / public.is_admin()) is enforced.
 */
export function createServerSupabase(accessToken) {
  const options = accessToken
    ? {
        global: {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        },
      }
    : {};

  return createClient(supabaseUrl, supabaseAnonKey, {
    ...options,
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

/**
 * Creates a backend Supabase client using SUPABASE_SERVICE_ROLE_KEY when set
 * (needed for public webhook/unsubscribe endpoints once strict RLS is enabled),
 * falling back to anon if not yet configured.
 */
export function createServiceSupabase() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || supabaseAnonKey;
  return createClient(supabaseUrl, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

/**
 * Verifies Bearer JWT from an incoming Next.js Route Request and ensures
 * the authenticated user holds role === 'admin' in public.profiles.
 */
export async function requireAdminFromRequest(req) {
  const authHeader = req.headers.get("authorization") || "";
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const accessToken = match?.[1]?.trim();

  if (!accessToken) {
    return {
      errorResponse: new Response(
        JSON.stringify({ error: "Unauthorized: Missing administrator session token" }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      ),
    };
  }

  const supabase = createServerSupabase(accessToken);
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser(accessToken);

  if (authError || !user) {
    return {
      errorResponse: new Response(
        JSON.stringify({ error: "Unauthorized: Invalid or expired session" }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      ),
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, email, full_name, role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile || profile.role !== "admin") {
    return {
      errorResponse: new Response(
        JSON.stringify({ error: "Forbidden: Administrator privileges required" }),
        { status: 403, headers: { "Content-Type": "application/json" } }
      ),
    };
  }

  return { user, profile, supabase, accessToken };
}
