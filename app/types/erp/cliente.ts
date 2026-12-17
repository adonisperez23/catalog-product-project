/** MODELS.md — app clientes: TipoCliente */
export type TipoCliente = {
    id: number;
    nomenclatura: string; // char(1)
    descripcion: string; // ≤13
};

/** MODELS.md — app clientes: Cliente (PK = codigo string) */
export type Cliente = {
    codigo: string; // varchar(10) PRIMARY KEY
    tipo_cliente_id: number;
    nombre: string;
    domicilio: string;
    telefono: string;
};

export type ClienteInput = Cliente;

export type ClienteConTipo = Cliente & {
    tipo_cliente: TipoCliente | null;
};
