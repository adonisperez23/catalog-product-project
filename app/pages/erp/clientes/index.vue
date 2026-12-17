<script setup lang="ts">
import type { Cliente, ClienteConTipo, TipoCliente } from "~/types/erp/cliente";
import {
    listarClientes,
    crearCliente,
    editarCliente,
    eliminarCliente,
    listarTiposCliente,
} from "~/services/erp/clientes";

definePageMeta({ layout: "erp", middleware: "erp-auth" });
useSeoMeta({ title: "Clientes — RLCMS", robots: "noindex" });

const { showAlert, setPedidoCliente } = useErpStore();
const router = useRouter();

// Listado (CLI-04)
const rows = ref<ClienteConTipo[]>([]);
const page = ref(1);
const perPage = 10;
const total = ref(0);
const loading = ref(false);
const busqueda = ref("");

async function load() {
    loading.value = true;
    try {
        const res = await listarClientes(page.value, perPage, busqueda.value);
        rows.value = res.data;
        total.value = res.total;
    } catch (e) {
        showAlert(e instanceof Error ? e.message : "Error al cargar clientes", "error");
    } finally {
        loading.value = false;
    }
}

function onSearch() {
    page.value = 1;
    load();
}

function onPage(p: number) {
    page.value = p;
    load();
}

// Modal alta/edición (CLI-01, CLI-02)
const modalOpen = ref(false);
const modalMode = ref<"create" | "edit">("create");
const saving = ref(false);
const formError = ref("");
const tipos = ref<TipoCliente[]>([]);
const form = ref<Partial<Cliente>>(emptyForm());

function emptyForm(): Partial<Cliente> {
    return {
        codigo: "",
        tipo_cliente_id: undefined,
        nombre: "",
        domicilio: "",
        telefono: "",
    };
}

async function ensureTipos() {
    if (tipos.value.length === 0) tipos.value = await listarTiposCliente();
}

async function openCreate() {
    modalMode.value = "create";
    formError.value = "";
    form.value = emptyForm();
    modalOpen.value = true;
    await ensureTipos();
}

function openEdit(row: ClienteConTipo) {
    modalMode.value = "edit";
    formError.value = "";
    form.value = {
        codigo: row.codigo,
        tipo_cliente_id: row.tipo_cliente_id,
        nombre: row.nombre,
        domicilio: row.domicilio,
        telefono: row.telefono,
    };
    modalOpen.value = true;
    void ensureTipos();
}

async function save() {
    saving.value = true;
    formError.value = "";
    try {
        const f = form.value;
        const codigo = String(f.codigo ?? "").trim().toUpperCase();
        const nombre = String(f.nombre ?? "").trim();
        if (!codigo) throw new Error("El código es obligatorio");
        if (codigo.length > 10) throw new Error("Máximo 10 caracteres el código");
        if (!nombre) throw new Error("El nombre es obligatorio");
        if (!f.tipo_cliente_id) throw new Error("Selecciona un tipo de cliente");
        const payload = {
            codigo,
            nombre,
            domicilio: String(f.domicilio ?? "").trim(),
            telefono: String(f.telefono ?? "").trim(),
            tipo_cliente_id: Number(f.tipo_cliente_id),
        };
        if (modalMode.value === "create") {
            await crearCliente(payload as Cliente);
        } else {
            await editarCliente(codigo, payload);
        }
        showAlert(modalMode.value === "create" ? "Cliente registrado" : "Cliente actualizado");
        modalOpen.value = false;
        await load();
    } catch (e) {
        formError.value = e instanceof Error ? e.message : "Error al guardar";
    } finally {
        saving.value = false;
    }
}

// Borrado con confirmación (NF-05)
const deleteTarget = ref<ClienteConTipo | null>(null);
const deleting = ref(false);

async function confirmDelete() {
    if (!deleteTarget.value) return;
    deleting.value = true;
    try {
        await eliminarCliente(deleteTarget.value.codigo);
        showAlert("Cliente eliminado");
        deleteTarget.value = null;
        await load();
    } catch (e) {
        showAlert(
            e instanceof Error ? e.message : "No se pudo eliminar (¿tiene pedidos?)",
            "error",
        );
        deleteTarget.value = null;
    } finally {
        deleting.value = false;
    }
}

// CLI-06: seleccionar cliente para crear pedido
function crearPedidoCon(row: ClienteConTipo) {
    setPedidoCliente(row.codigo);
    showAlert(`Cliente ${row.nombre} seleccionado`);
    router.push("/erp/pedidos/nuevo");
}

const columns = [
    { key: "codigo", label: "Código" },
    { key: "nombre", label: "Nombre" },
    {
        key: "tipo_cliente",
        label: "Tipo",
        render: (r: ClienteConTipo) =>
            r.tipo_cliente
                ? `${r.tipo_cliente.nomenclatura} — ${r.tipo_cliente.descripcion}`
                : "—",
    },
    { key: "telefono", label: "Teléfono" },
    { key: "domicilio", label: "Domicilio" },
];

onMounted(() => {
    load();
});
</script>

<template>
    <div>
        <PageHeader
            titulo="Clientes"
            descripcion="Listado, alta y edición de clientes (CLI-01..07)"
        />

        <!-- Buscador + alta -->
        <div class="flex flex-wrap gap-3 items-end justify-between mb-4">
            <form class="flex gap-2 items-end" @submit.prevent="onSearch">
                <ErpInput
                    v-model="busqueda"
                    label="Buscar por nombre"
                    placeholder="Nombre del cliente…"
                />
                <ErpBtn text="Buscar" type="submit" variant="ghost" />
            </form>
            <ErpBtn text="+ Nuevo cliente" @click="openCreate" />
        </div>

        <ErpTable
            :columns="columns"
            :rows="rows"
            :loading="loading"
            empty-text="No hay clientes registrados"
        >
            <template #actions="{ row }">
                <div class="flex justify-end gap-3">
                    <button
                        class="text-sm underline text-[#522711]"
                        @click="openEdit(row as ClienteConTipo)"
                    >
                        Editar
                    </button>
                    <button
                        class="text-sm underline text-[#522711]"
                        @click="crearPedidoCon(row as ClienteConTipo)"
                    >
                        Crear pedido
                    </button>
                    <button
                        class="text-sm underline text-[#C62828]"
                        @click="deleteTarget = row as ClienteConTipo"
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

        <!-- Modal alta/edición -->
        <ErpModal
            :open="modalOpen"
            :title="modalMode === 'create' ? 'Nuevo cliente' : 'Editar cliente'"
            :loading="saving"
            confirm-text="Guardar"
            @confirm="save"
            @cancel="modalOpen = false"
        >
            <div class="flex flex-col gap-3">
                <ErpInput
                    v-model="form.codigo"
                    label="Código (máx. 10)"
                    required
                    :disabled="modalMode === 'edit'"
                    autocomplete="off"
                />
                <ErpSelect
                    :model-value="form.tipo_cliente_id ?? null"
                    label="Tipo de cliente"
                    required
                    :options="
                        tipos.map((t) => ({
                            value: t.id,
                            label: `${t.nomenclatura} — ${t.descripcion}`,
                        }))
                    "
                    @update:model-value="form.tipo_cliente_id = Number($event)"
                />
                <ErpInput v-model="form.nombre" label="Nombre" required />
                <ErpInput v-model="form.domicilio" label="Domicilio" />
                <ErpInput v-model="form.telefono" label="Teléfono" />
                <p v-if="formError" class="text-[#C62828] text-sm">{{ formError }}</p>
            </div>
        </ErpModal>

        <!-- Confirmar borrado -->
        <ErpModal
            :open="!!deleteTarget"
            title="Eliminar cliente"
            danger
            confirm-text="Eliminar"
            :loading="deleting"
            @confirm="confirmDelete"
            @cancel="deleteTarget = null"
        >
            <p class="text-sm">
                ¿Seguro que deseas eliminar a
                <strong>{{ deleteTarget?.nombre }}</strong
                >? Esta acción no se puede deshacer.
            </p>
        </ErpModal>
    </div>
</template>
