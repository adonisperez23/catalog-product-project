/**
 * Estado global del ERP (patrón del proyecto: sin Pinia — NF-03 adaptado).
 * Alertas temporizadas 3s (CLI-07, PRD-09, EGR-05) y utilidades compartidas.
 */
import type { PedidoLineaLocal } from "~/types/erp/factura";

type AlertKind = "success" | "error" | "info";

type ErpState = {
    alert: { message: string; kind: AlertKind; visible: boolean } | null;
    tasaDivisa: number;
    pedidoLocal: PedidoLineaLocal[];
    pedidoClienteCodigo: string | null;
};

const erp = ref<ErpState>({
    alert: null,
    tasaDivisa: 0,
    pedidoLocal: [],
    pedidoClienteCodigo: null,
});

let alertTimer: ReturnType<typeof setTimeout> | null = null;

export function useErpStore() {
    function showAlert(message: string, kind: AlertKind = "success", ms = 3000) {
        if (alertTimer) clearTimeout(alertTimer);
        erp.value.alert = { message, kind, visible: true };
        alertTimer = setTimeout(() => {
            erp.value.alert = null;
            alertTimer = null;
        }, ms);
    }

    function hideAlert() {
        if (alertTimer) clearTimeout(alertTimer);
        erp.value.alert = null;
    }

    function setTasa(tasa: number) {
        erp.value.tasaDivisa = tasa;
    }

    function setPedidoCliente(codigo: string | null) {
        erp.value.pedidoClienteCodigo = codigo;
    }

    function addLineaPedido(linea: PedidoLineaLocal) {
        const existente = erp.value.pedidoLocal.find(
            (l) =>
                l.producto_id === linea.producto_id &&
                l.descripcion === linea.descripcion &&
                l.especificacion === linea.especificacion,
        );
        if (existente) {
            existente.cantidad += linea.cantidad;
        } else {
            erp.value.pedidoLocal.push(linea);
        }
    }

    function updateLineaPedido(index: number, patch: Partial<PedidoLineaLocal>) {
        const linea = erp.value.pedidoLocal[index];
        if (linea) Object.assign(linea, patch);
    }

    function removeLineaPedido(index: number) {
        erp.value.pedidoLocal.splice(index, 1);
    }

    function clearPedido() {
        erp.value.pedidoLocal = [];
        erp.value.pedidoClienteCodigo = null;
    }

    function totalPedido(): number {
        return Number(
            erp.value.pedidoLocal
                .reduce((acc, l) => acc + l.cantidad * l.precio, 0)
                .toFixed(2),
        );
    }

    return {
        state: erp,
        showAlert,
        hideAlert,
        setTasa,
        setPedidoCliente,
        addLineaPedido,
        updateLineaPedido,
        removeLineaPedido,
        clearPedido,
        totalPedido,
    };
}
