import type {
    Factura,
    FacturaDetalle,
    FacturaInput,
    FacturaProducto,
    FacturaProductoInput,
    Impuesto,
    PedidoLineaLocal,
    TasaDivisa,
    TipoPago,
    TipoPagoFactura,
    TipoPagoFacturaInput,
} from "~/types/erp/factura";
import type { PageResult } from "~/types/erp/api";

const SELECT_DETALLE =
    "*, cliente:cliente(*), empleado:profiles(id, nombre), impuesto:impuesto(*), factura_productos(*), tipo_pago_factura(*)";

/** FAC-09: listado de facturas */
export async function listarFacturas(
    page = 1,
    perPage = 10,
    filtros: { espera?: boolean; credito?: boolean; busqueda?: string } = {},
): Promise<PageResult<Factura>> {
    const api = useErpApi();
    const { data, total } = await api.list<Factura>("factura", {
        page,
        perPage,
        select: "*, cliente:cliente(nombre)",
        order: { column: "fecha", ascending: false },
        filters: {
            espera: filtros.espera,
            credito: filtros.credito,
        },
        ilike: filtros.busqueda ? { numero: filtros.busqueda } : undefined,
    });
    return { data, total, page, perPage };
}

/** FAC-01: detalle de factura */
export async function getFactura(id: number): Promise<FacturaDetalle | null> {
    return useErpApi().getById<FacturaDetalle>("factura", id, SELECT_DETALLE);
}

/**
 * PED-06: crear factura desde pedido local.
 * Resuelve impuesto vigente (más reciente) una sola vez (regla 5).
 */
export async function crearFacturaDesdePedido(
    input: Omit<FacturaInput, "impuesto_id" | "subtotal" | "total">,
    lineas: PedidoLineaLocal[],
    impuestoId?: number,
): Promise<Factura> {
    const api = useErpApi();

    let impuesto_id = impuestoId;
    if (!impuesto_id) {
        const vigente = await getImpuestoVigente();
        if (!vigente) throw new Error("No hay impuestos configurados");
        impuesto_id = vigente.id;
    }

    const subtotal = Number(
        lineas.reduce((acc, l) => acc + l.cantidad * l.precio, 0).toFixed(2),
    );
    const imp = await api.getById<Impuesto>("impuesto", impuesto_id);
    const valor = Number(imp?.valor ?? 0);
    const total = Number((subtotal * (1 + valor / 100)).toFixed(2));

    const factura = await api.insert<Factura>("factura", {
        ...input,
        impuesto_id,
        subtotal,
        total,
        espera: input.espera ?? false,
        credito: input.credito ?? false,
    });

    for (const linea of lineas) {
        await api.insert<FacturaProducto>("factura_producto", {
            factura_id: factura.id,
            producto_id: linea.producto_id,
            cantidad: linea.cantidad,
            precio: linea.precio,
            tasa: 0,
            especificacion: linea.especificacion || null,
            pedido: linea.pedido,
        });
    }

    return factura;
}

/** Impuesto vigente = mayor id (ordering -id) */
export async function getImpuestoVigente(): Promise<Impuesto | null> {
    const api = useErpApi();
    const { data } = await api.list<Impuesto>("impuesto", {
        perPage: 1,
        order: { column: "id", ascending: false },
    });
    return data[0] ?? null;
}

/** PED-08: facturas en espera */
export async function listarFacturasEnEspera(): Promise<FacturaDetalle[]> {
    const api = useErpApi();
    const { data } = await api.list<FacturaDetalle>("factura", {
        range: false,
        select: SELECT_DETALLE,
        filters: { espera: true },
        order: { column: "fecha", ascending: false },
    });
    return data;
}

/** PED-09: marcar/desmarcar espera */
export async function alternarEsperaFactura(
    id: number,
    enEspera: boolean,
): Promise<Factura> {
    return useErpApi().update<Factura>("factura", id, { espera: enEspera });
}

/** FAC-03: cambiar crédito/contado */
export async function alternarCreditoFactura(
    id: number,
    credito: boolean,
): Promise<Factura> {
    return useErpApi().update<Factura>("factura", id, { credito });
}

/** PED-10: modificar renglón */
export async function actualizarRenglon(
    id: number,
    input: Partial<FacturaProductoInput>,
): Promise<FacturaProducto> {
    return useErpApi().update<FacturaProducto>("factura_producto", id, input);
}

/** PED-11: eliminar renglón de factura */
export async function eliminarRenglon(id: number): Promise<void> {
    return useErpApi().remove("factura_producto", id);
}

/** PED-12: agregar renglón a factura existente + recalcular totales */
export async function agregarRenglonAFactura(
    facturaId: number,
    linea: PedidoLineaLocal,
): Promise<void> {
    const api = useErpApi();
    await api.insert<FacturaProducto>("factura_producto", {
        factura_id: facturaId,
        producto_id: linea.producto_id,
        cantidad: linea.cantidad,
        precio: linea.precio,
        tasa: 0,
        especificacion: linea.especificacion || null,
        pedido: linea.pedido,
    });
    await recalcularTotalesFactura(facturaId);
}

export async function recalcularTotalesFactura(facturaId: number): Promise<void> {
    const api = useErpApi();
    const factura = await getFactura(facturaId);
    if (!factura) return;
    const { data: lineas } = await api.list<FacturaProducto>(
        "factura_producto",
        { range: false, filters: { factura_id: facturaId } },
    );
    const subtotal = Number(
        lineas.reduce((acc, l) => acc + l.cantidad * l.precio, 0).toFixed(2),
    );
    const valor = Number(factura.impuesto?.valor ?? 0);
    const total = Number((subtotal * (1 + valor / 100)).toFixed(2));
    await api.update("factura", facturaId, { subtotal, total });
}

/** FAC-08: anular factura (borrado físico — CASCADE, regla 1) */
export async function anularFactura(id: number): Promise<void> {
    return useErpApi().remove("factura", id);
}

/** FAC-04: registrar pago (TipoPagoFactura) */
export async function registrarPago(
    input: TipoPagoFacturaInput,
): Promise<TipoPagoFactura> {
    const api = useErpApi();
    const factura = await getFactura(input.factura_id);
    if (!factura) throw new Error("Factura no encontrada");

    const pagado = factura.tipo_pago_factura.reduce(
        (acc, p) => acc + p.monto / (p.tasa || 1),
        0,
    );
    const restante = Number((factura.total - pagado).toFixed(2));
    const montoUsd = input.monto / (input.tasa || 1);
    if (montoUsd > restante + 0.01) {
        throw new Error(
            `Exceso de pago: saldo restante $${restante.toFixed(2)}`,
        );
    }

    return api.insert<TipoPagoFactura>("tipo_pago_factura", input);
}

export async function listarTiposPago(): Promise<TipoPago[]> {
    const { data } = await useErpApi().list<TipoPago>("tipo_pago", {
        range: false,
        order: { column: "descripcion" },
    });
    return data;
}

/** FIN-06: tasa de divisas vigente / actualizar */
export async function getTasaVigente(): Promise<TasaDivisa | null> {
    const api = useErpApi();
    const { data } = await api.list<TasaDivisa>("tasa_divisas", {
        perPage: 1,
        filters: { activa: true },
        order: { column: "fecha", ascending: false },
    });
    return data[0] ?? null;
}

export async function actualizarTasa(tasa: number): Promise<TasaDivisa> {
    const api = useErpApi();
    await api.supabase
        .from("tasa_divisas")
        .update({ activa: false })
        .eq("activa", true);
    return api.insert<TasaDivisa>("tasa_divisas", {
        tasa,
        fecha: new Date().toISOString().slice(0, 10),
        activa: true,
    });
}

/** PED-13 / FAC-10: URL de impresión de ticket */
export function urlTicket(tipo: "pedido" | "factura", id: number): string {
    const config = useRuntimeConfig();
    return `${config.public.erpApiBase}/apipedidos/imprimiendopedido/${tipo}/${id}`;
}
