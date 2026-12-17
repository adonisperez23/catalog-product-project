<script setup lang="ts">
import type { Categoria, UnidadMedida, Menu } from "~/types/erp/producto";
import type { TipoCliente } from "~/types/erp/cliente";
import type { Impuesto, TasaDivisa, TipoPago } from "~/types/erp/factura";
import {
    categoriasService,
    unidadesService,
    tiposClienteService,
    tiposPagoService,
    impuestosService,
    tasaService,
    menusService,
} from "~/services/erp/configuracion";

definePageMeta({ layout: "erp", middleware: "erp-auth" });
useSeoMeta({ title: "Configuración — RLCMS", robots: "noindex" });

const { showAlert } = useErpStore();

type TabId =
    | "categorias"
    | "unidades"
    | "tipos-cliente"
    | "tipos-pago"
    | "impuestos"
    | "menus"
    | "tasa";

const tabs: { id: TabId; label: string }[] = [
    { id: "categorias", label: "Categorías" },
    { id: "unidades", label: "Unidades" },
    { id: "tipos-cliente", label: "Tipos de cliente" },
    { id: "tipos-pago", label: "Tipos de pago" },
    { id: "impuestos", label: "Impuestos" },
    { id: "menus", label: "Menús" },
    { id: "tasa", label: "Tasa de divisas" },
];

const tab = ref<TabId>("categorias");
const loading = ref(false);
const modalOpen = ref(false);
const modalMode = ref<"create" | "edit">("create");
const deleteTarget = ref<{ id: number | string; label: string } | null>(null);
const saving = ref(false);

// ---------------- Estado por catálogo ----------------
const categorias = ref<Categoria[]>([]);
const unidades = ref<UnidadMedida[]>([]);
const tiposCliente = ref<TipoCliente[]>([]);
const tiposPago = ref<TipoPago[]>([]);
const impuestos = ref<Impuesto[]>([]);
const menus = ref<
    (Menu & {
        menu_productos: { id: number; producto: { descripcion: string } | null }[];
    })[]
>([]);
const tasa = ref<TasaDivisa | null>(null);

// ---------------- Formularios ----------------
const form = ref<Record<string, unknown>>({});
const formError = ref("");

function openCreate() {
    modalMode.value = "create";
    formError.value = "";
    form.value = defaultForm(tab.value);
    modalOpen.value = true;
}

function openEdit(row: Record<string, unknown>) {
    modalMode.value = "edit";
    formError.value = "";
    form.value = { ...row };
    modalOpen.value = true;
}

function defaultForm(id: TabId): Record<string, unknown> {
    switch (id) {
        case "categorias":
            return { descripcion: "" };
        case "unidades":
            return { simbolo: "", descripcion: "" };
        case "tipos-cliente":
            return { nomenclatura: "", descripcion: "" };
        case "tipos-pago":
            return { descripcion: "", tasa: 1, referencia: false };
        case "impuestos":
            return { descripcion: "", valor: 0 };
        case "menus":
            return { descripcion: "" };
        case "tasa":
            return { tasa: Number(tasa.value?.tasa ?? 0) };
    }
}

async function loadTab() {
    loading.value = true;
    try {
        switch (tab.value) {
            case "categorias":
                categorias.value = await categoriasService.listar();
                break;
            case "unidades":
                unidades.value = await unidadesService.listar();
                break;
            case "tipos-cliente":
                tiposCliente.value = await tiposClienteService.listar();
                break;
            case "tipos-pago":
                tiposPago.value = await tiposPagoService.listar();
                break;
            case "impuestos":
                impuestos.value = await impuestosService.listar();
                break;
            case "menus":
                menus.value = await menusService.listar();
                break;
            case "tasa":
                tasa.value = await tasaService.vigente();
                break;
        }
    } catch (e) {
        showAlert(
            e instanceof Error ? e.message : "Error al cargar datos",
            "error",
        );
    } finally {
        loading.value = false;
    }
}

async function save() {
    saving.value = true;
    formError.value = "";
    try {
        const id = tab.value;
        const f = form.value;

        if (id === "categorias") {
            const d = String(f.descripcion ?? "").trim();
            if (!d) throw new Error("La descripción es obligatoria");
            if (modalMode.value === "create") {
                await categoriasService.crear({ descripcion: d });
            } else {
                await categoriasService.editar(Number(f.id), { descripcion: d });
            }
        } else if (id === "unidades") {
            const simbolo = String(f.simbolo ?? "").trim();
            const d = String(f.descripcion ?? "").trim();
            if (!simbolo || !d) throw new Error("Símbolo y descripción son obligatorios");
            if (simbolo.length > 3) throw new Error("Máximo 3 caracteres el símbolo");
            if (d.length > 15) throw new Error("Máximo 15 caracteres la descripción");
            if (modalMode.value === "create") {
                await unidadesService.crear({ simbolo, descripcion: d });
            } else {
                await unidadesService.editar(Number(f.id), { simbolo, descripcion: d });
            }
        } else if (id === "tipos-cliente") {
            const n = String(f.nomenclatura ?? "").trim();
            const d = String(f.descripcion ?? "").trim();
            if (!n || !d) throw new Error("Nomenclatura y descripción son obligatorios");
            if (n.length !== 1) throw new Error("La nomenclatura debe ser 1 carácter");
            if (d.length > 13) throw new Error("Máximo 13 caracteres");
            if (modalMode.value === "create") {
                await tiposClienteService.crear({ nomenclatura: n, descripcion: d });
            } else {
                await tiposClienteService.editar(Number(f.id), {
                    nomenclatura: n,
                    descripcion: d,
                });
            }
        } else if (id === "tipos-pago") {
            const d = String(f.descripcion ?? "").trim();
            const tasaVal = Number(f.tasa ?? 0);
            if (!d) throw new Error("La descripción es obligatoria");
            if (modalMode.value === "create") {
                await tiposPagoService.crear({
                    descripcion: d,
                    tasa: tasaVal,
                    referencia: Boolean(f.referencia),
                });
            } else {
                await tiposPagoService.editar(Number(f.id), {
                    descripcion: d,
                    tasa: tasaVal,
                    referencia: Boolean(f.referencia),
                });
            }
        } else if (id === "impuestos") {
            const d = String(f.descripcion ?? "").trim();
            const valor = Number(f.valor ?? 0);
            if (!d) throw new Error("La descripción es obligatoria");
            if (valor < 0 || valor > 100) throw new Error("Valor entre 0 y 100");
            if (modalMode.value === "create") {
                await impuestosService.crear({ descripcion: d, valor });
            } else {
                await impuestosService.editar(Number(f.id), { descripcion: d, valor });
            }
        } else if (id === "menus") {
            const d = String(f.descripcion ?? "").trim();
            if (!d) throw new Error("La descripción es obligatoria");
            if (d.length > 40) throw new Error("Máximo 40 caracteres");
            if (modalMode.value === "create") {
                await menusService.crear(d);
            } else {
                await menusService.editar(Number(f.id), d);
            }
        } else if (id === "tasa") {
            const t = Number(f.tasa ?? 0);
            if (!(t > 0)) throw new Error("La tasa debe ser mayor a 0");
            tasa.value = await tasaService.actualizar(t);
        }

        showAlert(
            modalMode.value === "create" ? "Registro creado" : "Registro actualizado",
        );
        modalOpen.value = false;
        await loadTab();
    } catch (e) {
        formError.value = e instanceof Error ? e.message : "Error al guardar";
    } finally {
        saving.value = false;
    }
}

async function confirmDelete() {
    if (!deleteTarget.value) return;
    saving.value = true;
    try {
        const id = deleteTarget.value.id;
        switch (tab.value) {
            case "categorias":
                await categoriasService.eliminar(Number(id));
                break;
            case "unidades":
                await unidadesService.eliminar(Number(id));
                break;
            case "tipos-cliente":
                await tiposClienteService.eliminar(Number(id));
                break;
            case "tipos-pago":
                await tiposPagoService.eliminar(Number(id));
                break;
            case "impuestos":
                await impuestosService.eliminar(Number(id));
                break;
            case "menus":
                await menusService.eliminar(Number(id));
                break;
            default:
                break;
        }
        showAlert("Registro eliminado");
        deleteTarget.value = null;
        await loadTab();
    } catch (e) {
        showAlert(
            e instanceof Error ? e.message : "No se pudo eliminar (¿en uso?)",
            "error",
        );
        deleteTarget.value = null;
    } finally {
        saving.value = false;
    }
}

function askDelete(row: Record<string, unknown>) {
    const label =
        String(
            row.descripcion ??
                row.nomenclatura ??
                row.simbolo ??
                row.id,
        );
    deleteTarget.value = { id: row.id as number | string, label };
}

// ---------------- Columnas por tab ----------------
const columns = computed(() => {
    switch (tab.value) {
        case "categorias":
            return [
                { key: "id", label: "ID" },
                { key: "descripcion", label: "Descripción" },
            ];
        case "unidades":
            return [
                { key: "simbolo", label: "Símbolo" },
                { key: "descripcion", label: "Descripción" },
            ];
        case "tipos-cliente":
            return [
                { key: "nomenclatura", label: "Nomenclatura" },
                { key: "descripcion", label: "Descripción" },
            ];
        case "tipos-pago":
            return [
                { key: "descripcion", label: "Descripción" },
                { key: "tasa", label: "Tasa" },
                {
                    key: "referencia",
                    label: "Pide referencia",
                    render: (r: { referencia: boolean }) =>
                        r.referencia ? "Sí" : "No",
                },
            ];
        case "impuestos":
            return [
                { key: "descripcion", label: "Descripción" },
                {
                    key: "valor",
                    label: "Valor %",
                    render: (r: { valor: number }) => `${r.valor}%`,
                },
                {
                    key: "id",
                    label: "Vigente",
                    render: (r: { id: number }) =>
                        r.id === impuestos.value[0]?.id ? "Sí" : "—",
                },
            ];
        case "menus":
            return [
                { key: "id", label: "ID" },
                { key: "descripcion", label: "Descripción" },
                {
                    key: "productos",
                    label: "Productos",
                    render: (r: { menu_productos?: unknown[] }) =>
                        String(r.menu_productos?.length ?? 0),
                },
            ];
        default:
            return [];
    }
});

const rows = computed<Record<string, unknown>[]>(() => {
    switch (tab.value) {
        case "categorias":
            return categorias.value;
        case "unidades":
            return unidades.value;
        case "tipos-cliente":
            return tiposCliente.value;
        case "tipos-pago":
            return tiposPago.value;
        case "impuestos":
            return impuestos.value;
        case "menus":
            return menus.value as Record<string, unknown>[];
        default:
            return [];
    }
});

watch(tab, () => {
    loadTab();
});

onMounted(() => {
    loadTab();
});
</script>

<template>
    <div>
        <PageHeader
            titulo="Configuración del sistema"
            descripcion="Catálogos base: categorías, unidades, impuestos, menús y tasa"
        />

        <!-- Tabs -->
        <div class="flex flex-wrap gap-2 mb-6">
            <button
                v-for="t in tabs"
                :key="t.id"
                :class="[
                    'h-[36px] px-4 rounded-full text-sm border transition-colors',
                    tab === t.id
                        ? 'bg-[#FFBC0D] border-[#522711] text-[#522711] font-medium'
                        : 'bg-white border-[#522711]/30 hover:border-[#522711]',
                ]"
                @click="tab = t.id"
            >
                {{ t.label }}
            </button>
        </div>

        <!-- Tasa de divisas (editor dedicado) -->
        <div
            v-if="tab === 'tasa'"
            class="max-w-[420px] bg-white border border-[#522711]/20 rounded-[12px] p-6 flex flex-col gap-4"
        >
            <div>
                <h4>Tasa vigente</h4>
                <p class="text-sm opacity-70">
                    {{
                        tasa
                            ? `Actual: $1 = Bs ${Number(tasa.tasa).toFixed(2)} (${tasa.fecha})`
                            : "Sin tasa registrada"
                    }}
                </p>
            </div>
            <ErpInput
                :model-value="String(form.tasa ?? '')"
                label="Nueva tasa (Bs por USD)"
                type="number"
                min="0"
                step="0.01"
                required
                @update:model-value="form.tasa = $event"
            />
            <p v-if="formError" class="text-[#C62828] text-sm">{{ formError }}</p>
            <ErpBtn
                text="Actualizar tasa"
                :loading="saving"
                @click="
                    modalMode = 'create';
                    save();
                "
            />
        </div>

        <!-- Tablas de catálogos -->
        <template v-else>
            <div class="flex justify-end mb-3">
                <ErpBtn text="+ Nuevo" @click="openCreate" />
            </div>

            <ErpTable
                :columns="columns"
                :rows="rows"
                :loading="loading"
                empty-text="Sin registros"
            >
                <template #actions="{ row }">
                    <div class="flex justify-end gap-2">
                        <button
                            class="text-sm underline text-[#522711]"
                            @click="openEdit(row)"
                        >
                            Editar
                        </button>
                        <button
                            class="text-sm underline text-[#C62828]"
                            @click="askDelete(row)"
                        >
                            Eliminar
                        </button>
                    </div>
                </template>
            </ErpTable>
        </template>

        <!-- Modal alta/edición -->
        <ErpModal
            :open="modalOpen"
            :title="modalMode === 'create' ? 'Nuevo registro' : 'Editar registro'"
            :loading="saving"
            confirm-text="Guardar"
            @confirm="save"
            @cancel="modalOpen = false"
        >
            <div class="flex flex-col gap-3">
                <template v-if="tab === 'categorias'">
                    <ErpInput
                        :model-value="String(form.descripcion ?? '')"
                        label="Descripción"
                        required
                        @update:model-value="form.descripcion = $event"
                    />
                </template>
                <template v-else-if="tab === 'unidades'">
                    <ErpInput
                        :model-value="String(form.simbolo ?? '')"
                        label="Símbolo (máx. 3)"
                        required
                        @update:model-value="form.simbolo = $event"
                    />
                    <ErpInput
                        :model-value="String(form.descripcion ?? '')"
                        label="Descripción (máx. 15)"
                        required
                        @update:model-value="form.descripcion = $event"
                    />
                </template>
                <template v-else-if="tab === 'tipos-cliente'">
                    <ErpInput
                        :model-value="String(form.nomenclatura ?? '')"
                        label="Nomenclatura (1 carácter)"
                        required
                        @update:model-value="form.nomenclatura = $event"
                    />
                    <ErpInput
                        :model-value="String(form.descripcion ?? '')"
                        label="Descripción (máx. 13)"
                        required
                        @update:model-value="form.descripcion = $event"
                    />
                </template>
                <template v-else-if="tab === 'tipos-pago'">
                    <ErpInput
                        :model-value="String(form.descripcion ?? '')"
                        label="Descripción"
                        required
                        @update:model-value="form.descripcion = $event"
                    />
                    <ErpInput
                        :model-value="String(form.tasa ?? '')"
                        label="Tasa"
                        type="number"
                        min="0"
                        step="0.01"
                        @update:model-value="form.tasa = $event"
                    />
                    <ErpCheckbox
                        :model-value="Boolean(form.referencia)"
                        label="Requiere número de referencia"
                        @update:model-value="form.referencia = $event"
                    />
                </template>
                <template v-else-if="tab === 'impuestos'">
                    <ErpInput
                        :model-value="String(form.descripcion ?? '')"
                        label="Descripción"
                        required
                        @update:model-value="form.descripcion = $event"
                    />
                    <ErpInput
                        :model-value="String(form.valor ?? '')"
                        label="Valor (%)"
                        type="number"
                        min="0"
                        max="100"
                        required
                        @update:model-value="form.valor = $event"
                    />
                </template>
                <template v-else-if="tab === 'menus'">
                    <ErpInput
                        :model-value="String(form.descripcion ?? '')"
                        label="Descripción (máx. 40)"
                        required
                        @update:model-value="form.descripcion = $event"
                    />
                </template>
                <p v-if="formError" class="text-[#C62828] text-sm">
                    {{ formError }}
                </p>
            </div>
        </ErpModal>

        <!-- Modal confirmar borrado (NF-05) -->
        <ErpModal
            :open="!!deleteTarget"
            title="Eliminar registro"
            danger
            confirm-text="Eliminar"
            :loading="saving"
            @confirm="confirmDelete"
            @cancel="deleteTarget = null"
        >
            <p class="text-sm">
                ¿Seguro que deseas eliminar
                <strong>{{ deleteTarget?.label }}</strong
                >? Esta acción no se puede deshacer.
            </p>
        </ErpModal>
    </div>
</template>
