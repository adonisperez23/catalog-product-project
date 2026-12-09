/**
 * Guard de rutas del CRM (AUT-03, EMP-04, FIN-07).
 * En SSR/prerender no redirige (estático); la validación corre en cliente.
 */
export default defineNuxtRouteMiddleware(async (to) => {
    // Durante generate/SSR no hay sesión real: dejar que el cliente decida
    if (import.meta.server) return;

    const { ensureReady, state, isAuthenticated, isAdmin } = useCrmAuth();
    await ensureReady();

    const isLogin = to.path === "/crm/login";

    if (isLogin) {
        if (isAuthenticated.value) {
            return navigateTo("/crm");
        }
        return;
    }

    if (!isAuthenticated.value) {
        return navigateTo("/crm/login");
    }

    const ADMIN_PATHS = [
        "/crm/empleados",
        "/crm/estadistica",
        "/crm/configuracion",
    ];
    const needsAdmin = ADMIN_PATHS.some(
        (p) => to.path === p || to.path.startsWith(`${p}/`),
    );

    if (needsAdmin && !isAdmin.value) {
        return navigateTo("/crm");
    }

    if (state.value.ready && !state.value.session) {
        return navigateTo("/crm/login");
    }
});
