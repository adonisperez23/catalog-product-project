import tailwindcss from "@tailwindcss/vite"; // https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
    compatibilityDate: "2025-07-15",
    devtools: { enabled: true },
    vite: {
        plugins: [tailwindcss()],
    },
    css:['~/assets/css/main.css'],
    components: [
        { path: "~/components/global", global: true },
        { path: "~/components", pathPrefix: false },
    ],
    imports: {
        dirs: ["composables/**", "utils/**"],
    },
    runtimeConfig: {
        public: {
            supabaseUrl: process.env.NUXT_PUBLIC_SUPABASE_URL || "",
            supabaseAnonKey: process.env.NUXT_PUBLIC_SUPABASE_ANON_KEY || "",
            crmApiBase: process.env.NUXT_PUBLIC_CRM_API_BASE || "http://localhost:8000",
        },
    },
    app: {
        head: {
            htmlAttrs: { lang: "es" },
            link: [{ rel: "canonical", href: "https://loscincosabores.com" }],
        },
    },
    nitro: {
        prerender: {
            // Rutas dinámicas del CRM se resuelven en cliente (SPA fallback)
            ignore: [/\/crm\/factura\//, /\/crm\/clientes\//, /\/crm\/productos\//, /\/crm\/egresos\//],
        },
    },
    routeRules: {
        // Rutas con params dinámicos: fallback al shell en hosting estático
        "/crm/factura/**": { prerender: false },
        "/crm/**": { ssr: true },
    },
});
