/**
 * Formateo y conversión de moneda dual $ (USD) / Bs (VES) — NF-06, FAC-02/06
 */

export function formatUSD(amount: number): string {
    return new Intl.NumberFormat("es-VE", {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: 2,
    }).format(amount);
}

export function formatVES(amount: number): string {
    return new Intl.NumberFormat("es-VE", {
        style: "currency",
        currency: "VES",
        minimumFractionDigits: 2,
    }).format(amount);
}

/** Convierte USD → VES con la tasa vigente */
export function usdToVes(amountUsd: number, tasa: number): number {
    return Number((amountUsd * tasa).toFixed(2));
}

/** Convierte VES → USD con la tasa vigente */
export function vesToUsd(amountVes: number, tasa: number): number {
    if (!tasa) return 0;
    return Number((amountVes / tasa).toFixed(2));
}

/** Subtotal, impuesto y total de una factura (campo precio de FacturaProducto) */
export function calcularTotales(
    lineas: { cantidad: number; precio: number }[],
    impuestoPct = 0,
): { subtotal: number; impuestoMonto: number; total: number } {
    const subtotal = Number(
        lineas.reduce((acc, l) => acc + l.cantidad * l.precio, 0).toFixed(2),
    );
    const impuestoMonto = Number(((subtotal * impuestoPct) / 100).toFixed(2));
    return {
        subtotal,
        impuestoMonto,
        total: Number((subtotal + impuestoMonto).toFixed(2)),
    };
}
