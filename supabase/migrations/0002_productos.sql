-- ============================================================
-- RLCMS — Migración 0002: productos, menús, recetas
-- MODELS.md app productos (Producto, ProductoMateriaPrima,
-- Menu, MenuProducto)
-- ============================================================

-- ------------------------------------------------------------
-- Menu (MODELS.md)
-- descripcion CharField(40) unique, ordering ['id']
-- ------------------------------------------------------------
create table public.menu (
    id          serial primary key,
    descripcion varchar(40) not null unique
);

-- ------------------------------------------------------------
-- Producto (MODELS.md)
-- CASCADE en categoria y unidad_medida
-- ------------------------------------------------------------
create table public.producto (
    id                 serial primary key,
    categoria_id       integer not null references public.categoria (id) on delete cascade,
    unidad_medida_id   integer not null references public.unidad_medida (id) on delete cascade,
    descripcion        varchar(40) not null unique,
    minimo             numeric(4,2) not null default 0,
    disponible         boolean not null default true,
    materia_prima      boolean not null default true,
    merma              numeric(4,2) not null default 0,
    precio_venta       numeric(18,2) null,
    consumo_familiar   boolean not null default false,
    procesado          boolean not null,
    created_at         timestamptz not null default now(),
    updated_at         timestamptz not null default now()
);

create index idx_producto_categoria on public.producto (categoria_id);
create index idx_producto_disponible on public.producto (disponible);
create index idx_producto_descripcion on public.producto using gin (descripcion gin_trgm_ops);
create index idx_producto_materia_prima on public.producto (materia_prima);

drop trigger if exists producto_updated_at on public.producto;
create trigger producto_updated_at
    before update on public.producto
    for each row execute function public.set_updated_at();

-- ------------------------------------------------------------
-- ProductoMateriaPrima (MODELS.md)
-- Tabla puente: producto se compone de N materias primas.
-- producto != materia_prima garantizado con CHECK (mejora
-- sobre el original que lo dejaba a la app).
-- ------------------------------------------------------------
create table public.producto_materia_prima (
    id               serial primary key,
    producto_id      integer not null references public.producto (id) on delete cascade,
    materia_prima_id integer not null references public.producto (id) on delete cascade,
    cantidad         numeric(4,2) not null default 1,
    constraint chk_pmp_distinto check (producto_id <> materia_prima_id)
);

create index idx_pmp_producto on public.producto_materia_prima (producto_id);
create index idx_pmp_materia on public.producto_materia_prima (materia_prima_id);

-- ------------------------------------------------------------
-- MenuProducto (MODELS.md)
-- N↔N Menu–Producto. SIN unicidad en DB (regla 4: la app
-- garantiza unicidad). ordering lógico menu_id, producto_id.
-- ------------------------------------------------------------
create table public.menu_producto (
    id          serial primary key,
    menu_id     integer not null references public.menu (id) on delete cascade,
    producto_id integer not null references public.producto (id) on delete cascade
);

create index idx_menu_producto_menu on public.menu_producto (menu_id);
create index idx_menu_producto_producto on public.menu_producto (producto_id);
