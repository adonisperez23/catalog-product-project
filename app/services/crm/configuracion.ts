/**
 * Configuración del sistema — CRUD de catálogos
 * (PRD-05/06, CLI-05, FAC-04, PRD-08, FIN-06)
 */
import type { Categoria, Menu, MenuProducto, UnidadMedida } from "~/types/crm/producto";
import type { TipoCliente } from "~/types/crm/cliente";
import type { Impuesto, TasaDivisa, TipoPago } from "~/types/crm/factura";

type CatalogService<T> = {
    listar: () => Promise<T[]>;
    crear: (input: Omit<T, "id">) => Promise<T>;
    editar: (id: number, input: Partial<T>) => Promise<T>;
    eliminar: (id: number) => Promise<void>;
};

function makeCatalog<T extends { id: number }>(table: string): CatalogService<T> {
    return {
        async listar() {
            const { data } = await useCrmApi().list<T>(table, {
                range: false,
                order: { column: "id", ascending: false },
            });
            return data;
        },
        async crear(input) {
            return useCrmApi().insert<T>(table, input as Partial<T>);
        },
        async editar(id, input) {
            return useCrmApi().update<T>(table, id, input);
        },
        async eliminar(id) {
            return useCrmApi().remove(table, id);
        },
    };
}

// ---------------- Categorías (PRD-05) ----------------
export const categoriasService = makeCatalog<Categoria>("categoria");

// ---------------- Unidades (PRD-06) ----------------
export const unidadesService = {
    async listar(): Promise<UnidadMedida[]> {
        const { data } = await useCrmApi().list<UnidadMedida>(
            "unidad_medida",
            { range: false, order: { column: "descripcion" } },
        );
        return data;
    },
    async crear(input: Omit<UnidadMedida, "id">): Promise<UnidadMedida> {
        return useCrmApi().insert<UnidadMedida>("unidad_medida", input);
    },
    async editar(
        id: number,
        input: Partial<UnidadMedida>,
    ): Promise<UnidadMedida> {
        return useCrmApi().update<UnidadMedida>("unidad_medida", id, input);
    },
    async eliminar(id: number): Promise<void> {
        return useCrmApi().remove("unidad_medida", id);
    },
};

// ---------------- Tipos de cliente (CLI-05) ----------------
export const tiposClienteService = makeCatalog<TipoCliente>("tipo_cliente");

// ---------------- Tipos de pago (FAC-04) ----------------
export const tiposPagoService = makeCatalog<TipoPago>("tipo_pago");

// ---------------- Impuestos (FAC-02) ----------------
export const impuestosService = {
    async listar(): Promise<Impuesto[]> {
        const { data } = await useCrmApi().list<Impuesto>("impuesto", {
            range: false,
            order: { column: "id", ascending: false },
        });
        return data;
    },
    async crear(
        input: Omit<Impuesto, "id" | "created_at">,
    ): Promise<Impuesto> {
        return useCrmApi().insert<Impuesto>("impuesto", input);
    },
    async editar(
        id: number,
        input: Partial<Pick<Impuesto, "descripcion" | "valor">>,
    ): Promise<Impuesto> {
        return useCrmApi().update<Impuesto>("impuesto", id, input);
    },
    async eliminar(id: number): Promise<void> {
        return useCrmApi().remove("impuesto", id);
    },
    /** El más reciente (mayor id) es el vigente */
    async vigente(): Promise<Impuesto | null> {
        const { data } = await useCrmApi().list<Impuesto>("impuesto", {
            perPage: 1,
            order: { column: "id", ascending: false },
        });
        return data[0] ?? null;
    },
};

// ---------------- Tasa de divisas (FIN-06) ----------------
export const tasaService = {
    async vigente(): Promise<TasaDivisa | null> {
        const { data } = await useCrmApi().list<TasaDivisa>("tasa_divisas", {
            perPage: 1,
            filters: { activa: true },
            order: { column: "fecha", ascending: false },
        });
        return data[0] ?? null;
    },
    async historial(limit = 10): Promise<TasaDivisa[]> {
        const { data } = await useCrmApi().list<TasaDivisa>("tasa_divisas", {
            perPage: limit,
            order: { column: "fecha", ascending: false },
        });
        return data;
    },
    async actualizar(tasa: number): Promise<TasaDivisa> {
        const api = useCrmApi();
        await api.supabase
            .from("tasa_divisas")
            .update({ activa: false })
            .eq("activa", true);
        return api.insert<TasaDivisa>("tasa_divisas", {
            tasa,
            fecha: new Date().toISOString().slice(0, 10),
            activa: true,
        });
    },
};

// ---------------- Menús (PRD-08) ----------------
export const menusService = {
    async listar(): Promise<
        (Menu & {
            menu_productos: (MenuProducto & {
                producto: { id: number; descripcion: string } | null;
            })[];
        })[]
    > {
        const { data } = await useCrmApi().list<
            Menu & {
                menu_productos: (MenuProducto & {
                    producto: { id: number; descripcion: string } | null;
                })[];
            }
        >("menu", {
            range: false,
            select: "*, menu_productos(*, producto:producto(id, descripcion))",
            order: { column: "id" },
        });
        return data;
    },
    async crear(descripcion: string): Promise<Menu> {
        return useCrmApi().insert<Menu>("menu", { descripcion });
    },
    async editar(id: number, descripcion: string): Promise<Menu> {
        return useCrmApi().update<Menu>("menu", id, { descripcion });
    },
    async eliminar(id: number): Promise<void> {
        return useCrmApi().remove("menu", id);
    },
    async agregarProducto(
        menu_id: number,
        producto_id: number,
    ): Promise<MenuProducto> {
        return useCrmApi().insert<MenuProducto>("menu_producto", {
            menu_id,
            producto_id,
        });
    },
    async quitarProducto(id: number): Promise<void> {
        return useCrmApi().remove("menu_producto", id);
    },
};
