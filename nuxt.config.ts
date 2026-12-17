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
            erpApiBase: process.env.NUXT_PUBLIC_ERP_API_BASE || "http://localhost:8000",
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
            // Rutas dinámicas del ERP se resuelven en cliente (SPA fallback)
            ignore: [/\/erp\/factura\//, /\/erp\/clientes\//, /\/erp\/productos\//, /\/erp\/egresos\//],
        },
    },
    routeRules: {
        // Rutas con params dinámicos: fallback al shell en hosting estático
        "/erp/factura/**": { prerender: false },
        "/erp/**": { ssr: true },
    },
});
