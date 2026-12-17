<script setup lang="ts">
const { logout, isAdmin, state } = useErpAuth();
const { time, date } = useLiveClock();
const route = useRoute();

const open = ref(false);

const links = computed(() => {
    const items = [
        { to: "/erp", label: "Dashboard", exact: true },
        { to: "/erp/clientes", label: "Clientes" },
        { to: "/erp/productos", label: "Productos" },
        { to: "/erp/egresos", label: "Egresos" },
        { to: "/erp/pedidos/nuevo", label: "Nuevo pedido" },
        { to: "/erp/pedidos/espera", label: "En espera" },
        { to: "/erp/facturas", label: "Facturas" },
    ];
    if (isAdmin.value) {
        items.push({ to: "/erp/empleados", label: "Empleados" });
        items.push({ to: "/erp/estadistica", label: "Finanzas" });
        items.push({ to: "/erp/configuracion", label: "Configuración" });
    }
    return items;
});

function isActive(to: string, exact?: boolean) {
    return exact ? route.path === to : route.path.startsWith(to);
}

async function onLogout() {
    await logout();
}
</script>

<template>
    <div class="min-h-screen bg-[#FFFFF6] text-[#333333] flex flex-col">
        <!-- Header -->
        <header
            class="sticky top-0 z-30 bg-[#FBD288] border-b border-[#522711]/20"
        >
            <div
                class="flex items-center justify-between gap-4 px-4 sm:px-6 h-[64px] max-w-[1400px] mx-auto w-full"
            >
                <div class="flex items-center gap-3 min-w-0">
                    <button
                        class="sm:hidden p-2 rounded-[6px] border border-[#522711]"
                        aria-label="Menú"
                        @click="open = !open"
                    >
                        <span class="block w-5 h-[2px] bg-[#522711] mb-1" />
                        <span class="block w-5 h-[2px] bg-[#522711] mb-1" />
                        <span class="block w-5 h-[2px] bg-[#522711]" />
                    </button>
                    <NuxtLink to="/erp" class="flex items-center gap-2 min-w-0">
                        <img
                            src="/icons/family-logo.svg"
                            alt=""
                            height="36"
                            width="40"
                        />
                        <div class="min-w-0">
                            <h4 class="truncate">RLCMS</h4>
                            <h6 class="hidden sm:block opacity-80">
                                Los Cinco Mejores Sabores
                            </h6>
                        </div>
                    </NuxtLink>
                </div>

                <div class="hidden md:flex flex-col items-end">
                    <h5 class="font-medium capitalize">{{ date }}</h5>
                    <p class="tabular-nums text-sm">{{ time }}</p>
                </div>

                <div class="flex items-center gap-3">
                    <div class="hidden sm:flex flex-col items-end">
                        <h6 class="font-medium">
                            {{ state.user?.nombre }}
                        </h6>
                        <h6 class="opacity-70 capitalize">
                            {{ state.user?.rol }}
                        </h6>
                    </div>
                    <button
                        class="h-[40px] px-4 rounded-[6px] border border-[#522711] bg-[#FF4545] text-white text-sm font-medium hover:opacity-90"
                        @click="onLogout"
                    >
                        Cerrar sesión
                    </button>
                </div>
            </div>
        </header>

        <div class="flex flex-1 max-w-[1400px] mx-auto w-full">
            <!-- Sidebar -->
            <aside
                :class="[
                    'bg-[#FFFFF6] border-r border-[#522711]/15 w-[240px] shrink-0 p-4 flex-col gap-1',
                    open ? 'flex' : 'hidden sm:flex',
                ]"
                style="min-height: calc(100vh - 64px)"
            >
                <NuxtLink
                    v-for="link in links"
                    :key="link.to"
                    :to="link.to"
                    :class="[
                        'flex items-center h-[44px] px-3 rounded-[6px] text-sm font-medium no-underline transition-colors',
                        isActive(link.to, link.exact)
                            ? 'bg-[#FFBC0D] text-[#522711] border border-[#522711]'
                            : 'text-[#333333] hover:bg-[#FBD288]/50 border border-transparent',
                    ]"
                    @click="open = false"
                >
                    {{ link.label }}
                </NuxtLink>

                <div class="mt-auto pt-4 border-t border-[#522711]/10 md:hidden">
                    <p class="text-xs tabular-nums">{{ time }}</p>
                </div>
            </aside>

            <!-- Contenido -->
            <main class="flex-1 min-w-0 p-4 sm:p-6">
                <slot />
            </main>
        </div>

        <ErpAlert />
    </div>
</template>
