/**
 * Estado global del CRM (patrón del proyecto: sin Pinia — NF-03 adaptado).
 * Alertas temporizadas 3s (CLI-07, PRD-09, EGR-05) y utilidades compartidas.
 */
import type { PedidoLineaLocal } from "~/types/crm/factura";

type AlertKind = "success" | "error" | "info";

type CrmState = {
    alert: { message: string; kind: AlertKind; visible: boolean } | null;
    tasaDivisa: number;
    pedidoLocal: PedidoLineaLocal[];
    pedidoClienteCodigo: string | null;
};

const crm = ref<CrmState>({
    alert: null,
    tasaDivisa: 0,
    pedidoLocal: [],
    pedidoClienteCodigo: null,
});

let alertTimer: ReturnType<typeof setTimeout> | null = null;

export function useCrmStore() {
    function showAlert(message: string, kind: AlertKind = "success", ms = 3000) {
        if (alertTimer) clearTimeout(alertTimer);
        crm.value.alert = { message, kind, visible: true };
        alertTimer = setTimeout(() => {
            crm.value.alert = null;
            alertTimer = null;
        }, ms);
    }

    function hideAlert() {
        if (alertTimer) clearTimeout(alertTimer);
        crm.value.alert = null;
    }

    function setTasa(tasa: number) {
        crm.value.tasaDivisa = tasa;
    }

    function setPedidoCliente(codigo: string | null) {
        crm.value.pedidoClienteCodigo = codigo;
    }

    function addLineaPedido(linea: PedidoLineaLocal) {
        const existente = crm.value.pedidoLocal.find(
            (l) =>
                l.producto_id === linea.producto_id &&
                l.descripcion === linea.descripcion &&
                l.especificacion === linea.especificacion,
        );
        if (existente) {
            existente.cantidad += linea.cantidad;
        } else {
            crm.value.pedidoLocal.push(linea);
        }
    }

    function updateLineaPedido(index: number, patch: Partial<PedidoLineaLocal>) {
        const linea = crm.value.pedidoLocal[index];
        if (linea) Object.assign(linea, patch);
    }

    function removeLineaPedido(index: number) {
        crm.value.pedidoLocal.splice(index, 1);
    }

    function clearPedido() {
        crm.value.pedidoLocal = [];
        crm.value.pedidoClienteCodigo = null;
    }

    function totalPedido(): number {
        return Number(
            crm.value.pedidoLocal
                .reduce((acc, l) => acc + l.cantidad * l.precio, 0)
                .toFixed(2),
        );
    }

    return {
        state: crm,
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
