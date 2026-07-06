import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

/** True when real Supabase credentials are configured via environment vars. */
export const isSupabaseConfigured = Boolean(url && anonKey);

/**
 * A lazily-created Supabase client. Returns `null` when credentials are absent
 * so the app can transparently fall back to the in-memory demo store.
 */
let client: SupabaseClient | null = null;
export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  if (!client) {
    client = createClient(url as string, anonKey as string, {
      auth: { persistSession: true, autoRefreshToken: true },
    });
  }
  return client;
}
