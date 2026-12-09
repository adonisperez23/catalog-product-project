-- ============================================================
-- RLCMS — Migración 0001: extensiones, perfiles, catálogos base
-- Fidelidad MODELS.md + helpers Supabase Auth
-- ============================================================

create extension if not exists "uuid-ossp";
create extension if not exists pg_trgm;

-- ------------------------------------------------------------
-- Perfiles (usuarios del CRM) — sustituyen a django auth.User
-- ------------------------------------------------------------
create type public.user_role as enum ('admin', 'empleado');

create table public.profiles (
    id          uuid primary key references auth.users (id) on delete cascade,
    nombre      text not null,
    usuario     text not null unique,
    rol         public.user_role not null default 'empleado',
    activo      boolean not null default true,
    created_at  timestamptz not null default now(),
    updated_at  timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
    select exists (
        select 1 from public.profiles
        where id = auth.uid() and rol = 'admin' and activo
    );
$$;

create or replace function public.is_authenticated()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
    select auth.uid() is not null;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    insert into public.profiles (id, nombre, usuario, rol)
    values (
        new.id,
        coalesce(new.raw_user_meta_data ->> 'nombre', new.email, 'Usuario'),
        coalesce(new.raw_user_meta_data ->> 'usuario', split_part(coalesce(new.email, ''), '@', 1)),
        coalesce((new.raw_user_meta_data ->> 'rol')::public.user_role, 'empleado')
    );
    return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
    after insert on auth.users
    for each row execute function public.handle_new_user();

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at
    before update on public.profiles
    for each row execute function public.set_updated_at();

-- ------------------------------------------------------------
-- UnidadMedida (MODELS.md)
-- simbolo CharField(3), descripcion CharField(15)
-- ------------------------------------------------------------
create table public.unidad_medida (
    id          serial primary key,
    simbolo     varchar(3)  not null unique,
    descripcion varchar(15) not null
);

-- ------------------------------------------------------------
-- Categoria (MODELS.md)
-- descripcion CharField(20) unique, ordering ['descripcion']
-- ------------------------------------------------------------
create table public.categoria (
    id          serial primary key,
    descripcion varchar(20) not null unique
);

-- ------------------------------------------------------------
-- TipoCliente (MODELS.md)
-- nomenclatura CharField(1), descripcion CharField(13)
-- ------------------------------------------------------------
create table public.tipo_cliente (
    id             serial primary key,
    nomenclatura   varchar(1)  not null unique,
    descripcion    varchar(13) not null
);

-- ------------------------------------------------------------
-- Cliente (MODELS.md)
-- PK = codigo CharField(10) — NO id autoincremental
-- tipo_cliente FK CASCADE obligatorio
-- ------------------------------------------------------------
create table public.cliente (
    codigo          varchar(10) primary key,
    tipo_cliente_id integer not null references public.tipo_cliente (id) on delete cascade,
    nombre          varchar(100) not null,
    domicilio       text not null default '',
    telefono        varchar(11) not null default ''
);

create index idx_cliente_nombre on public.cliente using gin (nombre gin_trgm_ops);
create index idx_cliente_tipo on public.cliente (tipo_cliente_id);
