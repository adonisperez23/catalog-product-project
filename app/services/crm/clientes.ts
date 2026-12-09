import type { Cliente, ClienteConTipo, TipoCliente } from "~/types/crm/cliente";
import type { PageResult } from "~/types/crm/api";

const TABLE = "cliente";
const SELECT = "*, tipo_cliente:tipo_cliente(*)";

/** CLI-04: listado paginado. PK = codigo (string). */
export async function listarClientes(
    page = 1,
    perPage = 10,
    busqueda = "",
): Promise<PageResult<ClienteConTipo>> {
    const api = useCrmApi();
    const { data, total } = await api.list<ClienteConTipo>(TABLE, {
        page,
        perPage,
        select: SELECT,
        order: { column: "nombre", ascending: true },
        ilike: busqueda ? { nombre: busqueda } : undefined,
    });
    return { data, total, page, perPage };
}

/** CLI-03: búsqueda local por nombre/datos */
export async function buscarClientes(
    busqueda: string,
    limit = 10,
): Promise<ClienteConTipo[]> {
    const api = useCrmApi();
    const { data } = await api.list<ClienteConTipo>(TABLE, {
        page: 1,
        perPage: limit,
        select: SELECT,
        order: { column: "nombre" },
        ilike: busqueda ? { nombre: busqueda } : undefined,
    });
    return data;
}

export async function getCliente(codigo: string): Promise<Cliente | null> {
    return useCrmApi().getById<Cliente>(TABLE, codigo, SELECT, "codigo");
}

/** CLI-01: registrar cliente */
export async function crearCliente(input: Cliente): Promise<Cliente> {
    return useCrmApi().insert<Cliente>(TABLE, input);
}

/** CLI-02: editar cliente por PK codigo */
export async function editarCliente(
    codigo: string,
    input: Partial<Cliente>,
): Promise<Cliente> {
    return useCrmApi().update<Cliente>(TABLE, codigo, input, "codigo");
}

export async function eliminarCliente(codigo: string): Promise<void> {
    return useCrmApi().remove(TABLE, codigo, "codigo");
}

/** CLI-05: tipos de cliente */
export async function listarTiposCliente(): Promise<TipoCliente[]> {
    const { data } = await useCrmApi().list<TipoCliente>("tipo_cliente", {
        range: false,
        order: { column: "nomenclatura" },
    });
    return data;
}
