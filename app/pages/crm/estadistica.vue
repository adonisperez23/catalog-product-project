<script setup lang="ts">
import type {
    EgresoResumen,
    FacturaResumen,
    IngresosFecha,
    TotalesDia,
} from "~/types/crm/estadistica";
import type { TasaDivisa } from "~/types/crm/factura";
import {
    getIngresos,
    getFacturasResumen,
    getEgresosResumen,
    getTotalesDia,
} from "~/services/crm/estadisticas";
import { tasaService } from "~/services/crm/configuracion";

definePageMeta({ layout: "crm", middleware: "crm-auth" });
useSeoMeta({ title: "Finanzas — RLCMS", robots: "noindex" });

const { showAlert } = useCrmStore();

// Rango de fechas compartido (FIN-01/03/04)
const hoy = new Date().toISOString().slice(0, 10);
const desde = ref(hoy);
const hasta = ref(hoy);
const loading = ref(false);

// FIN-01
const ingresos = ref<IngresosFecha[]>([]);
const totalesDia = ref<TotalesDia[]>([]);

// FIN-02
const facturas = ref<FacturaResumen[]>([]);
const facturasPage = ref(1);
const facturasTotal = ref(0);
const filtroCliente = ref("");
const filtroCredito = ref("");

// FIN-03
const egresos = ref<EgresoResumen[]>([]);
const egresosPage = ref(1);
const egresosTotal = ref(0);
const filtroEmpleado = ref("");

const perPage = 10;

async function load() {
    loading.value = true;
    try {
        const [ing, tot, fac, egr] = await Promise.all([
            getIngresos({ desde: desde.value, hasta: hasta.value }),
            getTotalesDia(desde.value, hasta.value),
            getFacturasResumen(facturasPage.value, perPage, {
                desde: desde.value,
                hasta: hasta.value,
                cliente: filtroCliente.value || undefined,
                credito:
                    filtroCredito.value === ""
                        ? undefined
                        : filtroCredito.value === "true",
            }),
            getEgresosResumen(egresosPage.value, perPage, {
                desde: desde.value,
                hasta: hasta.value,
                empleado: filtroEmpleado.value || undefined,
            }),
        ]);
        ingresos.value = ing;
        totalesDia.value = tot;
        facturas.value = fac.data;
        facturasTotal.value = fac.total;
        egresos.value = egr.data;
        egresosTotal.value = egr.total;
    } catch (e) {
        showAlert(e instanceof Error ? e.message : "Error al cargar estadísticas", "error");
    } finally {
        loading.value = false;
    }
}

const resumen = computed(() => {
    const totalFacturas = ingresos.value.reduce((a, i) => a + Number(i.facturas), 0);
    const totalIngresos = ingresos.value.reduce((a, i) => a + Number(i.total), 0);
    const totalEgresos = egresos.value.reduce((a, e) => a + Number(e.costo_total), 0);
    const platos = totalesDia.value.reduce((a, t) => a + Number(t.platos_vendidos), 0);
    const bebidas = totalesDia.value.reduce((a, t) => a + Number(t.bebidas_vendidas), 0);
    const paraLlevar = totalesDia.value.reduce((a, t) => a + Number(t.sin_mesa), 0);
    return { totalFacturas, totalIngresos, totalEgresos, platos, bebidas, paraLlevar };
});

// FIN-06: tasa de divisas
const tasa = ref<TasaDivisa | null>(null);
const tasaInput = ref("");
const tasaSaving = ref(false);

async function cargarTasa() {
    try {
        tasa.value = await tasaService.vigente();
        tasaInput.value = String(tasa.value?.tasa ?? "");
    } catch {
        tasa.value = null;
    }
}

async function guardarTasa() {
    const valor = Number(tasaInput.value);
    if (!(valor > 0)) {
        showAlert("La tasa debe ser mayor a 0", "error");
        return;
    }
    tasaSaving.value = true;
    try {
        tasa.value = await tasaService.actualizar(valor);
        showAlert("Tasa actualizada");
    } catch (e) {
        showAlert(e instanceof Error ? e.message : "Error al actualizar tasa", "error");
    } finally {
        tasaSaving.value = false;
    }
}

onMounted(() => {
    load();
    cargarTasa();
});
</script>

<template>
    <div>
        <PageHeader
            titulo="Finanzas y estadísticas"
            descripcion="Ingresos, egresos, totales y tasa — solo administrador (FIN-01..07)"
        />

        <!-- Rango + tasa -->
        <div
            class="flex flex-wrap gap-4 items-end justify-between mb-6 bg-white border border-[#522711]/20 rounded-[12px] p-4"
        >
            <div class="flex flex-wrap gap-3 items-end">
                <CrmInput
                    v-model="desde"
                    label="Desde"
                    type="date"
                    @update:model-value="load"
                />
                <CrmInput
                    v-model="hasta"
                    label="Hasta"
                    type="date"
                    @update:model-value="load"
                />
                <CrmBtn text="Consultar" variant="ghost" :loading="loading" @click="load" />
            </div>

            <!-- FIN-06 -->
            <div class="flex gap-2 items-end">
                <CrmInput
                    v-model="tasaInput"
                    label="Tasa Bs/$ (FIN-06)"
                    type="number"
                    min="0"
                    step="0.01"
                />
                <CrmBtn
                    text="Actualizar"
                    :loading="tasaSaving"
                    @click="guardarTasa"
                />
            </div>
        </div>

        <!-- KPIs (FIN-01/04) -->
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mb-6">
            <div class="bg-white border border-[#522711]/20 rounded-[12px] p-4">
                <p class="text-sm opacity-70">Ingresos (rango)</p>
                <p class="text-xl font-medium">
                    {{ formatUSD(resumen.totalIngresos) }}
                </p>
                <p class="text-sm opacity-70">
                    {{ resumen.totalFacturas }} facturas
                </p>
            </div>
            <div class="bg-white border border-[#522711]/20 rounded-[12px] p-4">
                <p class="text-sm opacity-70">Egresos (rango)</p>
                <p class="text-xl font-medium">
                    {{ formatUSD(resumen.totalEgresos) }}
                </p>
            </div>
            <div class="bg-white border border-[#522711]/20 rounded-[12px] p-4">
                <p class="text-sm opacity-70">Balance</p>
                <p class="text-xl font-medium">
                    {{
                        formatUSD(resumen.totalIngresos - resumen.totalEgresos)
                    }}
                </p>
            </div>
            <div class="bg-white border border-[#522711]/20 rounded-[12px] p-4">
                <p class="text-sm opacity-70">Platos vendidos</p>
                <p class="text-xl font-medium">{{ resumen.platos }}</p>
            </div>
            <div class="bg-white border border-[#522711]/20 rounded-[12px] p-4">
                <p class="text-sm opacity-70">Bebidas vendidas</p>
                <p class="text-xl font-medium">{{ resumen.bebidas }}</p>
            </div>
            <div class="bg-white border border-[#522711]/20 rounded-[12px] p-4">
                <p class="text-sm opacity-70">Para llevar (sin mesa)</p>
                <p class="text-xl font-medium">{{ resumen.paraLlevar }}</p>
            </div>
        </div>

        <!-- FIN-01: ingresos por día -->
        <div class="mb-6">
            <h4 class="mb-2">Ingresos por día (FIN-01)</h4>
            <CrmTable
                :columns="[
                    { key: 'dia', label: 'Día' },
                    { key: 'facturas', label: 'Facturas' },
                    {
                        key: 'subtotal',
                        label: 'Subtotal',
                        render: (r: IngresosFecha) => formatUSD(Number(r.subtotal)),
                    },
                    {
                        key: 'total',
                        label: 'Total',
                        render: (r: IngresosFecha) => formatUSD(Number(r.total)),
                    },
                    { key: 'a_credito', label: 'A crédito' },
                ]"
                :rows="(ingresos as unknown[])"
                :loading="loading"
                empty-text="Sin ingresos en el rango"
            />
        </div>

        <!-- FIN-02: facturas -->
        <div class="mb-6">
            <div class="flex flex-wrap gap-3 items-end justify-between mb-2">
                <h4>Facturas (FIN-02)</h4>
                <div class="flex gap-3 items-end">
                    <CrmInput
                        v-model="filtroCliente"
                        label="Cliente"
                        placeholder="Nombre…"
                        @keyup.enter="
                            facturasPage = 1;
                            load();
                        "
                    />
                    <CrmSelect
                        :model-value="filtroCredito"
                        label="Crédito"
                        :options="[
                            { value: '', label: 'Todos' },
                            { value: 'true', label: 'A crédito' },
                            { value: 'false', label: 'Contado' },
                        ]"
                        @update:model-value="
                            filtroCredito = String($event ?? '');
                            facturasPage = 1;
                            load();
                        "
                    />
                    <CrmBtn
                        text="Filtrar"
                        variant="ghost"
                        @click="
                            facturasPage = 1;
                            load();
                        "
                    />
                </div>
            </div>
            <CrmTable
                :columns="[
                    { key: 'numero', label: 'Número' },
                    { key: 'dia', label: 'Día' },
                    { key: 'cliente', label: 'Cliente' },
                    { key: 'empleado', label: 'Empleado' },
                    {
                        key: 'credito',
                        label: 'Tipo',
                        render: (r: FacturaResumen) =>
                            r.credito ? 'Crédito' : 'Contado',
                    },
                    {
                        key: 'total',
                        label: 'Total',
                        render: (r: FacturaResumen) => formatUSD(Number(r.total)),
                    },
                ]"
                :rows="(facturas as unknown[])"
                :loading="loading"
                empty-text="Sin facturas en el rango"
            />
            <CrmPagination
                v-model:page="facturasPage"
                :per-page="perPage"
                :total="facturasTotal"
                @update:page="load"
            />
        </div>

        <!-- FIN-03: egresos -->
        <div>
            <div class="flex flex-wrap gap-3 items-end justify-between mb-2">
                <h4>Egresos (FIN-03)</h4>
                <div class="flex gap-3 items-end">
                    <CrmInput
                        v-model="filtroEmpleado"
                        label="Empleado"
                        placeholder="Nombre…"
                        @keyup.enter="
                            egresosPage = 1;
                            load();
                        "
                    />
                    <CrmBtn
                        text="Filtrar"
                        variant="ghost"
                        @click="
                            egresosPage = 1;
                            load();
                        "
                    />
                </div>
            </div>
            <CrmTable
                :columns="[
                    { key: 'fecha', label: 'Fecha' },
                    { key: 'momento', label: 'Concepto' },
                    { key: 'empleado', label: 'Empleado' },
                    { key: 'productos', label: 'Productos' },
                    { key: 'cantidad', label: 'Cant.' },
                    {
                        key: 'costo_total',
                        label: 'Costo total',
                        render: (r: EgresoResumen) =>
                            formatUSD(Number(r.costo_total)),
                    },
                ]"
                :rows="(egresos as unknown[])"
                :loading="loading"
                empty-text="Sin egresos en el rango"
            />
            <CrmPagination
                v-model:page="egresosPage"
                :per-page="perPage"
                :total="egresosTotal"
                @update:page="load"
            />
        </div>
    </div>
</template>
