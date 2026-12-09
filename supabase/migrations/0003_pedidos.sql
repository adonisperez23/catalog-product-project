-- ============================================================
-- RLCMS — Migración 0003: pedidos / facturación
-- MODELS.md app pedidos: TipoPago, Impuesto, Factura,
-- TipoPagoFactura, FacturaProducto
-- + extras: tasa_divisas (FIN-06), numero y totales (FAC)
-- ============================================================

-- ------------------------------------------------------------
-- TipoPago (MODELS.md)
-- descripcion CharField(30), tasa Decimal(18,2),
-- referencia BooleanField default False
-- ------------------------------------------------------------
create table public.tipo_pago (
    id          serial primary key,
    descripcion varchar(30) not null unique,
    tasa        numeric(18,2) not null default 0,
    referencia  boolean not null default false
);

-- ------------------------------------------------------------
-- Impuesto (MODELS.md)
-- descripcion CharField(20), valor Decimal(4,2)
-- ordering ['-id'] → el más reciente es el IVA vigente
-- ------------------------------------------------------------
create table public.impuesto (
    id          serial primary key,
    descripcion varchar(20) not null,
    valor       numeric(4,2) not null default 0,
    created_at  timestamptz not null default now()
);

create index idx_impuesto_recenta on public.impuesto (id desc);

-- ------------------------------------------------------------
-- TasaDivisas (EXTRA — FIN-06 / FAC-02 / FAC-06)
-- No existe en MODELS.md; requerida por tasa de divisas
-- ------------------------------------------------------------
create table public.tasa_divisas (
    id          serial primary key,
    tasa        numeric(18,4) not null check (tasa > 0),
    fecha       date not null default current_date,
    activa      boolean not null default true,
    created_at  timestamptz not null default now()
);

create index idx_tasa_activa on public.tasa_divisas (activa, fecha desc);

-- ------------------------------------------------------------
-- Factura (MODELS.md)
-- empleado FK→auth.User CASCADE, cliente FK CASCADE,
-- impuesto FK CASCADE (default = último Impuesto al crear),
-- fecha, mesa PositiveSmallInteger null, credito, espera
-- EXTRA: numero unique, subtotal/total denormalizados
-- ------------------------------------------------------------
create table public.factura (
    id              serial primary key,
    empleado_id     uuid not null references public.profiles (id) on delete cascade,
    cliente_codigo  varchar(10) not null references public.cliente (codigo) on delete cascade,
    impuesto_id     integer not null references public.impuesto (id) on delete cascade,
    fecha           timestamptz not null default now(),
    mesa            smallint null,
    credito         boolean not null default false,
    espera          boolean not null default true,
    numero          text unique,
    subtotal        numeric(18,2) not null default 0,
    total           numeric(18,2) not null default 0,
    created_at      timestamptz not null default now(),
    updated_at      timestamptz not null default now()
);

create index idx_factura_fecha on public.factura (fecha desc);
create index idx_factura_cliente on public.factura (cliente_codigo);
create index idx_factura_empleado on public.factura (empleado_id);
create index idx_factura_espera on public.factura (espera);
create index idx_factura_credito on public.factura (credito);

drop trigger if exists factura_updated_at on public.factura;
create trigger factura_updated_at
    before update on public.factura
    for each row execute function public.set_updated_at();

create sequence if not exists public.factura_numero_seq start 1001;

create or replace function public.asignar_numero_factura()
returns trigger
language plpgsql
as $$
begin
    if new.numero is null then
        new.numero := 'F-' || nextval('public.factura_numero_seq');
    end if;
    return new;
end;
$$;

drop trigger if exists factura_numero on public.factura;
create trigger factura_numero
    before insert on public.factura
    for each row execute function public.asignar_numero_factura();

-- ------------------------------------------------------------
-- TipoPagoFactura (MODELS.md) — pago parcial/total
-- tipo_pago FK CASCADE, factura FK CASCADE,
-- monto Decimal(18,2), referencia PositiveSmallInteger null,
-- tasa Decimal(18,2)
-- ------------------------------------------------------------
create table public.tipo_pago_factura (
    id           serial primary key,
    tipo_pago_id integer not null references public.tipo_pago (id) on delete cascade,
    factura_id   integer not null references public.factura (id) on delete cascade,
    monto        numeric(18,2) not null check (monto > 0),
    referencia   smallint null,
    tasa         numeric(18,2) not null default 0
);

create index idx_tpf_factura on public.tipo_pago_factura (factura_id);
create index idx_tpf_tipo on public.tipo_pago_factura (tipo_pago_id);

-- ------------------------------------------------------------
-- FacturaProducto (MODELS.md) — línea de detalle
-- factura FK CASCADE, producto FK CASCADE,
-- cantidad, precio, tasa, especificacion null, pedido
-- ordering ['-id', 'pedido']
-- ------------------------------------------------------------
create table public.factura_producto (
    id             serial primary key,
    factura_id     integer not null references public.factura (id) on delete cascade,
    producto_id    integer not null references public.producto (id) on delete cascade,
    cantidad       smallint not null check (cantidad > 0),
    precio         numeric(18,2) not null default 0,
    tasa           numeric(18,2) not null default 0,
    especificacion text null,
    pedido         smallint not null default 0,
    created_at     timestamptz not null default now()
);

create index idx_fp_factura on public.factura_producto (factura_id);
create index idx_fp_producto on public.factura_producto (producto_id);
create index idx_fp_pedido on public.factura_producto (factura_id, pedido);
