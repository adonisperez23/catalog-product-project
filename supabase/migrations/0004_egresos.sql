-- ============================================================
-- RLCMS — Migración 0004: egresos
-- MODELS.md app egresos: Egreso (M2M → Producto)
-- ============================================================

-- ------------------------------------------------------------
-- Egreso (MODELS.md)
-- empleado FK→auth.User CASCADE,
-- momento CharField(100), costo_unitario Decimal(18,2),
-- cantidad Decimal(4,2), fecha DateField
-- ------------------------------------------------------------
create table public.egreso (
    id              serial primary key,
    empleado_id     uuid not null references public.profiles (id) on delete cascade,
    momento         varchar(100) not null,
    costo_unitario  numeric(18,2) not null default 0,
    cantidad        numeric(4,2) not null default 1,
    fecha           date not null default current_date,
    created_at      timestamptz not null default now(),
    updated_at      timestamptz not null default now()
);

create index idx_egreso_fecha on public.egreso (fecha);
create index idx_egreso_empleado on public.egreso (empleado_id);

drop trigger if exists egreso_updated_at on public.egreso;
create trigger egreso_updated_at
    before update on public.egreso
    for each row execute function public.set_updated_at();

-- ------------------------------------------------------------
-- Egreso ↔ Producto (M2M del MODELS.md)
-- Django crea egreso_producto(id, egreso_id, producto_id)
-- ------------------------------------------------------------
create table public.egreso_producto (
    id          serial primary key,
    egreso_id   integer not null references public.egreso (id) on delete cascade,
    producto_id integer not null references public.producto (id) on delete cascade
);

create index idx_egreso_producto_egreso on public.egreso_producto (egreso_id);
create index idx_egreso_producto_producto on public.egreso_producto (producto_id);
