/** MODELS.md — app pedidos */

export type TipoPago = {
    id: number;
    descripcion: string; // ≤30
    tasa: number;
    referencia: boolean;
};

/** Impuesto — el registro más reciente (mayor id) es el vigente */
export type Impuesto = {
    id: number;
    descripcion: string; // ≤20
    valor: number; // numeric(4,2) porcentaje
    created_at: string;
};

/** EXTRA FIN-06 — tasa de divisas vigente */
export type TasaDivisa = {
    id: number;
    tasa: number;
    fecha: string;
    activa: boolean;
    created_at: string;
};

export type Factura = {
    id: number;
    empleado_id: string; // uuid → profiles
    cliente_codigo: string; // PK string → cliente
    impuesto_id: number;
    fecha: string;
    mesa: number | null; // smallint
    credito: boolean;
    espera: boolean;
    numero: string | null; // EXTRA auto F-####
    subtotal: number; // EXTRA denormalizado
    total: number; // EXTRA denormalizado
    created_at: string;
    updated_at: string;
};

export type FacturaInput = Omit<
    Factura,
    "id" | "numero" | "subtotal" | "total" | "created_at" | "updated_at"
> & {
    subtotal?: number;
    total?: number;
};

/** Pago parcial/total (antes "pagos") */
export type TipoPagoFactura = {
    id: number;
    tipo_pago_id: number;
    factura_id: number;
    monto: number;
    referencia: number | null; // smallint
    tasa: number;
};

export type TipoPagoFacturaInput = Omit<TipoPagoFactura, "id">;

/** Línea de detalle */
export type FacturaProducto = {
    id: number;
    factura_id: number;
    producto_id: number;
    cantidad: number;
    precio: number;
    tasa: number;
    especificacion: string | null;
    pedido: number; // orden de preparación
    created_at: string;
};

export type FacturaProductoInput = Omit<
    FacturaProducto,
    "id" | "created_at"
>;

export type FacturaDetalle = Factura & {
    cliente: {
        codigo: string;
        nombre: string;
        telefono: string;
        domicilio: string;
    } | null;
    empleado: { id: string; nombre: string } | null;
    impuesto: Impuesto | null;
    factura_productos: FacturaProducto[];
    tipo_pago_factura: TipoPagoFactura[];
};

/** Línea local del ensamblador de pedido (antes de facturar) */
export type PedidoLineaLocal = {
    producto_id: number;
    descripcion: string;
    cantidad: number;
    precio: number;
    especificacion: string;
    pedido: number;
};
