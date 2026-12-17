import type {
    EgresoResumen,
    FacturaResumen,
    IngresosFecha,
    RangoFechas,
    TotalesDia,
} from "~/types/erp/estadistica";
import type { PageResult } from "~/types/erp/api";

/** FIN-01: ingresos por fecha o rango */
export async function getIngresos(
    rango?: RangoFechas,
): Promise<IngresosFecha[]> {
    const api = useErpApi();
    let q = api.supabase.from("vw_ingresos_fecha").select("*");
    if (rango?.desde) q = q.gte("dia", rango.desde);
    if (rango?.hasta) q = q.lte("dia", rango.hasta);
    const { data, error } = await q.order("dia", { ascending: false });
    if (error) throw error;
    return (data as IngresosFecha[]) ?? [];
}

/** FIN-02: facturas por fecha/cliente/crédito */
export async function getFacturasResumen(
    page = 1,
    perPage = 10,
    filtros: {
        desde?: string;
        hasta?: string;
        credito?: boolean;
        cliente?: string;
    } = {},
): Promise<PageResult<FacturaResumen>> {
    const api = useErpApi();
    let q = api.supabase
        .from("vw_facturas_resumen")
        .select("*", { count: "exact" });
    if (filtros.desde) q = q.gte("dia", filtros.desde);
    if (filtros.hasta) q = q.lte("dia", filtros.hasta);
    if (filtros.credito !== undefined) q = q.eq("credito", filtros.credito);
    if (filtros.cliente) q = q.ilike("cliente", `%${filtros.cliente}%`);
    const from = (page - 1) * perPage;
    const { data, error, count } = await q
        .order("dia", { ascending: false })
        .range(from, from + perPage - 1);
    if (error) throw error;
    return {
        data: (data as FacturaResumen[]) ?? [],
        total: count ?? 0,
        page,
        perPage,
    };
}

/** FIN-03: egresos por fecha/rango/empleado */
export async function getEgresosResumen(
    page = 1,
    perPage = 10,
    filtros: { desde?: string; hasta?: string; empleado?: string } = {},
): Promise<PageResult<EgresoResumen>> {
    const api = useErpApi();
    let q = api.supabase
        .from("vw_egresos_resumen")
        .select("*", { count: "exact" });
    if (filtros.desde) q = q.gte("fecha", filtros.desde);
    if (filtros.hasta) q = q.lte("fecha", filtros.hasta);
    if (filtros.empleado) q = q.ilike("empleado", `%${filtros.empleado}%`);
    const from = (page - 1) * perPage;
    const { data, error, count } = await q
        .order("fecha", { ascending: false })
        .range(from, from + perPage - 1);
    if (error) throw error;
    return {
        data: (data as EgresoResumen[]) ?? [],
        total: count ?? 0,
        page,
        perPage,
    };
}

/** FIN-04: totales del día */
export async function getTotalesDia(
    desde?: string,
    hasta?: string,
): Promise<TotalesDia[]> {
    const api = useErpApi();
    let q = api.supabase.from("vw_totales_dia").select("*");
    if (desde) q = q.gte("dia", desde);
    if (hasta) q = q.lte("dia", hasta);
    const { data, error } = await q.order("dia", { ascending: false });
    if (error) throw error;
    return (data as TotalesDia[]) ?? [];
}
