"use client";
import type { SupabaseClient } from "@supabase/supabase-js";

export const SUPABASE_CONFIGURED = !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

let client: Promise<SupabaseClient> | null = null;

/**
 * Supabase-Client – wird erst beim ersten Gebrauch nachgeladen (~80 KB weniger beim Seitenaufruf).
 * Ohne Konfiguration: null (Demo-Modus ohne Backend).
 */
export async function getSupabaseBrowser(): Promise<SupabaseClient | null> {
  if (!SUPABASE_CONFIGURED) return null;
  client ??= import("@supabase/ssr").then(({ createBrowserClient }) =>
    createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!),
  );
  return client;
}
