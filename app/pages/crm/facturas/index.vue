<script setup lang="ts">
import type { Factura } from "~/types/crm/factura";
import { listarFacturas } from "~/services/crm/facturas";

definePageMeta({ layout: "crm", middleware: "crm-auth" });
useSeoMeta({ title: "Facturas — RLCMS", robots: "noindex" });

const router = useRouter();
const { showAlert } = useCrmStore();

// FAC-09: listado paginado
const rows = ref<Factura[]>([]);
const page = ref(1);
const perPage = 10;
const total = ref(0);
const loading = ref(false);
const busqueda = ref("");
const filtro = ref<string>(""); // "" | "espera" | "credito" | "contado"

async function load() {
    loading.value = true;
    try {
        const res = await listarFacturas(page.value, perPage, {
            busqueda: busqueda.value || undefined,
            espera: filtro.value === "espera" ? true : undefined,
            credito:
                filtro.value === "credito"
                    ? true
                    : filtro.value === "contado"
                      ? false
                      : undefined,
        });
        rows.value = res.data;
        total.value = res.total;
    } catch (e) {
        showAlert(e instanceof Error ? e.message : "Error al cargar facturas", "error");
    } finally {
        loading.value = false;
    }
}

function applyFilters() {
    page.value = 1;
    load();
}

function onPage(p: number) {
    page.value = p;
    load();
}

function abrir(f: Factura) {
    router.push(`/crm/factura/${f.id}`);
}

const columns = [
    { key: "numero", label: "Número" },
    { key: "fecha", label: "Fecha" },
    {
        key: "cliente",
        label: "Cliente",
        render: (r: Factura & { cliente?: { nombre: string } | null }) =>
            r.cliente?.nombre ?? "—",
    },
    { key: "mesa", label: "Mesa" },
    {
        key: "total",
        label: "Total",
        render: (r: Factura) => formatUSD(Number(r.total)),
    },
    {
        key: "credito",
        label: "Tipo",
        render: (r: Factura) => (r.credito ? "Crédito" : "Contado"),
    },
    {
        key: "espera",
        label: "Estado",
        render: (r: Factura) => (r.espera ? "En espera" : "Emitida"),
    },
];

onMounted(() => {
    load();
});
</script>

<template>
    <div>
        <PageHeader
            titulo="Facturas"
            descripcion="Listado de facturas emitidas (FAC-09)"
        />

        <div class="flex flex-wrap gap-3 items-end justify-between mb-4">
            <div class="flex flex-wrap gap-3 items-end">
                <CrmInput
                    v-model="busqueda"
                    label="Buscar por número"
                    placeholder="F-1001…"
                    @keyup.enter="applyFilters"
                />
                <CrmSelect
                    :model-value="filtro"
                    label="Filtro"
                    :options="[
                        { value: '', label: 'Todas' },
                        { value: 'espera', label: 'En espera' },
                        { value: 'credito', label: 'Crédito' },
                        { value: 'contado', label: 'Contado' },
                    ]"
                    @update:model-value="
                        filtro = String($event ?? '');
                        applyFilters();
                    "
                />
                <CrmBtn text="Buscar" variant="ghost" @click="applyFilters" />
            </div>
        </div>

        <CrmTable
            :columns="columns"
            :rows="rows"
            :loading="loading"
            empty-text="No hay facturas"
        >
            <template #actions="{ row }">
                <div class="flex justify-end">
                    <button
                        class="text-sm underline text-[#522711]"
                        @click="abrir(row as Factura)"
                    >
                        Ver detalle
                    </button>
                </div>
            </template>
        </CrmTable>

        <CrmPagination
            v-model:page="page"
            :per-page="perPage"
            :total="total"
            @update:page="onPage"
        />
    </div>
</template>
