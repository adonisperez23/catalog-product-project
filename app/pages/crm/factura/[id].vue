<script setup lang="ts">
import type {
    FacturaDetalle,
    FacturaProducto,
    TipoPago,
    TipoPagoFactura,
} from "~/types/crm/factura";
import type { ClienteConTipo } from "~/types/crm/cliente";
import type { Producto } from "~/types/crm/producto";
import {
    getFactura,
    listarTiposPago,
    registrarPago,
    alternarCreditoFactura,
    alternarEsperaFactura,
    actualizarRenglon,
    eliminarRenglon,
    agregarRenglonAFactura,
    recalcularTotalesFactura,
    anularFactura,
    getTasaVigente,
    urlTicket,
} from "~/services/crm/facturas";
import { buscarClientes } from "~/services/crm/clientes";

definePageMeta({ layout: "crm", middleware: "crm-auth" });
useSeoMeta({ title: "Detalle de factura — RLCMS", robots: "noindex" });

const route = useRoute();
const router = useRouter();
const { showAlert } = useCrmStore();

const facturaId = Number(route.params.id);
const factura = ref<FacturaDetalle | null>(null);
const loading = ref(false);
const tiposPago = ref<TipoPago[]>([]);
const tasaVes = ref(0);

async function load() {
    loading.value = true;
    try {
        const [f, tp, tasa] = await Promise.all([
            getFactura(facturaId),
            listarTiposPago(),
            getTasaVigente(),
        ]);
        factura.value = f;
        tiposPago.value = tp;
        tasaVes.value = Number(tasa?.tasa ?? 0);
        if (!f) showAlert("Factura no encontrada", "error");
    } catch (e) {
        showAlert(e instanceof Error ? e.message : "Error al cargar factura", "error");
    } finally {
        loading.value = false;
    }
}

// FAC-02/06: totales en $ y Bs
const totales = computed(() => {
    const f = factura.value;
    if (!f) return { subtotal: 0, impuesto: 0, total: 0, pagado: 0, saldo: 0 };
    const valor = Number(f.impuesto?.valor ?? 0);
    const subtotal = Number(f.subtotal);
    const impuesto = Number(((subtotal * valor) / 100).toFixed(2));
    const total = Number(f.total);
    const pagado = Number(
        (f.tipo_pago_factura ?? []).reduce(
            (acc, p) => acc + Number(p.monto) / (Number(p.tasa) || 1),
            0,
        ).toFixed(2),
    );
    return {
        subtotal,
        impuesto,
        total,
        pagado,
        saldo: Number(Math.max(0, total - pagado).toFixed(2)),
    };
});

const cancelada = computed(
    () => !!factura.value && totales.value.saldo <= 0.01,
);

// FAC-03: crédito/contado
async function toggleCredito() {
    if (!factura.value) return;
    try {
        factura.value.credito = !factura.value.credito;
        await alternarCreditoFactura(
            factura.value.id,
            factura.value.credito,
        );
        showAlert(factura.value.credito ? "Factura a crédito" : "Factura de contado");
    } catch (e) {
        factura.value.credito = !factura.value.credito;
        showAlert(e instanceof Error ? e.message : "Error al actualizar", "error");
    }
}

// PED-09: espera
async function toggleEspera() {
    if (!factura.value) return;
    try {
        await alternarEsperaFactura(factura.value.id, !factura.value.espera);
        factura.value.espera = !factura.value.espera;
        showAlert(factura.value.espera ? "En espera" : "Fuera de espera");
    } catch (e) {
        showAlert(e instanceof Error ? e.message : "Error al actualizar", "error");
    }
}

// FAC-04/05: pagos
const pagoOpen = ref(false);
const pagoSaving = ref(false);
const pagoError = ref("");
const pagoForm = ref({ tipo_pago_id: 0, monto: 0, referencia: "" });

async function guardarPago() {
    if (!factura.value) return;
    pagoSaving.value = true;
    pagoError.value = "";
    try {
        const tipo = tiposPago.value.find(
            (t) => t.id === Number(pagoForm.value.tipo_pago_id),
        );
        if (!tipo) throw new Error("Selecciona un método de pago");
        const monto = Number(pagoForm.value.monto);
        if (!(monto > 0)) throw new Error("El monto debe ser mayor a 0");
        const tasa =
            tasaVes.value > 0 && tipo.tasa !== 1 ? tasaVes.value : 1;
        await registrarPago({
            tipo_pago_id: tipo.id,
            factura_id: factura.value.id,
            monto,
            referencia:
                tipo.referencia && pagoForm.value.referencia !== ""
                    ? Number(pagoForm.value.referencia)
                    : null,
            tasa: tasa || 1,
        });
        showAlert("Pago registrado");
        pagoOpen.value = false;
        pagoForm.value = { tipo_pago_id: 0, monto: 0, referencia: "" };
        await load();
    } catch (e) {
        pagoError.value = e instanceof Error ? e.message : "Error al registrar pago";
    } finally {
        pagoSaving.value = false;
    }
}

const tipoPagoRequiereRef = computed(() =>
    tiposPago.value.find(
        (t) => t.id === Number(pagoForm.value.tipo_pago_id),
    )?.referencia ?? false,
);

function nombreTipoPago(id: number): string {
    return tiposPago.value.find((t) => t.id === id)?.descripcion ?? `#${id}`;
}

// PED-10/11: editar/eliminar renglón
const editRenglon = ref<FacturaProducto | null>(null);
const editForm = ref({ cantidad: 1, precio: 0, especificacion: "" });
const editSaving = ref(false);
const editError = ref("");

function openEditRenglon(r: FacturaProducto) {
    editRenglon.value = r;
    editForm.value = {
        cantidad: r.cantidad,
        precio: Number(r.precio),
        especificacion: r.especificacion ?? "",
    };
    editError.value = "";
}

async function guardarRenglon() {
    if (!editRenglon.value) return;
    editSaving.value = true;
    editError.value = "";
    try {
        const cantidad = Number(editForm.value.cantidad);
        const precio = Number(editForm.value.precio);
        if (!(cantidad > 0)) throw new Error("Cantidad inválida");
        if (precio < 0) throw new Error("Precio inválido");
        await actualizarRenglon(editRenglon.value.id, {
            cantidad,
            precio,
            especificacion: editForm.value.especificacion || null,
        });
        await recalcularTotalesFactura(facturaId);
        showAlert("Renglón actualizado");
        editRenglon.value = null;
        await load();
    } catch (e) {
        editError.value = e instanceof Error ? e.message : "Error al actualizar";
    } finally {
        editSaving.value = false;
    }
}

const deleteRenglon = ref<FacturaProducto | null>(null);
const deletingRenglon = ref(false);

async function confirmDeleteRenglon() {
    if (!deleteRenglon.value) return;
    deletingRenglon.value = true;
    try {
        await eliminarRenglon(deleteRenglon.value.id);
        await recalcularTotalesFactura(facturaId);
        showAlert("Renglón eliminado");
        deleteRenglon.value = null;
        await load();
    } catch (e) {
        showAlert(e instanceof Error ? e.message : "Error al eliminar", "error");
        deleteRenglon.value = null;
    } finally {
        deletingRenglon.value = false;
    }
}

// PED-12: agregar renglón
const addOpen = ref(false);
const addSaving = ref(false);
const addError = ref("");
const addForm = ref({ producto_id: 0, cantidad: 1, precio: 0, especificacion: "" });
const productosFinales = ref<Producto[]>([]);

async function openAddRenglon() {
    addOpen.value = true;
    addError.value = "";
    addForm.value = { producto_id: 0, cantidad: 1, precio: 0, especificacion: "" };
    if (productosFinales.value.length === 0) {
        const { data } = await useCrmApi().list<Producto>("producto", {
            range: false,
            filters: { disponible: true },
            order: { column: "descripcion" },
        });
        productosFinales.value = data;
    }
}

function onProductoAddChange(id: unknown) {
    const p = productosFinales.value.find((x) => x.id === Number(id));
    addForm.value.producto_id = Number(id);
    addForm.value.precio = Number(p?.precio_venta ?? 0);
}

async function guardarNuevoRenglon() {
    if (!factura.value) return;
    addSaving.value = true;
    addError.value = "";
    try {
        if (!addForm.value.producto_id) throw new Error("Selecciona un producto");
        const cantidad = Number(addForm.value.cantidad);
        const precio = Number(addForm.value.precio);
        if (!(cantidad > 0)) throw new Error("Cantidad inválida");
        if (precio < 0) throw new Error("Precio inválido");
        await agregarRenglonAFactura(facturaId, {
            producto_id: addForm.value.producto_id,
            descripcion: "",
            cantidad,
            precio,
            especificacion: addForm.value.especificacion,
            pedido:
                (factura.value.factura_productos ?? []).reduce(
                    (m, l) => Math.max(m, Number(l.pedido)),
                    0,
                ) + 1,
        });
        showAlert("Renglón agregado");
        addOpen.value = false;
        await load();
    } catch (e) {
        addError.value = e instanceof Error ? e.message : "Error al agregar";
    } finally {
        addSaving.value = false;
    }
}

// FAC-07: separar factura
const splitOpen = ref(false);
const splitSaving = ref(false);
const splitError = ref("");
const splitSelected = ref<number[]>([]);
const splitClienteQuery = ref("");
const splitSugerencias = ref<ClienteConTipo[]>([]);
const splitCliente = ref<ClienteConTipo | null>(null);
let splitTimer: ReturnType<typeof setTimeout> | null = null;

function toggleSplit(id: number) {
    const i = splitSelected.value.indexOf(id);
    if (i >= 0) splitSelected.value.splice(i, 1);
    else splitSelected.value.push(id);
}

function onSplitSearch() {
    if (splitTimer) clearTimeout(splitTimer);
    splitTimer = setTimeout(async () => {
        const q = splitClienteQuery.value.trim();
        if (q.length < 2) {
            splitSugerencias.value = [];
            return;
        }
        try {
            splitSugerencias.value = await buscarClientes(q, 8);
        } catch {
            splitSugerencias.value = [];
        }
    }, 250);
}

function seleccionarSplitCliente(c: ClienteConTipo) {
    splitCliente.value = c;
    splitClienteQuery.value = `${c.codigo} — ${c.nombre}`;
    splitSugerencias.value = [];
}

async function separarFactura() {
    if (!factura.value) return;
    splitSaving.value = true;
    splitError.value = "";
    try {
        if (!splitCliente.value) throw new Error("Selecciona el cliente de la nueva factura");
        if (splitSelected.value.length === 0)
            throw new Error("Selecciona al menos un renglón");
        const api = useCrmApi();
        const nueva = await api.insert<
            { id: number } & Record<string, unknown>
        >("factura", {
            empleado_id: factura.value.empleado_id,
            cliente_codigo: splitCliente.value.codigo,
            impuesto_id: factura.value.impuesto_id,
            fecha: factura.value.fecha,
            mesa: factura.value.mesa,
            credito: factura.value.credito,
            espera: false,
        });
        const moveres: FacturaProducto[] = (factura.value.factura_productos ?? []).filter(
            (r) => splitSelected.value.includes(r.id),
        );
        for (const r of moveres) {
            await api.insert("factura_producto", {
                factura_id: nueva.id,
                producto_id: r.producto_id,
                cantidad: r.cantidad,
                precio: r.precio,
                tasa: r.tasa,
                especificacion: r.especificacion,
                pedido: r.pedido,
            });
            await eliminarRenglon(r.id);
        }
        await recalcularTotalesFactura(facturaId);
        await recalcularTotalesFactura(nueva.id);
        showAlert("Factura separada");
        splitOpen.value = false;
        splitSelected.value = [];
        window.open(`/crm/factura/${nueva.id}`, "_blank");
        await load();
    } catch (e) {
        splitError.value = e instanceof Error ? e.message : "Error al separar";
    } finally {
        splitSaving.value = false;
    }
}

// FAC-08: anular
const anularOpen = ref(false);
const anularSaving = ref(false);

async function confirmAnular() {
    anularSaving.value = true;
    try {
        await anularFactura(facturaId);
        showAlert("Factura anulada");
        router.push("/crm/facturas");
    } catch (e) {
        showAlert(e instanceof Error ? e.message : "Error al anular", "error");
    } finally {
        anularSaving.value = false;
        anularOpen.value = false;
    }
}

// PED-13 / FAC-10: impresión
function imprimir() {
    window.open(urlTicket("factura", facturaId), "_blank");
}

onMounted(() => {
    load();
});
</script>

<template>
    <div>
        <div v-if="factura" class="flex flex-col gap-4">
            <!-- Encabezado -->
            <div
                class="bg-white border border-[#522711]/20 rounded-[12px] p-4 flex flex-wrap gap-6 justify-between"
            >
                <div>
                    <h3>
                        {{ factura.numero ?? `Factura #${factura.id}` }}
                        <span
                            v-if="cancelada"
                            class="text-sm font-normal ml-2 px-2 py-0.5 rounded-full bg-[#2E7D32]/10 text-[#2E7D32]"
                            >Ya cancelada</span
                        >
                        <span
                            v-else-if="totales.pagado > 0"
                            class="text-sm font-normal ml-2 px-2 py-0.5 rounded-full bg-[#FFBC0D]/30 text-[#522711]"
                            >Parcial</span
                        >
                    </h3>
                    <p class="text-sm opacity-70 mt-1">
                        {{
                            factura.cliente
                                ? `${factura.cliente.codigo} — ${factura.cliente.nombre}`
                                : "Sin cliente"
                        }}
                        · Mesa {{ factura.mesa ?? "—" }} ·
                        {{ factura.empleado?.nombre ?? "—" }} ·
                        {{ String(factura.fecha).slice(0, 10) }}
                    </p>
                </div>
                <div class="flex flex-wrap gap-2 items-start">
                    <CrmBtn
                        :text="factura.credito ? 'Crédito' : 'Contado'"
                        variant="ghost"
                        @click="toggleCredito"
                    />
                    <CrmBtn
                        :text="factura.espera ? 'En espera' : 'Poner en espera'"
                        variant="ghost"
                        @click="toggleEspera"
                    />
                    <CrmBtn text="Imprimir (FAC-10)" variant="ghost" @click="imprimir" />
                    <CrmBtn text="Separar (FAC-07)" variant="ghost" @click="splitOpen = true" />
                    <CrmBtn text="Anular" variant="danger" @click="anularOpen = true" />
                </div>
            </div>

            <div class="grid gap-4 lg:grid-cols-[1fr_340px]">
                <!-- Renglones -->
                <div class="bg-white border border-[#522711]/20 rounded-[12px] p-4">
                    <div class="flex justify-between items-center mb-3">
                        <h4>Renglones</h4>
                        <CrmBtn text="+ Agregar (PED-12)" variant="ghost" @click="openAddRenglon" />
                    </div>
                    <CrmTable
                        :columns="[
                            { key: 'pedido', label: '#' },
                            {
                                key: 'producto_id',
                                label: 'Producto',
                                render: (r: FacturaProducto) =>
                                    String(r.especificacion || `Producto #${r.producto_id}`),
                            },
                            { key: 'cantidad', label: 'Cant.' },
                            {
                                key: 'precio',
                                label: 'Precio',
                                render: (r: FacturaProducto) =>
                                    formatUSD(Number(r.precio)),
                            },
                            {
                                key: 'sub',
                                label: 'Subtotal',
                                render: (r: FacturaProducto) =>
                                    formatUSD(Number(r.precio) * Number(r.cantidad)),
                            },
                        ]"
                        :rows="(factura.factura_productos ?? []) as unknown[]"
                        :loading="loading"
                        empty-text="Sin renglones"
                    >
                        <template #actions="{ row }">
                            <div class="flex justify-end gap-3">
                                <button
                                    class="text-sm underline text-[#522711]"
                                    @click="openEditRenglon(row as FacturaProducto)"
                                >
                                    Editar
                                </button>
                                <button
                                    class="text-sm underline text-[#C62828]"
                                    @click="deleteRenglon = row as FacturaProducto"
                                >
                                    Quitar
                                </button>
                            </div>
                        </template>
                    </CrmTable>
                </div>

                <!-- Totales + pagos -->
                <div class="flex flex-col gap-4">
                    <div
                        class="bg-[#FFFFF6] border border-[#522711]/20 rounded-[12px] p-4 flex flex-col gap-2 text-sm"
                    >
                        <div class="flex justify-between">
                            <span>Subtotal</span>
                            <span>{{ formatUSD(totales.subtotal) }}</span>
                        </div>
                        <div class="flex justify-between">
                            <span
                                >Impuesto
                                ({{ Number(factura.impuesto?.valor ?? 0) }}%)</span
                            >
                            <span>{{ formatUSD(totales.impuesto) }}</span>
                        </div>
                        <div class="flex justify-between font-medium">
                            <span>Total</span>
                            <span>{{ formatUSD(totales.total) }}</span>
                        </div>
                        <div
                            class="flex justify-between border-t border-[#522711]/20 pt-2"
                        >
                            <span class="opacity-70">Total en Bs</span>
                            <span class="opacity-70">
                                {{
                                    tasaVes > 0
                                        ? formatVES(usdToVes(totales.total, tasaVes))
                                        : "Sin tasa"
                                }}
                            </span>
                        </div>
                        <div class="flex justify-between">
                            <span class="opacity-70">Pagado</span>
                            <span class="opacity-70">
                                {{ formatUSD(totales.pagado) }}
                            </span>
                        </div>
                        <div class="flex justify-between font-medium">
                            <span>Saldo</span>
                            <span>{{ formatUSD(totales.saldo) }}</span>
                        </div>
                        <p class="text-xs opacity-60">
                            Tasa: $1 = Bs {{ tasaVes > 0 ? tasaVes.toFixed(2) : "—" }}
                        </p>
                        <CrmBtn
                            text="Registrar pago (FAC-04)"
                            :disabled="cancelada"
                            @click="pagoOpen = true"
                        />
                    </div>

                    <!-- Pagos registrados -->
                    <div
                        class="bg-white border border-[#522711]/20 rounded-[12px] p-4 text-sm"
                    >
                        <p class="font-medium mb-2">Pagos</p>
                        <div
                            v-if="(factura.tipo_pago_factura ?? []).length === 0"
                            class="opacity-60"
                        >
                            Sin pagos registrados
                        </div>
                        <ul
                            v-for="p in factura.tipo_pago_factura ?? []"
                            :key="p.id"
                            class="flex justify-between border-b border-[#522711]/10 py-2"
                        >
                            <li>
                                {{ nombreTipoPago(p.tipo_pago_id) }}
                                <span
                                    v-if="p.referencia"
                                    class="opacity-60"
                                    >· Ref. {{ p.referencia }}</span
                                >
                            </li>
                            <li>{{ formatUSD(Number(p.monto)) }}</li>
                        </ul>
                    </div>
                </div>
            </div>
        </div>

        <div v-else-if="!loading" class="text-sm opacity-60">
            Factura no encontrada.
        </div>

        <!-- Modal pago -->
        <CrmModal
            :open="pagoOpen"
            title="Registrar pago"
            confirm-text="Guardar"
            :loading="pagoSaving"
            @confirm="guardarPago"
            @cancel="pagoOpen = false"
        >
            <div class="flex flex-col gap-3">
                <CrmSelect
                    :model-value="pagoForm.tipo_pago_id || null"
                    label="Método de pago"
                    required
                    :options="
                        tiposPago.map((t) => ({
                            value: t.id,
                            label: `${t.descripcion} (tasa ${t.tasa})`,
                        }))
                    "
                    @update:model-value="pagoForm.tipo_pago_id = Number($event)"
                />
                <CrmInput
                    :model-value="String(pagoForm.monto)"
                    label="Monto ($)"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    @update:model-value="pagoForm.monto = Number($event)"
                />
                <CrmInput
                    v-if="tipoPagoRequiereRef"
                    v-model="pagoForm.referencia"
                    label="Número de referencia"
                    type="number"
                    required
                />
                <p v-if="pagoError" class="text-[#C62828] text-sm">
                    {{ pagoError }}
                </p>
            </div>
        </CrmModal>

        <!-- Modal editar renglón -->
        <CrmModal
            :open="!!editRenglon"
            title="Modificar renglón (PED-10)"
            confirm-text="Guardar"
            :loading="editSaving"
            @confirm="guardarRenglon"
            @cancel="editRenglon = null"
        >
            <div class="flex flex-col gap-3">
                <CrmInput
                    :model-value="String(editForm.cantidad)"
                    label="Cantidad"
                    type="number"
                    min="1"
                    required
                    @update:model-value="editForm.cantidad = Number($event)"
                />
                <CrmInput
                    :model-value="String(editForm.precio)"
                    label="Precio ($)"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    @update:model-value="editForm.precio = Number($event)"
                />
                <CrmInput
                    v-model="editForm.especificacion"
                    label="Especificación"
                />
                <p v-if="editError" class="text-[#C62828] text-sm">
                    {{ editError }}
                </p>
            </div>
        </CrmModal>

        <!-- Modal agregar renglón -->
        <CrmModal
            :open="addOpen"
            title="Agregar renglón (PED-12)"
            confirm-text="Agregar"
            :loading="addSaving"
            @confirm="guardarNuevoRenglon"
            @cancel="addOpen = false"
        >
            <div class="flex flex-col gap-3">
                <CrmSelect
                    :model-value="addForm.producto_id || null"
                    label="Producto"
                    required
                    :options="
                        productosFinales
                            .filter((p) => p.precio_venta !== null)
                            .map((p) => ({
                                value: p.id,
                                label: `${p.descripcion} — ${formatUSD(
                                    Number(p.precio_venta),
                                )}`,
                            }))
                    "
                    @update:model-value="onProductoAddChange"
                />
                <div class="grid grid-cols-2 gap-3">
                    <CrmInput
                        :model-value="String(addForm.cantidad)"
                        label="Cantidad"
                        type="number"
                        min="1"
                        @update:model-value="addForm.cantidad = Number($event)"
                    />
                    <CrmInput
                        :model-value="String(addForm.precio)"
                        label="Precio ($)"
                        type="number"
                        min="0"
                        step="0.01"
                        @update:model-value="addForm.precio = Number($event)"
                    />
                </div>
                <CrmInput
                    v-model="addForm.especificacion"
                    label="Especificación"
                />
                <p v-if="addError" class="text-[#C62828] text-sm">
                    {{ addError }}
                </p>
            </div>
        </CrmModal>

        <!-- Modal separar factura -->
        <CrmModal
            :open="splitOpen"
            title="Separar factura (FAC-07)"
            confirm-text="Separar"
            :loading="splitSaving"
            @confirm="separarFactura"
            @cancel="splitOpen = false"
        >
            <div class="flex flex-col gap-3">
                <p class="text-sm">
                    Selecciona los renglones que pasarán a una nueva factura:
                </p>
                <div
                    class="max-h-[160px] overflow-auto border border-[#522711]/30 rounded-[6px] p-3 flex flex-col gap-2"
                >
                    <label
                        v-for="r in factura?.factura_productos ?? []"
                        :key="r.id"
                        class="flex items-center gap-2 text-sm"
                    >
                        <input
                            type="checkbox"
                            :checked="splitSelected.includes(r.id)"
                            @change="toggleSplit(r.id)"
                        />
                        {{ r.especificacion || `Producto #${r.producto_id}` }}
                        × {{ r.cantidad }}
                    </label>
                </div>
                <div class="relative">
                    <CrmInput
                        v-model="splitClienteQuery"
                        label="Cliente de la nueva factura"
                        placeholder="Buscar cliente…"
                        @input="onSplitSearch"
                    />
                    <ul
                        v-if="splitSugerencias.length > 0"
                        class="absolute z-20 left-0 right-0 top-full mt-1 bg-white border border-[#522711]/30 rounded-[6px] shadow max-h-[200px] overflow-auto"
                    >
                        <li
                            v-for="c in splitSugerencias"
                            :key="c.codigo"
                            class="px-3 py-2 text-sm cursor-pointer hover:bg-[#FBD288]/40"
                            @click="seleccionarSplitCliente(c)"
                        >
                            <strong>{{ c.codigo }}</strong> — {{ c.nombre }}
                        </li>
                    </ul>
                </div>
                <p v-if="splitError" class="text-[#C62828] text-sm">
                    {{ splitError }}
                </p>
            </div>
        </CrmModal>

        <!-- Confirmar anulación -->
        <CrmModal
            :open="anularOpen"
            title="Anular factura"
            danger
            confirm-text="Anular"
            :loading="anularSaving"
            @confirm="confirmAnular"
            @cancel="anularOpen = false"
        >
            <p class="text-sm">
                ¿Seguro que deseas anular la factura
                <strong>{{ factura?.numero ?? factura?.id }}</strong
                >? Se eliminarán sus renglones y pagos.
            </p>
        </CrmModal>

        <!-- Confirmar quitar renglón -->
        <CrmModal
            :open="!!deleteRenglon"
            title="Quitar renglón (PED-11)"
            danger
            confirm-text="Quitar"
            :loading="deletingRenglon"
            @confirm="confirmDeleteRenglon"
            @cancel="deleteRenglon = null"
        >
            <p class="text-sm">
                ¿Eliminar este renglón de la factura? Los totales se
                recalcularán.
            </p>
        </CrmModal>
    </div>
</template>
