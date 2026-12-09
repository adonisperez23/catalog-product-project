import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

export function useSupabase(): SupabaseClient {
    if (client) return client;

    const config = useRuntimeConfig();
    const url = config.public.supabaseUrl;
    const key = config.public.supabaseAnonKey;

    if (!url || !key) {
        console.warn(
            "[supabase] NUXT_PUBLIC_SUPABASE_URL / NUXT_PUBLIC_SUPABASE_ANON_KEY no configurados",
        );
    }

    client = createClient(url || "https://placeholder.supabase.co", key || "anon", {
        auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true,
        },
    });

    return client;
}
