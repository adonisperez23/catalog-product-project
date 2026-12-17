<script setup lang="ts">
import type { Profile, UserRole } from "~/types/erp/auth";
import {
    listarEmpleados,
    crearEmpleado,
    eliminarEmpleado,
} from "~/services/erp/empleados";

definePageMeta({ layout: "erp", middleware: "erp-auth" });
useSeoMeta({ title: "Empleados — RLCMS", robots: "noindex" });

const { showAlert } = useErpStore();

// EMP-02: listado paginado
const rows = ref<Profile[]>([]);
const page = ref(1);
const perPage = 10;
const total = ref(0);
const loading = ref(false);

async function load() {
    loading.value = true;
    try {
        const res = await listarEmpleados(page.value, perPage);
        rows.value = res.data;
        total.value = res.total;
    } catch (e) {
        showAlert(e instanceof Error ? e.message : "Error al cargar empleados", "error");
    } finally {
        loading.value = false;
    }
}

function onPage(p: number) {
    page.value = p;
    load();
}

// EMP-01: alta de empleado
const modalOpen = ref(false);
const saving = ref(false);
const formError = ref("");
const form = ref({
    nombre: "",
    usuario: "",
    email: "",
    password: "",
    rol: "empleado" as UserRole,
});

function openCreate() {
    formError.value = "";
    form.value = {
        nombre: "",
        usuario: "",
        email: "",
        password: "",
        rol: "empleado",
    };
    modalOpen.value = true;
}

async function save() {
    saving.value = true;
    formError.value = "";
    try {
        const f = form.value;
        if (!f.nombre.trim()) throw new Error("El nombre es obligatorio");
        if (!f.usuario.trim()) throw new Error("El usuario es obligatorio");
        if (!f.email.trim()) throw new Error("El email es obligatorio");
        if (f.password.length < 6)
            throw new Error("La contraseña debe tener al menos 6 caracteres");
        await crearEmpleado({
            nombre: f.nombre.trim(),
            usuario: f.usuario.trim(),
            email: f.email.trim(),
            password: f.password,
            rol: f.rol,
        });
        showAlert("Empleado registrado");
        modalOpen.value = false;
        await load();
    } catch (e) {
        formError.value = e instanceof Error ? e.message : "Error al registrar";
    } finally {
        saving.value = false;
    }
}

// EMP-03: baja con confirmación
const deleteTarget = ref<Profile | null>(null);
const deleting = ref(false);

async function confirmDelete() {
    if (!deleteTarget.value) return;
    deleting.value = true;
    try {
        await eliminarEmpleado(deleteTarget.value.id);
        showAlert("Empleado desactivado");
        deleteTarget.value = null;
        await load();
    } catch (e) {
        showAlert(e instanceof Error ? e.message : "Error al eliminar", "error");
        deleteTarget.value = null;
    } finally {
        deleting.value = false;
    }
}

const columns = [
    { key: "nombre", label: "Nombre" },
    { key: "usuario", label: "Usuario" },
    {
        key: "rol",
        label: "Rol",
        render: (r: Profile) => (r.rol === "admin" ? "Administrador" : "Empleado"),
    },
    {
        key: "activo",
        label: "Estado",
        render: (r: Profile) => (r.activo ? "Activo" : "Inactivo"),
    },
];

onMounted(() => {
    load();
});
</script>

<template>
    <div>
        <PageHeader
            titulo="Empleados"
            descripcion="Gestión de usuarios del sistema — solo administrador (EMP-01..04)"
        />

        <div class="flex justify-end mb-3">
            <ErpBtn text="+ Nuevo empleado" @click="openCreate" />
        </div>

        <ErpTable
            :columns="columns"
            :rows="rows"
            :loading="loading"
            empty-text="No hay empleados"
        >
            <template #actions="{ row }">
                <div class="flex justify-end">
                    <button
                        v-if="(row as Profile).activo"
                        class="text-sm underline text-[#C62828]"
                        @click="deleteTarget = row as Profile"
                    >
                        Eliminar
                    </button>
                    <span v-else class="text-sm opacity-50">—</span>
                </div>
            </template>
        </ErpTable>

        <ErpPagination
            v-model:page="page"
            :per-page="perPage"
            :total="total"
            @update:page="onPage"
        />

        <!-- Modal alta -->
        <ErpModal
            :open="modalOpen"
            title="Nuevo empleado"
            confirm-text="Registrar"
            :loading="saving"
            @confirm="save"
            @cancel="modalOpen = false"
        >
            <div class="flex flex-col gap-3">
                <ErpInput v-model="form.nombre" label="Nombre" required />
                <ErpInput v-model="form.usuario" label="Usuario" required />
                <ErpInput
                    v-model="form.email"
                    label="Email"
                    type="email"
                    required
                />
                <ErpInput
                    v-model="form.password"
                    label="Contraseña (mín. 6)"
                    type="password"
                    required
                    autocomplete="new-password"
                />
                <ErpSelect
                    :model-value="form.rol"
                    label="Rol"
                    :options="[
                        { value: 'empleado', label: 'Empleado' },
                        { value: 'admin', label: 'Administrador' },
                    ]"
                    @update:model-value="form.rol = $event as UserRole"
                />
                <p v-if="formError" class="text-[#C62828] text-sm">
                    {{ formError }}
                </p>
            </div>
        </ErpModal>

        <!-- Confirmar baja -->
        <ErpModal
            :open="!!deleteTarget"
            title="Eliminar empleado"
            danger
            confirm-text="Eliminar"
            :loading="deleting"
            @confirm="confirmDelete"
            @cancel="deleteTarget = null"
        >
            <p class="text-sm">
                ¿Seguro que deseas desactivar a
                <strong>{{ deleteTarget?.nombre }}</strong
                >? No podrá iniciar sesión.
            </p>
        </ErpModal>
    </div>
</template>
