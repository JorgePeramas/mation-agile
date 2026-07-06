import { getSupabase, isSupabaseConfigured } from '../lib/supabase';
import { MemoryStore } from './memoryStore';
import { SupabaseStore } from './supabaseStore';
import type { DataStore } from './store';
import { demoSeed } from './demoSeed';

let store: DataStore | null = null;

/**
 * Return the active {@link DataStore}. Uses Supabase when credentials are
 * present, otherwise a pre-seeded in-memory demo store so the app is fully
 * usable out of the box.
 */
export function getStore(): DataStore {
  if (!store) {
    const sb = getSupabase();
    store = sb ? new SupabaseStore(sb) : new MemoryStore(demoSeed());
  }
  return store;
}

/** Test/override hook: inject a specific store implementation. */
export function setStore(next: DataStore): void {
  store = next;
}

export { isSupabaseConfigured };
export type { DataStore };
