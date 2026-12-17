/** Estadísticas — vistas SQL (FIN-01..05) */

export type IngresosFecha = {
    dia: string;
    facturas: number;
    subtotal: number;
    total: number;
    a_credito: number;
};

export type FacturaResumen = {
    id: number;
    numero: string | null;
    dia: string;
    fecha: string;
    credito: boolean;
    espera: boolean;
    mesa: number | null;
    subtotal: number;
    total: number;
    impuesto_descripcion: string;
    impuesto_valor: number;
    cliente_codigo: string;
    cliente: string;
    cliente_telefono: string;
    empleado: string;
};

export type EgresoResumen = {
    id: number;
    fecha: string;
    momento: string;
    costo_unitario: number;
    cantidad: number;
    costo_total: number;
    empleado: string;
    productos: string | null;
};

export type TotalesDia = {
    dia: string;
    platos_vendidos: number;
    bebidas_vendidas: number;
    sin_mesa: number;
    monto_vendido: number;
    unidades_vendidas: number;
};

export type RangoFechas = {
    desde: string;
    hasta: string;
};
