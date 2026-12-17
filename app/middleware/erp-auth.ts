/**
 * Guard de rutas del ERP (AUT-03, EMP-04, FIN-07).
 * En SSR/prerender no redirige (estático); la validación corre en cliente.
 */
export default defineNuxtRouteMiddleware(async (to) => {
    // Durante generate/SSR no hay sesión real: dejar que el cliente decida
    if (import.meta.server) return;

    const { ensureReady, state, isAuthenticated, isAdmin } = useErpAuth();
    await ensureReady();

    const isLogin = to.path === "/erp/login";

    if (isLogin) {
        if (isAuthenticated.value) {
            return navigateTo("/erp");
        }
        return;
    }

    if (!isAuthenticated.value) {
        return navigateTo("/erp/login");
    }

    const ADMIN_PATHS = [
        "/erp/empleados",
        "/erp/estadistica",
        "/erp/configuracion",
    ];
    const needsAdmin = ADMIN_PATHS.some(
        (p) => to.path === p || to.path.startsWith(`${p}/`),
    );

    if (needsAdmin && !isAdmin.value) {
        return navigateTo("/erp");
    }

    if (state.value.ready && !state.value.session) {
        return navigateTo("/erp/login");
    }
});
