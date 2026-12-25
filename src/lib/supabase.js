import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase =
  supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          autoRefreshToken: false,
          detectSessionInUrl: true,
          flowType: "pkce",
          persistSession: false,
          storage:
            typeof window === "undefined" ? undefined : window.sessionStorage,
        },
      })
    : null;

export const isSupabaseConfigured = Boolean(supabase);

export const getSupabaseClient = () => {
  if (!supabase) {
    throw new Error(
      "Supabase Auth is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.",
    );
  }
  return supabase;
};
