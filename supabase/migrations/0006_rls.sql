-- ============================================================
-- RLCMS — Migración 0006: Row Level Security
-- ============================================================

alter table public.profiles enable row level security;
alter table public.unidad_medida enable row level security;
alter table public.categoria enable row level security;
alter table public.tipo_cliente enable row level security;
alter table public.cliente enable row level security;
alter table public.menu enable row level security;
alter table public.producto enable row level security;
alter table public.producto_materia_prima enable row level security;
alter table public.menu_producto enable row level security;
alter table public.tipo_pago enable row level security;
alter table public.impuesto enable row level security;
alter table public.tasa_divisas enable row level security;
alter table public.factura enable row level security;
alter table public.tipo_pago_factura enable row level security;
alter table public.factura_producto enable row level security;
alter table public.egreso enable row level security;
alter table public.egreso_producto enable row level security;

-- ---------------- profiles ----------------
create policy "profiles_select_own_or_admin"
    on public.profiles for select
    using (id = auth.uid() or public.is_admin());

create policy "profiles_update_own_or_admin"
    on public.profiles for update
    using (id = auth.uid() or public.is_admin());

create policy "profiles_admin_insert"
    on public.profiles for insert
    with check (public.is_admin());

create policy "profiles_admin_delete"
    on public.profiles for delete
    using (public.is_admin());

-- ---------------- catálogos: lectura autenticada, escritura admin
-- (configuración del sistema — FIN/PRD/CLI/FAC)
-- ----------------
create policy "unidad_medida_select" on public.unidad_medida for select
    using (public.is_authenticated());
create policy "unidad_medida_admin_write" on public.unidad_medida for all
    using (public.is_admin()) with check (public.is_admin());

create policy "categoria_select" on public.categoria for select
    using (public.is_authenticated());
create policy "categoria_admin_write" on public.categoria for all
    using (public.is_admin()) with check (public.is_admin());

create policy "tipo_cliente_select" on public.tipo_cliente for select
    using (public.is_authenticated());
create policy "tipo_cliente_admin_write" on public.tipo_cliente for all
    using (public.is_admin()) with check (public.is_admin());

create policy "tipo_pago_select" on public.tipo_pago for select
    using (public.is_authenticated());
create policy "tipo_pago_admin_write" on public.tipo_pago for all
    using (public.is_admin()) with check (public.is_admin());

create policy "impuesto_select" on public.impuesto for select
    using (public.is_authenticated());
create policy "impuesto_admin_write" on public.impuesto for all
    using (public.is_admin()) with check (public.is_admin());

create policy "tasa_select" on public.tasa_divisas for select
    using (public.is_authenticated());
create policy "tasa_admin_insert" on public.tasa_divisas for insert
    with check (public.is_admin());
create policy "tasa_admin_update" on public.tasa_divisas for update
    using (public.is_admin());

create policy "menu_select" on public.menu for select
    using (public.is_authenticated());
create policy "menu_admin_write" on public.menu for all
    using (public.is_admin()) with check (public.is_admin());

-- ---------------- clientes: CRUD empleado, delete admin ----------------
create policy "cliente_select" on public.cliente for select
    using (public.is_authenticated());
create policy "cliente_insert" on public.cliente for insert
    with check (public.is_authenticated());
create policy "cliente_update" on public.cliente for update
    using (public.is_authenticated());
create policy "cliente_delete_admin" on public.cliente for delete
    using (public.is_admin());

-- ---------------- productos / recetas / menús ----------------
create policy "producto_select" on public.producto for select
    using (public.is_authenticated());
create policy "producto_write" on public.producto for all
    using (public.is_authenticated()) with check (public.is_authenticated());
create policy "producto_delete_admin" on public.producto for delete
    using (public.is_admin());

create policy "pmp_select" on public.producto_materia_prima for select
    using (public.is_authenticated());
create policy "pmp_write" on public.producto_materia_prima for all
    using (public.is_authenticated()) with check (public.is_authenticated());

create policy "menu_producto_select" on public.menu_producto for select
    using (public.is_authenticated());
create policy "menu_producto_write" on public.menu_producto for all
    using (public.is_authenticated()) with check (public.is_authenticated());

-- ---------------- facturas / renglones / pagos ----------------
create policy "factura_select" on public.factura for select
    using (public.is_authenticated());
create policy "factura_insert" on public.factura for insert
    with check (public.is_authenticated());
create policy "factura_update" on public.factura for update
    using (public.is_authenticated());
create policy "factura_delete_admin" on public.factura for delete
    using (public.is_admin());

create policy "fp_select" on public.factura_producto for select
    using (public.is_authenticated());
create policy "fp_insert" on public.factura_producto for insert
    with check (public.is_authenticated());
create policy "fp_update" on public.factura_producto for update
    using (public.is_authenticated());
create policy "fp_delete" on public.factura_producto for delete
    using (public.is_authenticated());

create policy "tpf_select" on public.tipo_pago_factura for select
    using (public.is_authenticated());
create policy "tpf_insert" on public.tipo_pago_factura for insert
    with check (public.is_authenticated());
create policy "tpf_delete_admin" on public.tipo_pago_factura for delete
    using (public.is_admin());

-- ---------------- egresos ----------------
create policy "egreso_select" on public.egreso for select
    using (public.is_authenticated());
create policy "egreso_insert" on public.egreso for insert
    with check (public.is_authenticated());
create policy "egreso_update" on public.egreso for update
    using (public.is_authenticated());
create policy "egreso_delete_admin" on public.egreso for delete
    using (public.is_admin());

create policy "egreso_producto_select" on public.egreso_producto for select
    using (public.is_authenticated());
create policy "egreso_producto_insert" on public.egreso_producto for insert
    with check (public.is_authenticated());
create policy "egreso_producto_delete" on public.egreso_producto for delete
    using (public.is_authenticated());
