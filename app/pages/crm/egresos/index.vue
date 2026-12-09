<script setup lang="ts">
import type { Egreso, EgresoConEmpleado } from "~/types/crm/egreso";
import type { Profile } from "~/types/crm/auth";
import type { Producto } from "~/types/crm/producto";
import {
    listarEgresos,
    crearEgreso,
    editarEgreso,
    eliminarEgreso,
} from "~/services/crm/egresos";
import { listarTodosEmpleados } from "~/services/crm/empleados";

definePageMeta({ layout: "crm", middleware: "crm-auth" });
useSeoMeta({ title: "Egresos — RLCMS", robots: "noindex" });

const { showAlert } = useCrmStore();

// Listado paginado con filtros (EGR-03)
const rows = ref<EgresoConEmpleado[]>([]);
const page = ref(1);
const perPage = 10;
const total = ref(0);
const loading = ref(false);
const filtroDesde = ref("");
const filtroHasta = ref("");
const filtroEmpleado = ref<string>("");

const empleados = ref<Profile[]>([]);
const productos = ref<Producto[]>([]);

async function load() {
    loading.value = true;
    try {
        const res = await listarEgresos(page.value, perPage, {
            desde: filtroDesde.value || undefined,
            hasta: filtroHasta.value || undefined,
            empleado_id: filtroEmpleado.value || undefined,
        });
        rows.value = res.data;
        total.value = res.total;
    } catch (e) {
        showAlert(e instanceof Error ? e.message : "Error al cargar egresos", "error");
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

async function ensureCatalogos() {
    if (empleados.value.length === 0) empleados.value = await listarTodosEmpleados();
    if (productos.value.length === 0) {
        const { data } = await useCrmApi().list<Producto>("producto", {
            range: false,
            order: { column: "descripcion" },
        });
        productos.value = data;
    }
}

// Modal alta/edición (EGR-01, EGR-02)
const modalOpen = ref(false);
const modalMode = ref<"create" | "edit">("create");
const saving = ref(false);
const formError = ref("");
const form = ref<Partial<Egreso>>(emptyForm());
const formProductos = ref<number[]>([]);

function emptyForm(): Partial<Egreso> {
    const hoy = new Date().toISOString().slice(0, 10);
    return {
        empleado_id: undefined,
        momento: "",
        costo_unitario: 0,
        cantidad: 1,
        fecha: hoy,
    };
}

async function openCreate() {
    modalMode.value = "create";
    formError.value = "";
    form.value = emptyForm();
    formProductos.value = [];
    modalOpen.value = true;
    await ensureCatalogos();
}

function openEdit(row: EgresoConEmpleado) {
    modalMode.value = "edit";
    formError.value = "";
    form.value = {
        empleado_id: row.empleado_id,
        momento: row.momento,
        costo_unitario: row.costo_unitario,
        cantidad: row.cantidad,
        fecha: row.fecha,
    };
    formProductos.value = (row.egreso_productos ?? []).map((p) => p.producto_id);
    modalOpen.value = true;
    void ensureCatalogos();
}

function toggleProducto(id: number) {
    const i = formProductos.value.indexOf(id);
    if (i >= 0) formProductos.value.splice(i, 1);
    else formProductos.value.push(id);
}

async function save() {
    saving.value = true;
    formError.value = "";
    try {
        const f = form.value;
        const momento = String(f.momento ?? "").trim();
        if (!momento) throw new Error("El concepto (momento) es obligatorio");
        if (!f.empleado_id) throw new Error("Selecciona un empleado");
        if (!f.fecha) throw new Error("La fecha es obligatoria");
        const costo = Number(f.costo_unitario ?? 0);
        const cantidad = Number(f.cantidad ?? 0);
        if (costo < 0) throw new Error("Costo inválido");
        if (!(cantidad > 0)) throw new Error("La cantidad debe ser mayor a 0");
        const payload = {
            empleado_id: String(f.empleado_id),
            momento,
            costo_unitario: costo,
            cantidad,
            fecha: String(f.fecha),
        };
        if (modalMode.value === "create") {
            await crearEgreso(payload as Egreso, formProductos.value);
        } else {
            await editarEgreso(Number(f.id), payload, formProductos.value);
        }
        showAlert(modalMode.value === "create" ? "Egreso registrado" : "Egreso actualizado");
        modalOpen.value = false;
        await load();
    } catch (e) {
        formError.value = e instanceof Error ? e.message : "Error al guardar";
    } finally {
        saving.value = false;
    }
}

// Borrado con confirmación (NF-05)
const deleteTarget = ref<EgresoConEmpleado | null>(null);
const deleting = ref(false);

async function confirmDelete() {
    if (!deleteTarget.value) return;
    deleting.value = true;
    try {
        await eliminarEgreso(deleteTarget.value.id);
        showAlert("Egreso eliminado");
        deleteTarget.value = null;
        await load();
    } catch (e) {
        showAlert(e instanceof Error ? e.message : "No se pudo eliminar", "error");
        deleteTarget.value = null;
    } finally {
        deleting.value = false;
    }
}

const columns = [
    { key: "fecha", label: "Fecha" },
    { key: "momento", label: "Concepto" },
    {
        key: "empleado",
        label: "Empleado",
        render: (r: EgresoConEmpleado) => r.empleado?.nombre ?? "—",
    },
    { key: "cantidad", label: "Cant." },
    {
        key: "costo_unitario",
        label: "Costo unit.",
        render: (r: EgresoConEmpleado) => formatUSD(Number(r.costo_unitario)),
    },
    {
        key: "total",
        label: "Total",
        render: (r: EgresoConEmpleado) =>
            formatUSD(Number(r.costo_unitario) * Number(r.cantidad)),
    },
    {
        key: "productos",
        label: "Productos",
        render: (r: EgresoConEmpleado) =>
            (r.egreso_productos ?? [])
                .map((p) => p.producto?.descripcion ?? "—")
                .join(", ") || "—",
    },
];

onMounted(async () => {
    await Promise.all([load(), ensureCatalogos()]);
});
</script>

<template>
    <div>
        <PageHeader
            titulo="Egresos"
            descripcion="Compras y egresos del negocio (EGR-01..05)"
        />

        <!-- Filtros -->
        <div class="flex flex-wrap gap-3 items-end justify-between mb-4">
            <div class="flex flex-wrap gap-3 items-end">
                <CrmInput
                    v-model="filtroDesde"
                    label="Desde"
                    type="date"
                    @update:model-value="applyFilters"
                />
                <CrmInput
                    v-model="filtroHasta"
                    label="Hasta"
                    type="date"
                    @update:model-value="applyFilters"
                />
                <CrmSelect
                    :model-value="filtroEmpleado"
                    label="Empleado (EGR-04)"
                    :options="[
                        { value: '', label: 'Todos' },
                        ...empleados.map((e) => ({
                            value: e.id,
                            label: e.nombre,
                        })),
                    ]"
                    @update:model-value="
                        filtroEmpleado = String($event ?? '');
                        applyFilters();
                    "
                />
            </div>
            <CrmBtn text="+ Nuevo egreso" @click="openCreate" />
        </div>

        <CrmTable
            :columns="columns"
            :rows="rows"
            :loading="loading"
            empty-text="No hay egresos registrados"
        >
            <template #actions="{ row }">
                <div class="flex justify-end gap-3">
                    <button
                        class="text-sm underline text-[#522711]"
                        @click="openEdit(row as EgresoConEmpleado)"
                    >
                        Editar
                    </button>
                    <button
                        class="text-sm underline text-[#C62828]"
                        @click="deleteTarget = row as EgresoConEmpleado"
                    >
                        Eliminar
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

        <!-- Modal alta/edición -->
        <CrmModal
            :open="modalOpen"
            :title="modalMode === 'create' ? 'Nuevo egreso' : 'Editar egreso'"
            :loading="saving"
            confirm-text="Guardar"
            @confirm="save"
            @cancel="modalOpen = false"
        >
            <div class="flex flex-col gap-3">
                <CrmInput v-model="form.momento" label="Concepto" required />
                <CrmSelect
                    :model-value="form.empleado_id ?? null"
                    label="Empleado"
                    required
                    :options="
                        empleados.map((e) => ({ value: e.id, label: e.nombre }))
                    "
                    @update:model-value="form.empleado_id = String($event)"
                />
                <div class="grid grid-cols-2 gap-3">
                    <CrmInput
                        :model-value="String(form.costo_unitario ?? 0)"
                        label="Costo unitario ($)"
                        type="number"
                        min="0"
                        step="0.01"
                        @update:model-value="form.costo_unitario = Number($event)"
                    />
                    <CrmInput
                        :model-value="String(form.cantidad ?? 1)"
                        label="Cantidad"
                        type="number"
                        min="0"
                        step="0.01"
                        @update:model-value="form.cantidad = Number($event)"
                    />
                </div>
                <CrmInput
                    v-model="form.fecha"
                    label="Fecha"
                    type="date"
                    required
                />

                <!-- Productos asociados (M2M) -->
                <div>
                    <p class="text-sm font-medium mb-2">Productos asociados</p>
                    <div
                        class="max-h-[160px] overflow-auto border border-[#522711]/30 rounded-[6px] p-3 flex flex-col gap-2"
                    >
                        <label
                            v-for="p in productos"
                            :key="p.id"
                            class="flex items-center gap-2 text-sm"
                        >
                            <input
                                type="checkbox"
                                :checked="formProductos.includes(p.id)"
                                @change="toggleProducto(p.id)"
                            />
                            {{ p.descripcion }}
                        </label>
                        <p
                            v-if="productos.length === 0"
                            class="text-sm opacity-60"
                        >
                            Sin productos registrados
                        </p>
                    </div>
                </div>

                <p v-if="formError" class="text-[#C62828] text-sm">{{ formError }}</p>
            </div>
        </CrmModal>

        <!-- Confirmar borrado -->
        <CrmModal
            :open="!!deleteTarget"
            title="Eliminar egreso"
            danger
            confirm-text="Eliminar"
            :loading="deleting"
            @confirm="confirmDelete"
            @cancel="deleteTarget = null"
        >
            <p class="text-sm">
                ¿Seguro que deseas eliminar el egreso
                <strong>{{ deleteTarget?.momento }}</strong
                >? Esta acción no se puede deshacer.
            </p>
        </CrmModal>
    </div>
</template>
