export type UserRole = "admin" | "empleado";

export type Profile = {
    id: string;
    nombre: string;
    usuario: string;
    rol: UserRole;
    activo: boolean;
    created_at: string;
    updated_at: string;
};

export type SessionUser = {
    id: string;
    email?: string;
    nombre: string;
    usuario: string;
    rol: UserRole;
};

export type LoginCredentials = {
    usuario: string;
    password: string;
};

export type CreateEmpleadoInput = {
    email: string;
    password: string;
    nombre: string;
    usuario: string;
    rol: UserRole;
};
