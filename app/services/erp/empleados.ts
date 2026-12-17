import type { CreateEmpleadoInput, Profile, UserRole } from "~/types/erp/auth";
import type { PageResult } from "~/types/erp/api";

const TABLE = "profiles";

export async function listarEmpleados(page = 1, perPage = 10): Promise<PageResult<Profile>> {
    const api = useErpApi();
    const { data, total } = await api.list<Profile>(TABLE, {
        page,
        perPage,
        order: { column: "nombre" },
    });
    return { data, total, page, perPage };
}

export async function getEmpleado(id: string): Promise<Profile | null> {
    return useErpApi().getById<Profile>(TABLE, id);
}

/** EMP-01: crear empleado — requiere admin (RLS) */
export async function crearEmpleado(input: CreateEmpleadoInput): Promise<void> {
    const api = useErpApi();
    await api.supabase.auth.admin.createUser({
        email: input.email,
        password: input.password,
        email_confirm: true,
        user_metadata: {
            nombre: input.nombre,
            usuario: input.usuario,
            rol: input.rol,
        },
    });
}

export async function editarEmpleado(
    id: string,
    input: Partial<Pick<Profile, "nombre" | "rol" | "activo">>,
): Promise<Profile> {
    return useErpApi().update<Profile>(TABLE, id, input);
}

/** EMP-03: eliminar empleado (desactiva; auth.users requiere service role) */
export async function eliminarEmpleado(id: number | string): Promise<void> {
    const api = useErpApi();
    await api.update<Profile>(TABLE, id as string, { activo: false });
}

export async function listarSoloRoles(rol: UserRole): Promise<Profile[]> {
    const { data } = await useErpApi().list<Profile>(TABLE, {
        range: false,
        filters: { rol, activo: true },
        order: { column: "nombre" },
    });
    return data;
}

/** EGR-04: todos los empleados activos (para selects) */
export async function listarTodosEmpleados(): Promise<Profile[]> {
    const { data } = await useErpApi().list<Profile>(TABLE, {
        range: false,
        filters: { activo: true },
        order: { column: "nombre" },
    });
    return data;
}
