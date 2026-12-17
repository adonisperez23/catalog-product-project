<script setup lang="ts">
definePageMeta({
    layout: "erp",
    middleware: "erp-auth",
});

useSeoMeta({
    title: "Dashboard — RLCMS",
    robots: "noindex",
});

const { state } = useErpAuth();
const { setTasa } = useErpStore();
import { getTasaVigente } from "~/services/erp/facturas";

const tasa = ref<number | null>(null);

const cards = computed(() => [
    {
        to: "/erp/clientes",
        titulo: "Clientes",
        desc: "Registrar, editar y buscar clientes",
    },
    {
        to: "/erp/productos",
        titulo: "Productos",
        desc: "Catálogo, categorías y menús",
    },
    {
        to: "/erp/pedidos/nuevo",
        titulo: "Nuevo pedido",
        desc: "Armar pedido y facturar",
    },
    {
        to: "/erp/facturas",
        titulo: "Facturas",
        desc: "Listado, pagos y detalle",
    },
    {
        to: "/erp/egresos",
        titulo: "Egresos",
        desc: "Compras y gastos del negocio",
    },
    ...(state.value.user?.rol === "admin"
        ? [
              {
                  to: "/erp/empleados",
                  titulo: "Empleados",
                  desc: "Altas, listado y bajas",
              },
              {
                  to: "/erp/estadistica",
                  titulo: "Finanzas",
                  desc: "Ingresos, egresos y tasa",
              },
              {
                  to: "/erp/configuracion",
                  titulo: "Configuración",
                  desc: "Categorías, unidades, impuestos y más",
              },
          ]
        : []),
]);

onMounted(async () => {
    try {
        const t = await getTasaVigente();
        if (t) {
            tasa.value = Number(t.tasa);
            setTasa(Number(t.tasa));
        }
    } catch {
        /* sin tasa aún */
    }
});
</script>

<template>
    <div>
        <PageHeader
            :titulo="`Hola, ${state.user?.nombre ?? ''}`"
            descripcion="Accesos rápidos a los módulos del sistema"
        >
            <template #accion>
                <div
                    v-if="tasa"
                    class="flex items-center h-[40px] px-4 rounded-[6px] border border-[#522711]/40 bg-white text-sm"
                >
                    Tasa: <strong class="ml-1">${{ tasa }}</strong>
                </div>
            </template>
        </PageHeader>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <NuxtLink
                v-for="card in cards"
                :key="card.to"
                :to="card.to"
                class="block p-5 rounded-[12px] border border-[#522711]/20 bg-white no-underline text-[#333] hover:border-[#522711] hover:shadow-md transition-all hover:-translate-y-[2px]"
            >
                <h3 class="text-[#522711] mb-1">{{ card.titulo }}</h3>
                <p class="text-sm opacity-70">{{ card.desc }}</p>
            </NuxtLink>
        </div>
    </div>
</template>
