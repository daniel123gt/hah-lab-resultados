import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Placeholder para que el build funcione sin .env; en runtime usar variables reales
export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || "https://placeholder.supabase.co";
export const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY || "placeholder-key";

export const supabase: SupabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
