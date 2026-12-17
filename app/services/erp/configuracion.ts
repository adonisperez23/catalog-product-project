/**
 * Configuración del sistema — CRUD de catálogos
 * (PRD-05/06, CLI-05, FAC-04, PRD-08, FIN-06)
 */
import type { Categoria, Menu, MenuProducto, UnidadMedida } from "~/types/erp/producto";
import type { TipoCliente } from "~/types/erp/cliente";
import type { Impuesto, TasaDivisa, TipoPago } from "~/types/erp/factura";

type CatalogService<T> = {
    listar: () => Promise<T[]>;
    crear: (input: Omit<T, "id">) => Promise<T>;
    editar: (id: number, input: Partial<T>) => Promise<T>;
    eliminar: (id: number) => Promise<void>;
};

function makeCatalog<T extends { id: number }>(table: string): CatalogService<T> {
    return {
        async listar() {
            const { data } = await useErpApi().list<T>(table, {
                range: false,
                order: { column: "id", ascending: false },
            });
            return data;
        },
        async crear(input) {
            return useErpApi().insert<T>(table, input as Partial<T>);
        },
        async editar(id, input) {
            return useErpApi().update<T>(table, id, input);
        },
        async eliminar(id) {
            return useErpApi().remove(table, id);
        },
    };
}

// ---------------- Categorías (PRD-05) ----------------
export const categoriasService = makeCatalog<Categoria>("categoria");

// ---------------- Unidades (PRD-06) ----------------
export const unidadesService = {
    async listar(): Promise<UnidadMedida[]> {
        const { data } = await useErpApi().list<UnidadMedida>(
            "unidad_medida",
            { range: false, order: { column: "descripcion" } },
        );
        return data;
    },
    async crear(input: Omit<UnidadMedida, "id">): Promise<UnidadMedida> {
        return useErpApi().insert<UnidadMedida>("unidad_medida", input);
    },
    async editar(
        id: number,
        input: Partial<UnidadMedida>,
    ): Promise<UnidadMedida> {
        return useErpApi().update<UnidadMedida>("unidad_medida", id, input);
    },
    async eliminar(id: number): Promise<void> {
        return useErpApi().remove("unidad_medida", id);
    },
};

// ---------------- Tipos de cliente (CLI-05) ----------------
export const tiposClienteService = makeCatalog<TipoCliente>("tipo_cliente");

// ---------------- Tipos de pago (FAC-04) ----------------
export const tiposPagoService = makeCatalog<TipoPago>("tipo_pago");

// ---------------- Impuestos (FAC-02) ----------------
export const impuestosService = {
    async listar(): Promise<Impuesto[]> {
        const { data } = await useErpApi().list<Impuesto>("impuesto", {
            range: false,
            order: { column: "id", ascending: false },
        });
        return data;
    },
    async crear(
        input: Omit<Impuesto, "id" | "created_at">,
    ): Promise<Impuesto> {
        return useErpApi().insert<Impuesto>("impuesto", input);
    },
    async editar(
        id: number,
        input: Partial<Pick<Impuesto, "descripcion" | "valor">>,
    ): Promise<Impuesto> {
        return useErpApi().update<Impuesto>("impuesto", id, input);
    },
    async eliminar(id: number): Promise<void> {
        return useErpApi().remove("impuesto", id);
    },
    /** El más reciente (mayor id) es el vigente */
    async vigente(): Promise<Impuesto | null> {
        const { data } = await useErpApi().list<Impuesto>("impuesto", {
            perPage: 1,
            order: { column: "id", ascending: false },
        });
        return data[0] ?? null;
    },
};

// ---------------- Tasa de divisas (FIN-06) ----------------
export const tasaService = {
    async vigente(): Promise<TasaDivisa | null> {
        const { data } = await useErpApi().list<TasaDivisa>("tasa_divisas", {
            perPage: 1,
            filters: { activa: true },
            order: { column: "fecha", ascending: false },
        });
        return data[0] ?? null;
    },
    async historial(limit = 10): Promise<TasaDivisa[]> {
        const { data } = await useErpApi().list<TasaDivisa>("tasa_divisas", {
            perPage: limit,
            order: { column: "fecha", ascending: false },
        });
        return data;
    },
    async actualizar(tasa: number): Promise<TasaDivisa> {
        const api = useErpApi();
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
        const { data } = await useErpApi().list<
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
        return useErpApi().insert<Menu>("menu", { descripcion });
    },
    async editar(id: number, descripcion: string): Promise<Menu> {
        return useErpApi().update<Menu>("menu", id, { descripcion });
    },
    async eliminar(id: number): Promise<void> {
        return useErpApi().remove("menu", id);
    },
    async agregarProducto(
        menu_id: number,
        producto_id: number,
    ): Promise<MenuProducto> {
        return useErpApi().insert<MenuProducto>("menu_producto", {
            menu_id,
            producto_id,
        });
    },
    async quitarProducto(id: number): Promise<void> {
        return useErpApi().remove("menu_producto", id);
    },
};
