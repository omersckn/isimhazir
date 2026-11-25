import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/types/database";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL, isSupabaseConfigured } from "@/lib/supabase/env";

// Tarayıcı istemcisi (tekil). Oturum çerezlerde tutulur ve otomatik yenilenir.
export function getSupabase() {
  if (!isSupabaseConfigured) throw new Error("Supabase yapılandırılmamış.");
  return createBrowserClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
}
