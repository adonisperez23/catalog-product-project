<script setup lang="ts">
import type {
    Categoria,
    MenuConProductos,
    Producto,
    UnidadMedida,
} from "~/types/erp/producto";
import {
    listarProductos,
    crearProducto,
    editarProducto,
    eliminarProducto,
    alternarDisponibilidad,
    listarCategorias,
    listarUnidades,
    listarMenus,
} from "~/services/erp/productos";

definePageMeta({ layout: "erp", middleware: "erp-auth" });
useSeoMeta({ title: "Productos — RLCMS", robots: "noindex" });

const { showAlert } = useErpStore();

// Listado con filtros (PRD-04)
const rows = ref<Producto[]>([]);
const page = ref(1);
const perPage = 10;
const total = ref(0);
const loading = ref(false);
const busqueda = ref("");
const filtroCategoria = ref<number | null>(null);
const filtroDisponible = ref<string>(""); // "" | "true" | "false"

const categorias = ref<Categoria[]>([]);
const unidades = ref<UnidadMedida[]>([]);

async function load() {
    loading.value = true;
    try {
        const res = await listarProductos(page.value, perPage, {
            busqueda: busqueda.value || undefined,
            categoria_id: filtroCategoria.value ?? undefined,
            disponible:
                filtroDisponible.value === ""
                    ? undefined
                    : filtroDisponible.value === "true",
        });
        rows.value = res.data;
        total.value = res.total;
    } catch (e) {
        showAlert(e instanceof Error ? e.message : "Error al cargar productos", "error");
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

// Modal alta/edición (PRD-01, PRD-02)
const modalOpen = ref(false);
const modalMode = ref<"create" | "edit">("create");
const saving = ref(false);
const formError = ref("");
const form = ref<Partial<Producto>>(emptyForm());

function emptyForm(): Partial<Producto> {
    return {
        descripcion: "",
        categoria_id: undefined,
        unidad_medida_id: undefined,
        minimo: 0,
        disponible: true,
        materia_prima: false,
        merma: 0,
        precio_venta: null,
        consumo_familiar: false,
        procesado: false,
    };
}

async function openCreate() {
    modalMode.value = "create";
    formError.value = "";
    form.value = emptyForm();
    modalOpen.value = true;
    await ensureCatalogos();
}

function openEdit(row: Producto) {
    modalMode.value = "edit";
    formError.value = "";
    form.value = { ...row };
    modalOpen.value = true;
    void ensureCatalogos();
}

async function ensureCatalogos() {
    if (categorias.value.length === 0) categorias.value = await listarCategorias();
    if (unidades.value.length === 0) unidades.value = await listarUnidades();
}

async function save() {
    saving.value = true;
    formError.value = "";
    try {
        const f = form.value;
        const descripcion = String(f.descripcion ?? "").trim();
        if (!descripcion) throw new Error("La descripción es obligatoria");
        if (descripcion.length > 40) throw new Error("Máximo 40 caracteres");
        if (!f.categoria_id) throw new Error("Selecciona una categoría");
        if (!f.unidad_medida_id) throw new Error("Selecciona una unidad de medida");
        const precio = f.precio_venta === null || f.precio_venta === undefined || f.precio_venta === ("" as unknown)
            ? null
            : Number(f.precio_venta);
        if (precio !== null && precio < 0) throw new Error("Precio inválido");
        const payload = {
            descripcion,
            categoria_id: Number(f.categoria_id),
            unidad_medida_id: Number(f.unidad_medida_id),
            minimo: Number(f.minimo ?? 0),
            disponible: Boolean(f.disponible),
            materia_prima: Boolean(f.materia_prima),
            merma: Number(f.merma ?? 0),
            precio_venta: precio,
            consumo_familiar: Boolean(f.consumo_familiar),
            procesado: Boolean(f.procesado),
        };
        if (modalMode.value === "create") {
            await crearProducto(payload as Producto);
        } else {
            await editarProducto(Number(f.id), payload);
        }
        showAlert(modalMode.value === "create" ? "Producto registrado" : "Producto actualizado");
        modalOpen.value = false;
        await load();
    } catch (e) {
        formError.value = e instanceof Error ? e.message : "Error al guardar";
    } finally {
        saving.value = false;
    }
}

// PRD-07: alternar disponibilidad
async function toggleDisponible(row: Producto) {
    try {
        await alternarDisponibilidad(row.id, !row.disponible);
        row.disponible = !row.disponible;
        showAlert(row.disponible ? "Producto disponible" : "Producto no disponible");
    } catch (e) {
        showAlert(e instanceof Error ? e.message : "Error al actualizar", "error");
    }
}

// PRD-03: borrado con confirmación
const deleteTarget = ref<Producto | null>(null);
const deleting = ref(false);

async function confirmDelete() {
    if (!deleteTarget.value) return;
    deleting.value = true;
    try {
        await eliminarProducto(deleteTarget.value.id);
        showAlert("Producto eliminado");
        deleteTarget.value = null;
        await load();
    } catch (e) {
        showAlert(
            e instanceof Error ? e.message : "No se pudo eliminar (¿en uso?)",
            "error",
        );
        deleteTarget.value = null;
    } finally {
        deleting.value = false;
    }
}

// PRD-08: menús pre-armados (solo consulta)
const vista = ref<"productos" | "menus">("productos");
const menus = ref<MenuConProductos[]>([]);
const menusLoading = ref(false);

async function loadMenus() {
    menusLoading.value = true;
    try {
        menus.value = await listarMenus();
    } catch (e) {
        showAlert(e instanceof Error ? e.message : "Error al cargar menús", "error");
    } finally {
        menusLoading.value = false;
    }
}

function onVista(v: "productos" | "menus") {
    vista.value = v;
    if (v === "menus" && menus.value.length === 0) loadMenus();
}

const columns = computed(() => [
    { key: "descripcion", label: "Descripción" },
    {
        key: "categoria_id",
        label: "Categoría",
        render: (r: Producto) =>
            categorias.value.find((c) => c.id === r.categoria_id)?.descripcion ?? "—",
    },
    {
        key: "unidad_medida_id",
        label: "Unidad",
        render: (r: Producto) =>
            unidades.value.find((u) => u.id === r.unidad_medida_id)?.simbolo ?? "—",
    },
    {
        key: "precio_venta",
        label: "Precio $",
        render: (r: Producto) =>
            r.precio_venta === null ? "—" : formatUSD(Number(r.precio_venta)),
    },
    { key: "minimo", label: "Mínimo" },
    {
        key: "disponible",
        label: "Disponible",
        render: (r: Producto) => (r.disponible ? "Sí" : "No"),
    },
    {
        key: "materia_prima",
        label: "Tipo",
        render: (r: Producto) => (r.materia_prima ? "Insumo" : "Final"),
    },
]);

onMounted(async () => {
    await Promise.all([load(), ensureCatalogos()]);
});
</script>

<template>
    <div>
        <PageHeader
            titulo="Productos"
            descripcion="Gestión de productos, categorías y menús (PRD-01..09)"
        />

        <!-- Toggle vistas -->
        <div class="flex gap-2 mb-4">
            <button
                :class="[
                    'h-[36px] px-4 rounded-full text-sm border',
                    vista === 'productos'
                        ? 'bg-[#FFBC0D] border-[#522711] font-medium'
                        : 'bg-white border-[#522711]/30',
                ]"
                @click="onVista('productos')"
            >
                Productos
            </button>
            <button
                :class="[
                    'h-[36px] px-4 rounded-full text-sm border',
                    vista === 'menus'
                        ? 'bg-[#FFBC0D] border-[#522711] font-medium'
                        : 'bg-white border-[#522711]/30',
                ]"
                @click="onVista('menus')"
            >
                Menús (PRD-08)
            </button>
        </div>

        <template v-if="vista === 'productos'">
            <!-- Filtros -->
            <div class="flex flex-wrap gap-3 items-end justify-between mb-4">
                <div class="flex flex-wrap gap-3 items-end">
                    <ErpInput
                        v-model="busqueda"
                        label="Buscar"
                        placeholder="Descripción…"
                        @keyup.enter="applyFilters"
                    />
                    <ErpSelect
                        :model-value="filtroCategoria"
                        label="Categoría"
                        :options="[
                            { value: null, label: 'Todas' },
                            ...categorias.map((c) => ({
                                value: c.id,
                                label: c.descripcion,
                            })),
                        ]"
                        @update:model-value="
                            filtroCategoria = $event === null ? null : Number($event);
                            applyFilters();
                        "
                    />
                    <ErpSelect
                        :model-value="filtroDisponible"
                        label="Disponibilidad"
                        :options="[
                            { value: '', label: 'Todas' },
                            { value: 'true', label: 'Disponible' },
                            { value: 'false', label: 'No disponible' },
                        ]"
                        @update:model-value="
                            filtroDisponible = String($event ?? '');
                            applyFilters();
                        "
                    />
                    <ErpBtn text="Filtrar" variant="ghost" @click="applyFilters" />
                </div>
                <ErpBtn text="+ Nuevo producto" @click="openCreate" />
            </div>

            <ErpTable
                :columns="columns"
                :rows="rows"
                :loading="loading"
                empty-text="No hay productos"
            >
                <template #actions="{ row }">
                    <div class="flex justify-end gap-3">
                        <button
                            class="text-sm underline text-[#522711]"
                            @click="toggleDisponible(row as Producto)"
                        >
                            {{ (row as Producto).disponible ? "Desactivar" : "Activar" }}
                        </button>
                        <button
                            class="text-sm underline text-[#522711]"
                            @click="openEdit(row as Producto)"
                        >
                            Editar
                        </button>
                        <button
                            class="text-sm underline text-[#C62828]"
                            @click="deleteTarget = row as Producto"
                        >
                            Eliminar
                        </button>
                    </div>
                </template>
            </ErpTable>

            <ErpPagination
                v-model:page="page"
                :per-page="perPage"
                :total="total"
                @update:page="onPage"
            />
        </template>

        <!-- Menús pre-armados -->
        <template v-else>
            <ErpTable
                :columns="[
                    { key: 'id', label: 'ID' },
                    { key: 'descripcion', label: 'Menú' },
                    {
                        key: 'n',
                        label: 'Productos',
                        render: (r: MenuConProductos) =>
                            String(r.menu_productos?.length ?? 0),
                    },
                    {
                        key: 'composicion',
                        label: 'Composición',
                        render: (r: MenuConProductos) =>
                            (r.menu_productos ?? [])
                                .map((mp) => mp.producto?.descripcion ?? '—')
                                .join(', ') || '—',
                    },
                ]"
                :rows="(menus as unknown[])"
                :loading="menusLoading"
                empty-text="No hay menús registrados"
            />
        </template>

        <!-- Modal alta/edición -->
        <ErpModal
            :open="modalOpen"
            :title="modalMode === 'create' ? 'Nuevo producto' : 'Editar producto'"
            :loading="saving"
            confirm-text="Guardar"
            @confirm="save"
            @cancel="modalOpen = false"
        >
            <div class="flex flex-col gap-3">
                <ErpInput v-model="form.descripcion" label="Descripción (máx. 40)" required />
                <ErpSelect
                    :model-value="form.categoria_id ?? null"
                    label="Categoría"
                    required
                    :options="
                        categorias.map((c) => ({ value: c.id, label: c.descripcion }))
                    "
                    @update:model-value="form.categoria_id = Number($event)"
                />
                <ErpSelect
                    :model-value="form.unidad_medida_id ?? null"
                    label="Unidad de medida"
                    required
                    :options="
                        unidades.map((u) => ({
                            value: u.id,
                            label: `${u.simbolo} — ${u.descripcion}`,
                        }))
                    "
                    @update:model-value="form.unidad_medida_id = Number($event)"
                />
                <ErpInput
                    :model-value="String(form.precio_venta ?? '')"
                    label="Precio de venta ($)"
                    type="number"
                    min="0"
                    step="0.01"
                    @update:model-value="
                        form.precio_venta =
                            $event === '' ? null : Number($event)
                    "
                />
                <div class="grid grid-cols-2 gap-3">
                    <ErpInput
                        :model-value="String(form.minimo ?? 0)"
                        label="Stock mínimo"
                        type="number"
                        min="0"
                        @update:model-value="form.minimo = Number($event)"
                    />
                    <ErpInput
                        :model-value="String(form.merma ?? 0)"
                        label="Merma"
                        type="number"
                        min="0"
                        step="0.01"
                        @update:model-value="form.merma = Number($event)"
                    />
                </div>
                <div class="flex flex-col gap-2">
                    <ErpCheckbox
                        :model-value="Boolean(form.disponible)"
                        label="Disponible"
                        @update:model-value="form.disponible = $event"
                    />
                    <ErpCheckbox
                        :model-value="Boolean(form.materia_prima)"
                        label="Es materia prima (insumo)"
                        @update:model-value="form.materia_prima = $event"
                    />
                    <ErpCheckbox
                        :model-value="Boolean(form.consumo_familiar)"
                        label="Consumo familiar"
                        @update:model-value="form.consumo_familiar = $event"
                    />
                    <ErpCheckbox
                        :model-value="Boolean(form.procesado)"
                        label="Procesado"
                        @update:model-value="form.procesado = $event"
                    />
                </div>
                <p v-if="formError" class="text-[#C62828] text-sm">{{ formError }}</p>
            </div>
        </ErpModal>

        <!-- Confirmar borrado -->
        <ErpModal
            :open="!!deleteTarget"
            title="Eliminar producto"
            danger
            confirm-text="Eliminar"
            :loading="deleting"
            @confirm="confirmDelete"
            @cancel="deleteTarget = null"
        >
            <p class="text-sm">
                ¿Seguro que deseas eliminar
                <strong>{{ deleteTarget?.descripcion }}</strong
                >? Esta acción no se puede deshacer.
            </p>
        </ErpModal>
    </div>
</template>
