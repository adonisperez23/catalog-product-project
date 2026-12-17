import type {
    Categoria,
    Menu,
    MenuConProductos,
    MenuProducto,
    Producto,
    ProductoInput,
    ProductoMateriaPrima,
    UnidadMedida,
} from "~/types/erp/producto";
import type { PageResult } from "~/types/erp/api";

const TABLE = "producto";

/** PRD-04: listado paginado con filtros */
export async function listarProductos(
    page = 1,
    perPage = 10,
    filtros: {
        categoria_id?: number;
        disponible?: boolean;
        materia_prima?: boolean;
        busqueda?: string;
    } = {},
): Promise<PageResult<Producto>> {
    const api = useErpApi();
    const { data, total } = await api.list<Producto>(TABLE, {
        page,
        perPage,
        order: { column: "descripcion" },
        filters: {
            categoria_id: filtros.categoria_id,
            disponible: filtros.disponible,
            materia_prima: filtros.materia_prima,
        },
        ilike: filtros.busqueda
            ? { descripcion: filtros.busqueda }
            : undefined,
    });
    return { data, total, page, perPage };
}

export async function getProducto(id: number): Promise<Producto | null> {
    return useErpApi().getById<Producto>(TABLE, id);
}

/** PRD-01 */
export async function crearProducto(input: ProductoInput): Promise<Producto> {
    return useErpApi().insert<Producto>(TABLE, input);
}

/** PRD-02 */
export async function editarProducto(
    id: number,
    input: Partial<ProductoInput>,
): Promise<Producto> {
    return useErpApi().update<Producto>(TABLE, id, input);
}

/** PRD-03 */
export async function eliminarProducto(id: number): Promise<void> {
    return useErpApi().remove(TABLE, id);
}

/** PRD-07: alternar disponibilidad */
export async function alternarDisponibilidad(
    id: number,
    disponible: boolean,
): Promise<Producto> {
    return useErpApi().update<Producto>(TABLE, id, { disponible });
}

// ------------------------------------------------------------
// Catálogos
// ------------------------------------------------------------

export async function listarCategorias(): Promise<Categoria[]> {
    const { data } = await useErpApi().list<Categoria>("categoria", {
        range: false,
        order: { column: "descripcion" },
    });
    return data;
}

export async function listarUnidades(): Promise<UnidadMedida[]> {
    const { data } = await useErpApi().list<UnidadMedida>("unidad_medida", {
        range: false,
        order: { column: "descripcion" },
    });
    return data;
}

// ------------------------------------------------------------
// Recetas (ProductoMateriaPrima)
// ------------------------------------------------------------

export async function listarRecetas(
    productoId?: number,
): Promise<ProductoMateriaPrima[]> {
    const api = useErpApi();
    const { data } = await api.list<ProductoMateriaPrima>(
        "producto_materia_prima",
        {
            range: false,
            filters: productoId ? { producto_id: productoId } : undefined,
            order: { column: "id" },
        },
    );
    return data;
}

export async function agregarIngrediente(
    input: Omit<ProductoMateriaPrima, "id">,
): Promise<ProductoMateriaPrima> {
    return useErpApi().insert<ProductoMateriaPrima>(
        "producto_materia_prima",
        input,
    );
}

export async function quitarIngrediente(id: number): Promise<void> {
    return useErpApi().remove("producto_materia_prima", id);
}

// ------------------------------------------------------------
// Menús (PRD-08)
// ------------------------------------------------------------

export async function listarMenus(): Promise<MenuConProductos[]> {
    const { data } = await useErpApi().list<MenuConProductos>("menu", {
        range: false,
        select: "*, menu_productos(*, producto:producto(*))",
        order: { column: "id" },
    });
    return data;
}

export async function crearMenu(
    input: Pick<Menu, "descripcion">,
): Promise<Menu> {
    return useErpApi().insert<Menu>("menu", input);
}

export async function editarMenu(
    id: number,
    input: Partial<Menu>,
): Promise<Menu> {
    return useErpApi().update<Menu>("menu", id, input);
}

export async function eliminarMenu(id: number): Promise<void> {
    return useErpApi().remove("menu", id);
}

export async function agregarProductoAMenu(
    input: Omit<MenuProducto, "id">,
): Promise<MenuProducto> {
    return useErpApi().insert<MenuProducto>("menu_producto", input);
}

export async function quitarProductoDeMenu(id: number): Promise<void> {
    return useErpApi().remove("menu_producto", id);
}
