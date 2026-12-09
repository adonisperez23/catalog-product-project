-- ============================================================
-- RLCMS — Migración 0005: vistas de estadísticas (FIN-01..05)
-- Adaptadas al schema MODELS.md
-- ============================================================

-- FIN-01: ingresos totales por fecha
create or replace view public.vw_ingresos_fecha
with (security_invoker = on) as
select
    fecha::date as dia,
    count(*) as facturas,
    sum(subtotal) as subtotal,
    sum(total) as total,
    count(*) filter (where credito) as a_credito
from public.factura
group by fecha::date
order by dia desc;

-- FIN-02: facturas por fecha / cliente / crédito
create or replace view public.vw_facturas_resumen
with (security_invoker = on) as
select
    f.id,
    f.numero,
    f.fecha::date as dia,
    f.fecha,
    f.credito,
    f.espera,
    f.mesa,
    f.subtotal,
    f.total,
    i.descripcion as impuesto_descripcion,
    i.valor as impuesto_valor,
    c.codigo as cliente_codigo,
    c.nombre as cliente,
    c.telefono as cliente_telefono,
    e.nombre as empleado
from public.factura f
join public.cliente c on c.codigo = f.cliente_codigo
join public.profiles e on e.id = f.empleado_id
join public.impuesto i on i.id = f.impuesto_id
order by f.fecha desc;

-- FIN-03: egresos por fecha / empleado / productos
create or replace view public.vw_egresos_resumen
with (security_invoker = on) as
select
    g.id,
    g.fecha,
    g.momento,
    g.costo_unitario,
    g.cantidad,
    (g.costo_unitario * g.cantidad) as costo_total,
    p.nombre as empleado,
    (
        select string_agg(pr.descripcion, ', ' order by pr.descripcion)
        from public.egreso_producto ep
        join public.producto pr on pr.id = ep.producto_id
        where ep.egreso_id = g.id
    ) as productos
from public.egreso g
join public.profiles p on p.id = g.empleado_id
order by g.fecha desc;

-- FIN-04: totales del día — platos, bebidas, para llevar
create or replace view public.vw_totales_dia
with (security_invoker = on) as
select
    fp.created_at::date as dia,
    count(*) filter (
        where c.descripcion in ('Almuerzo', 'Plato')
    ) as platos_vendidos,
    count(*) filter (
        where c.descripcion = 'Bebida'
    ) as bebidas_vendidas,
    count(*) filter (
        where f.mesa is null
    ) as sin_mesa,
    sum(fp.cantidad * fp.precio) as monto_vendido,
    sum(fp.cantidad) as unidades_vendidas
from public.factura_producto fp
join public.factura f on f.id = fp.factura_id
join public.producto pr on pr.id = fp.producto_id
join public.categoria c on c.id = pr.categoria_id
group by fp.created_at::date
order by dia desc;
