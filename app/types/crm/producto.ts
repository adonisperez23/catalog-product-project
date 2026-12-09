/** MODELS.md — app productos */

export type Categoria = {
    id: number;
    descripcion: string; // ≤20, unique
};

export type UnidadMedida = {
    id: number;
    simbolo: string; // ≤3, unique
    descripcion: string; // ≤15
};

export type Menu = {
    id: number;
    descripcion: string; // ≤40, unique
};

export type Producto = {
    id: number;
    categoria_id: number;
    unidad_medida_id: number;
    descripcion: string; // ≤40, unique
    minimo: number;
    disponible: boolean;
    materia_prima: boolean; // true = insumo
    merma: number;
    precio_venta: number | null;
    consumo_familiar: boolean;
    procesado: boolean;
    created_at: string;
    updated_at: string;
};

export type ProductoInput = Omit<
    Producto,
    "id" | "created_at" | "updated_at"
>;

/** Tabla puente producto ↔ materia prima (receta) */
export type ProductoMateriaPrima = {
    id: number;
    producto_id: number;
    materia_prima_id: number;
    cantidad: number;
};

export type ProductoMateriaPrimaInput = Omit<
    ProductoMateriaPrima,
    "id"
>;

/** N↔N Menu–Producto (sin cantidad en MODELS.md) */
export type MenuProducto = {
    id: number;
    menu_id: number;
    producto_id: number;
};

export type MenuConProductos = Menu & {
    menu_productos: (MenuProducto & { producto: Producto | null })[];
};

/** Categorías fijas del negocio (PRD-05) — sembradas en seed */
export const CATEGORIAS_PEDIDO = [
    "Almuerzo",
    "Almidón",
    "Granos",
    "Contorno",
    "Bebida",
    "Postre",
    "Extra",
    "Envase",
] as const;
