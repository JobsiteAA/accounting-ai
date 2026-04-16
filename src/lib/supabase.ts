import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    "[Supabase] Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. " +
      "Add them to .env to connect to your Supabase project. Running in mock mode."
  );
}

// We use an untyped client here for broad compatibility.
// In production, run `npx supabase gen types typescript --project-id <id>`
// and import the generated Database type to get full type safety.
export const supabase = createClient(
  supabaseUrl || "https://placeholder.supabase.co",
  supabaseAnonKey || "placeholder",
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
  }
);

export const IS_SUPABASE_CONFIGURED = !!(
  supabaseUrl &&
  supabaseAnonKey &&
  supabaseUrl !== "https://placeholder.supabase.co"
);

export const USE_MOCK =
  import.meta.env.VITE_USE_MOCK_API === "true" || !IS_SUPABASE_CONFIGURED;
