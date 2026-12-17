<script setup lang="ts">
import type {
    Categoria,
    MenuConProductos,
    Producto,
} from "~/types/erp/producto";
import type { ClienteConTipo } from "~/types/erp/cliente";
import {
    listarProductos,
    listarCategorias,
    listarMenus,
} from "~/services/erp/productos";
import { buscarClientes } from "~/services/erp/clientes";
import { crearFacturaDesdePedido } from "~/services/erp/facturas";

definePageMeta({ layout: "erp", middleware: "erp-auth" });
useSeoMeta({ title: "Nuevo pedido — RLCMS", robots: "noindex" });

const router = useRouter();
const { state: authState } = useErpAuth();
const {
    state,
    showAlert,
    setPedidoCliente,
    addLineaPedido,
    updateLineaPedido,
    removeLineaPedido,
    clearPedido,
    totalPedido,
} = useErpStore();

// Catálogos (PED-01)
const categorias = ref<Categoria[]>([]);
const categoriaActiva = ref<number | null>(null);
const productos = ref<Producto[]>([]);
const menus = ref<MenuConProductos[]>([]);

async function loadCatalogos() {
    try {
        const [cats, prods, mens] = await Promise.all([
            listarCategorias(),
            listarProductos(1, 500, { disponible: true }),
            listarMenus(),
        ]);
        categorias.value = cats;
        productos.value = prods.data;
        menus.value = mens;
        if (!categoriaActiva.value && cats.length > 0) {
            categoriaActiva.value = cats[0]!.id;
        }
    } catch (e) {
        showAlert(e instanceof Error ? e.message : "Error al cargar catálogos", "error");
    }
}

const productosVisibles = computed(() =>
    productos.value.filter(
        (p) =>
            p.categoria_id === categoriaActiva.value &&
            !p.materia_prima &&
            p.precio_venta !== null,
    ),
);

// Cliente (CLI-06)
const clienteQuery = ref("");
const sugerencias = ref<ClienteConTipo[]>([]);
const clienteSeleccionado = ref<ClienteConTipo | null>(null);
let searchTimer: ReturnType<typeof setTimeout> | null = null;

function onClienteSearch() {
    if (searchTimer) clearTimeout(searchTimer);
    searchTimer = setTimeout(async () => {
        const q = clienteQuery.value.trim();
        if (q.length < 2) {
            sugerencias.value = [];
            return;
        }
        try {
            sugerencias.value = await buscarClientes(q, 8);
        } catch {
            sugerencias.value = [];
        }
    }, 250);
}

function seleccionarCliente(c: ClienteConTipo) {
    clienteSeleccionado.value = c;
    clienteQuery.value = `${c.codigo} — ${c.nombre}`;
    sugerencias.value = [];
    setPedidoCliente(c.codigo);
}

async function restaurarClientePreseleccionado() {
    const codigo = state.value.pedidoClienteCodigo;
    if (!codigo) return;
    try {
        const encontrados = await buscarClientes(codigo, 5);
        const c = encontrados.find((x) => x.codigo === codigo);
        if (c) seleccionarCliente(c);
    } catch {
        /* sin cliente preseleccionado */
    }
}

// Encabezado del pedido
const mesa = ref<string>("");
const paraLlevar = ref(false); // PED-04
const facturando = ref(false);
const errorForm = ref("");

// PED-04: envase automático
const envaseLineaIndex = computed(() =>
    state.value.pedidoLocal.findIndex((l) => l.producto_id === 0),
);

function toggleParaLlevar() {
    paraLlevar.value = !paraLlevar.value;
    if (paraLlevar.value) {
        const envase = productos.value.find((p) => {
            const cat = categorias.value.find((c) => c.id === p.categoria_id);
            return cat?.descripcion === "Envase" && p.precio_venta !== null;
        });
        if (envase) {
            addLineaPedido({
                producto_id: envase.id,
                descripcion: envase.descripcion,
                cantidad: 1,
                precio: Number(envase.precio_venta),
                especificacion: "Para llevar",
                pedido: state.value.pedidoLocal.length + 1,
            });
        } else {
            addLineaPedido({
                producto_id: 0,
                descripcion: "Envase (sin catálogo)",
                cantidad: 1,
                precio: 0,
                especificacion: "Para llevar",
                pedido: state.value.pedidoLocal.length + 1,
            });
        }
    } else {
        const idx = state.value.pedidoLocal.findIndex(
            (l) =>
                l.producto_id === 0 ||
                (l.especificacion === "Para llevar" &&
                    categorias.value.some(
                        (c) =>
                            c.descripcion === "Envase" &&
                            productos.value.some(
                                (p) =>
                                    p.id === l.producto_id &&
                                    p.categoria_id === c.id,
                            ),
                    )),
        );
        if (idx >= 0) removeLineaPedido(idx);
    }
}

// PED-01: agregar producto
function agregarProducto(p: Producto) {
    if (p.precio_venta === null) return;
    addLineaPedido({
        producto_id: p.id,
        descripcion: p.descripcion,
        cantidad: 1,
        precio: Number(p.precio_venta),
        especificacion: "",
        pedido: state.value.pedidoLocal.length + 1,
    });
}

// PED-02: menú pre-armado
function agregarMenu(m: MenuConProductos) {
    const items = (m.menu_productos ?? [])
        .map((mp) => mp.producto)
        .filter((p): p is Producto => !!p && p.precio_venta !== null);
    if (items.length === 0) {
        showAlert("El menú no tiene productos disponibles", "error");
        return;
    }
    for (const p of items) {
        addLineaPedido({
            producto_id: p.id,
            descripcion: `${p.descripcion} (${m.descripcion})`,
            cantidad: 1,
            precio: Number(p.precio_venta),
            especificacion: "",
            pedido: state.value.pedidoLocal.length + 1,
        });
    }
    showAlert(`Menú "${m.descripcion}" agregado`);
}

function cambiarCantidad(index: number, valor: unknown) {
    const cantidad = Number(valor);
    if (!(cantidad > 0)) return;
    updateLineaPedido(index, { cantidad });
}

function cambiarEspecificacion(index: number, valor: unknown) {
    updateLineaPedido(index, { especificacion: String(valor ?? "") });
}

// PED-06/07: facturar → detalle
async function facturar() {
    errorForm.value = "";
    if (!clienteSeleccionado.value) {
        errorForm.value = "Selecciona un cliente (CLI-06)";
        return;
    }
    if (state.value.pedidoLocal.length === 0) {
        errorForm.value = "Agrega al menos un producto al pedido";
        return;
    }
    if (!authState.value.user?.id) {
        errorForm.value = "No hay empleado en sesión";
        return;
    }
    facturando.value = true;
    try {
        const factura = await crearFacturaDesdePedido(
            {
                empleado_id: authState.value.user.id,
                cliente_codigo: clienteSeleccionado.value.codigo,
                fecha: new Date().toISOString().slice(0, 10),
                mesa: mesa.value === "" ? null : Number(mesa.value),
                credito: false,
                espera: false,
            },
            state.value.pedidoLocal,
        );
        clearPedido();
        paraLlevar.value = false;
        showAlert(`Factura ${factura.numero ?? `#${factura.id}`} creada`);
        router.push(`/erp/factura/${factura.id}`);
    } catch (e) {
        errorForm.value = e instanceof Error ? e.message : "Error al facturar";
    } finally {
        facturando.value = false;
    }
}

onMounted(async () => {
    await loadCatalogos();
    await restaurarClientePreseleccionado();
});
</script>

<template>
    <div>
        <PageHeader
            titulo="Nuevo pedido"
            descripcion="Ensamblar pedido por categoría y facturar (PED-01..07)"
        />

        <div class="grid gap-6 lg:grid-cols-[1fr_380px]">
            <!-- Izquierda: catálogo -->
            <div class="flex flex-col gap-4">
                <!-- Cliente + mesa -->
                <div class="bg-white border border-[#522711]/20 rounded-[12px] p-4">
                    <div class="grid gap-3 sm:grid-cols-[1fr_120px]">
                        <div class="relative">
                            <ErpInput
                                v-model="clienteQuery"
                                label="Cliente (buscar por nombre/código)"
                                placeholder="Escribe al menos 2 caracteres…"
                                required
                                @input="onClienteSearch"
                            />
                            <ul
                                v-if="sugerencias.length > 0"
                                class="absolute z-20 left-0 right-0 top-full mt-1 bg-white border border-[#522711]/30 rounded-[6px] shadow max-h-[200px] overflow-auto"
                            >
                                <li
                                    v-for="c in sugerencias"
                                    :key="c.codigo"
                                    class="px-3 py-2 text-sm cursor-pointer hover:bg-[#FBD288]/40"
                                    @click="seleccionarCliente(c)"
                                >
                                    <strong>{{ c.codigo }}</strong> —
                                    {{ c.nombre }}
                                </li>
                            </ul>
                        </div>
                        <ErpInput
                            v-model="mesa"
                            label="Mesa"
                            type="number"
                            min="0"
                            placeholder="—"
                        />
                    </div>
                    <label class="flex items-center gap-2 mt-3 text-sm">
                        <input
                            type="checkbox"
                            :checked="paraLlevar"
                            @change="toggleParaLlevar"
                        />
                        Para llevar (PED-04 — agrega envase)
                    </label>
                </div>

                <!-- Categorías (PED-01) -->
                <div class="flex flex-wrap gap-2">
                    <button
                        v-for="c in categorias"
                        :key="c.id"
                        :class="[
                            'h-[36px] px-4 rounded-full text-sm border',
                            categoriaActiva === c.id
                                ? 'bg-[#FFBC0D] border-[#522711] font-medium'
                                : 'bg-white border-[#522711]/30',
                        ]"
                        @click="categoriaActiva = c.id"
                    >
                        {{ c.descripcion }}
                    </button>
                </div>

                <!-- Productos de la categoría -->
                <div
                    class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
                >
                    <button
                        v-for="p in productosVisibles"
                        :key="p.id"
                        class="text-left bg-white border border-[#522711]/20 rounded-[8px] p-3 hover:border-[#522711] transition-colors"
                        @click="agregarProducto(p)"
                    >
                        <p class="text-sm font-medium">
                            {{ p.descripcion }}
                        </p>
                        <p class="text-sm opacity-70">
                            {{ formatUSD(Number(p.precio_venta)) }}
                        </p>
                    </button>
                    <p
                        v-if="productosVisibles.length === 0"
                        class="text-sm opacity-60 col-span-full"
                    >
                        Sin productos disponibles en esta categoría.
                    </p>
                </div>

                <!-- Menús pre-armados (PED-02) -->
                <div class="bg-white border border-[#522711]/20 rounded-[12px] p-4">
                    <p class="text-sm font-medium mb-2">
                        Menús pre-armados (PED-02)
                    </p>
                    <div class="flex flex-wrap gap-2">
                        <button
                            v-for="m in menus"
                            :key="m.id"
                            class="h-[32px] px-3 rounded-full text-sm border border-[#522711]/40 hover:border-[#522711]"
                            @click="agregarMenu(m)"
                        >
                            {{ m.descripcion }}
                        </button>
                        <p v-if="menus.length === 0" class="text-sm opacity-60">
                            Sin menús registrados
                        </p>
                    </div>
                </div>
            </div>

            <!-- Derecha: pedido local (PED-03/05) -->
            <div
                class="bg-[#FFFFF6] border border-[#522711]/20 rounded-[12px] p-4 h-fit flex flex-col gap-3"
            >
                <h4>Pedido actual</h4>

                <div
                    v-if="state.pedidoLocal.length === 0"
                    class="text-sm opacity-60"
                >
                    Toca un producto o menú para agregarlo.
                </div>

                <div
                    v-for="(linea, i) in state.pedidoLocal"
                    :key="`${linea.producto_id}-${i}`"
                    class="border border-[#522711]/15 rounded-[6px] p-3 flex flex-col gap-2 bg-white"
                >
                    <div class="flex justify-between gap-2 text-sm">
                        <span class="font-medium">{{
                            linea.descripcion
                        }}</span>
                        <button
                            class="text-[#C62828] underline"
                            @click="removeLineaPedido(i)"
                        >
                            Quitar
                        </button>
                    </div>
                    <div class="flex gap-2 items-end">
                        <label class="flex flex-col gap-1 text-xs">
                            Cant.
                            <input
                                type="number"
                                min="1"
                                step="1"
                                :value="linea.cantidad"
                                class="w-[64px] h-[32px] px-2 rounded-[6px] border border-[#522711]/40 text-sm"
                                @input="cambiarCantidad(i, ($event.target as HTMLInputElement).value)"
                            />
                        </label>
                        <label class="flex flex-col gap-1 text-xs flex-1">
                            Especificación / nota
                            <input
                                type="text"
                                :value="linea.especificacion"
                                placeholder="Sin cebolla, extra salsa…"
                                class="w-full h-[32px] px-2 rounded-[6px] border border-[#522711]/40 text-sm"
                                @input="cambiarEspecificacion(i, ($event.target as HTMLInputElement).value)"
                            />
                        </label>
                    </div>
                    <p class="text-xs opacity-70">
                        {{ linea.cantidad }} ×
                        {{ formatUSD(linea.precio) }} =
                        {{ formatUSD(linea.cantidad * linea.precio) }}
                    </p>
                </div>

                <div class="flex justify-between text-sm font-medium border-t border-[#522711]/20 pt-3">
                    <span>Total</span>
                    <span>{{ formatUSD(totalPedido()) }}</span>
                </div>

                <p v-if="errorForm" class="text-[#C62828] text-sm">
                    {{ errorForm }}
                </p>

                <ErpBtn
                    :text="facturando ? 'Facturando…' : 'Facturar (PED-06)'"
                    :loading="facturando"
                    @click="facturar"
                />
                <ErpBtn
                    v-if="state.pedidoLocal.length > 0"
                    text="Vaciar pedido"
                    variant="ghost"
                    @click="
                        clearPedido();
                        paraLlevar = false;
                    "
                />
            </div>
        </div>
    </div>
</template>
