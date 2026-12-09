<script setup lang="ts">
import type { FacturaDetalle } from "~/types/crm/factura";
import {
    listarFacturasEnEspera,
    alternarEsperaFactura,
} from "~/services/crm/facturas";

definePageMeta({ layout: "crm", middleware: "crm-auth" });
useSeoMeta({ title: "Pedidos en espera — RLCMS", robots: "noindex" });

const router = useRouter();
const { showAlert } = useCrmStore();

const rows = ref<FacturaDetalle[]>([]);
const loading = ref(false);

async function load() {
    loading.value = true;
    try {
        rows.value = await listarFacturasEnEspera();
    } catch (e) {
        showAlert(
            e instanceof Error ? e.message : "Error al cargar pedidos en espera",
            "error",
        );
    } finally {
        loading.value = false;
    }
}

/** PED-09: quitar de espera */
async function liberar(f: FacturaDetalle) {
    try {
        await alternarEsperaFactura(f.id, false);
        showAlert(`Factura ${f.numero ?? f.id} liberada`);
        await load();
    } catch (e) {
        showAlert(e instanceof Error ? e.message : "Error al actualizar", "error");
    }
}

function abrirDetalle(f: FacturaDetalle) {
    router.push(`/crm/factura/${f.id}`);
}

function lineas(f: FacturaDetalle): string {
    return (f.factura_productos ?? [])
        .map((l) => `${l.cantidad}× ${l.especificacion || "producto"}`)
        .join(", ");
}

onMounted(() => {
    load();
});
</script>

<template>
    <div>
        <PageHeader
            titulo="Pedidos en espera"
            descripcion="Facturas marcadas en espera (PED-08/09)"
        />

        <div class="flex justify-end mb-3">
            <CrmBtn text="Actualizar" variant="ghost" @click="load" />
        </div>

        <CrmTable
            :columns="[
                { key: 'numero', label: 'Factura' },
                { key: 'fecha', label: 'Fecha' },
                {
                    key: 'cliente',
                    label: 'Cliente',
                    render: (r: FacturaDetalle) =>
                        r.cliente
                            ? `${r.cliente.codigo} — ${r.cliente.nombre}`
                            : '—',
                },
                { key: 'mesa', label: 'Mesa' },
                {
                    key: 'empleado',
                    label: 'Empleado',
                    render: (r: FacturaDetalle) => r.empleado?.nombre ?? '—',
                },
                {
                    key: 'lineas',
                    label: 'Pedido',
                    render: (r: FacturaDetalle) => lineas(r),
                },
                {
                    key: 'total',
                    label: 'Total',
                    render: (r: FacturaDetalle) =>
                        formatUSD(Number(r.total)),
                },
            ]"
            :rows="(rows as unknown[])"
            :loading="loading"
            empty-text="No hay pedidos en espera"
        >
            <template #actions="{ row }">
                <div class="flex justify-end gap-3">
                    <button
                        class="text-sm underline text-[#522711]"
                        @click="abrirDetalle(row as FacturaDetalle)"
                    >
                        Abrir
                    </button>
                    <button
                        class="text-sm underline text-[#522711]"
                        @click="liberar(row as FacturaDetalle)"
                    >
                        Quitar de espera
                    </button>
                </div>
            </template>
        </CrmTable>
    </div>
</template>
