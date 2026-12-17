import type { Session, User } from "@supabase/supabase-js";
import type { LoginCredentials, Profile, SessionUser, UserRole } from "~/types/erp/auth";

type ErpAuthState = {
    session: Session | null;
    user: SessionUser | null;
    profile: Profile | null;
    ready: boolean;
    loading: boolean;
};

const state = ref<ErpAuthState>({
    session: null,
    user: null,
    profile: null,
    ready: false,
    loading: false,
});

let initPromise: Promise<void> | null = null;

async function loadProfile(userId: string): Promise<Profile | null> {
    const supabase = useSupabase();
    const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();
    return (data as Profile | null) ?? null;
}

function applySession(session: Session | null, profile: Profile | null) {
    state.value.session = session;
    state.value.profile = profile;
    const u: User | undefined = session?.user;
    state.value.user = u
        ? {
              id: u.id,
              email: u.email,
              nombre: profile?.nombre ?? (u.email ?? "Usuario"),
              usuario: profile?.usuario ?? (u.email?.split("@")[0] ?? "usuario"),
              rol: (profile?.rol ?? "empleado") as UserRole,
          }
        : null;
}

async function initAuth(): Promise<void> {
    if (initPromise) return initPromise;

    initPromise = (async () => {
        const supabase = useSupabase();
        const { data } = await supabase.auth.getSession();
        const session = data.session;
        const profile = session ? await loadProfile(session.user.id) : null;
        applySession(session, profile);

        supabase.auth.onAuthStateChange(
            async (_event: string, newSession: Session | null) => {
                const p = newSession
                    ? await loadProfile(newSession.user.id)
                    : null;
                applySession(newSession, p);
            },
        );

        state.value.ready = true;
    })();

    return initPromise;
}

export function useErpAuth() {
    const isAdmin = computed(() => state.value.user?.rol === "admin");
    const isAuthenticated = computed(() => !!state.value.session);

    async function login(credentials: LoginCredentials) {
        state.value.loading = true;
        try {
            const supabase = useSupabase();
            const { data, error } = await supabase.auth.signInWithPassword({
                email: credentials.usuario.includes("@")
                    ? credentials.usuario
                    : `${credentials.usuario}@local`,
                password: credentials.password,
            });
            if (error) throw error;
            const profile = data.user ? await loadProfile(data.user.id) : null;
            applySession(data.session, profile);
            return data;
        } finally {
            state.value.loading = false;
        }
    }

    /**
     * Login alternativo: si el backend expone un endpoint clásico
     * POST /apiegresos/authenticacion (AUT-01) con { usuario, password }.
     */
    async function loginApi(credentials: LoginCredentials) {
        state.value.loading = true;
        try {
            const config = useRuntimeConfig();
            const data = await $fetch<{
                token: string;
                usuario: string;
                administrador: boolean;
            }>(`${config.public.erpApiBase}/apiegresos/authenticacion`, {
                method: "POST",
                body: {
                    usuario: credentials.usuario,
                    password: credentials.password,
                },
            });
            // Guardar flag local de sesión (AUT-02 ampliado)
            if (data?.token) {
                localStorage.setItem("erp_token", data.token);
                localStorage.setItem("erp_usuario", data.usuario);
                localStorage.setItem(
                    "erp_administrador",
                    data.administrador ? "1" : "0",
                );
            }
            return data;
        } finally {
            state.value.loading = false;
        }
    }

    async function logout() {
        const supabase = useSupabase();
        await supabase.auth.signOut();
        applySession(null, null);
        localStorage.removeItem("erp_token");
        localStorage.removeItem("erp_usuario");
        localStorage.removeItem("erp_administrador");
        await navigateTo("/erp/login");
    }

    async function ensureReady() {
        if (!state.value.ready) await initAuth();
    }

    return {
        state,
        isAuthenticated,
        isAdmin,
        login,
        loginApi,
        logout,
        ensureReady,
        initAuth,
    };
}
