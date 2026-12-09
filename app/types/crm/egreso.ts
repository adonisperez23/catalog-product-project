/** MODELS.md — app egresos: Egreso + M2M Producto */

export type Egreso = {
    id: number;
    empleado_id: string; // uuid → profiles
    momento: string; // ≤100
    costo_unitario: number;
    cantidad: number;
    fecha: string; // date
    created_at: string;
    updated_at: string;
};

export type EgresoInput = Omit<
    Egreso,
    "id" | "created_at" | "updated_at"
>;

/** Puente egreso ↔ producto (M2M) */
export type EgresoProducto = {
    id: number;
    egreso_id: number;
    producto_id: number;
};

export type EgresoConEmpleado = Egreso & {
    empleado: { nombre: string } | null;
    egreso_productos?: (EgresoProducto & {
        producto: { id: number; descripcion: string } | null;
    })[];
};
