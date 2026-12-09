import type { Egreso, EgresoConEmpleado, EgresoInput } from "~/types/crm/egreso";
import type { PageResult } from "~/types/crm/api";

const TABLE = "egreso";
const SELECT =
    "*, empleado:profiles(nombre), egreso_productos(*, producto:producto(id, descripcion))";

/** EGR-03: listado paginado con filtros de fecha/empleado */
export async function listarEgresos(
    page = 1,
    perPage = 10,
    filtros: { desde?: string; hasta?: string; empleado_id?: string } = {},
): Promise<PageResult<EgresoConEmpleado>> {
    const api = useCrmApi();
    let q = api.supabase.from(TABLE).select(SELECT, { count: "exact" });
    if (filtros.desde) q = q.gte("fecha", filtros.desde);
    if (filtros.hasta) q = q.lte("fecha", filtros.hasta);
    if (filtros.empleado_id) q = q.eq("empleado_id", filtros.empleado_id);
    const from = (page - 1) * perPage;
    const { data, error, count } = await q
        .order("fecha", { ascending: false })
        .range(from, from + perPage - 1);
    if (error) throw error;
    return {
        data: (data as EgresoConEmpleado[]) ?? [],
        total: count ?? 0,
        page,
        perPage,
    };
}

export async function getEgreso(id: number): Promise<EgresoConEmpleado | null> {
    return useCrmApi().getById<EgresoConEmpleado>(TABLE, id, SELECT);
}

/** EGR-01: crear egreso + sus productos (M2M) */
export async function crearEgreso(
    input: EgresoInput,
    productoIds: number[] = [],
): Promise<Egreso> {
    const api = useCrmApi();
    const egreso = await api.insert<Egreso>(TABLE, input);
    for (const productoId of productoIds) {
        await api.insert("egreso_producto", {
            egreso_id: egreso.id,
            producto_id: productoId,
        });
    }
    return egreso;
}

/** EGR-02: editar egreso (reemplaza productos M2M) */
export async function editarEgreso(
    id: number,
    input: Partial<EgresoInput>,
    productoIds?: number[],
): Promise<Egreso> {
    const api = useCrmApi();
    const egreso = await api.update<Egreso>(TABLE, id, input);
    if (productoIds) {
        const { data: actuales } = await api.list<{ id: number }>(
            "egreso_producto",
            { range: false, filters: { egreso_id: id } },
        );
        for (const row of actuales) {
            await api.remove("egreso_producto", row.id);
        }
        for (const productoId of productoIds) {
            await api.insert("egreso_producto", {
                egreso_id: id,
                producto_id: productoId,
            });
        }
    }
    return egreso;
}

export async function eliminarEgreso(id: number): Promise<void> {
    return useCrmApi().remove(TABLE, id);
}
