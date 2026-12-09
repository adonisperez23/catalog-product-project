-- ============================================================
-- RLCMS — Seed inicial (MODELS.md + requerimientos PRD/CLI/FAC)
-- Ejecutar después de las migraciones 0001–0006
-- ============================================================

-- UnidadMedida (PRD-06)
insert into public.unidad_medida (simbolo, descripcion) values
    ('und', 'Unidad'),
    ('rac', 'Ración'),
    ('L',   'Litro'),
    ('ml',  'Mililitro'),
    ('g',   'Gramo'),
    ('kg',  'Kilogramo'),
    ('por', 'Porción')
on conflict (simbolo) do nothing;

-- Categoria (PRD-05) — ordering por descripcion
insert into public.categoria (descripcion) values
    ('Almuerzo'),
    ('Almidón'),
    ('Granos'),
    ('Contorno'),
    ('Bebida'),
    ('Postre'),
    ('Extra'),
    ('Envase')
on conflict (descripcion) do nothing;

-- TipoCliente (CLI-05) — nomenclatura char(1)
insert into public.tipo_cliente (nomenclatura, descripcion) values
    ('R', 'Regular'),
    ('F', 'Frecuente'),
    ('E', 'Empresa'),
    ('D', 'Delivery')
on conflict (nomenclatura) do nothing;

-- TipoPago (FAC-04)
insert into public.tipo_pago (descripcion, tasa, referencia) values
    ('Efectivo USD', 1.00, false),
    ('Efectivo Bs',  1.00, false),
    ('Pago Móvil',   1.00, true),
    ('Zelle',        1.00, true),
    ('Transferencia',1.00, true),
    ('Tarjeta',      1.00, true)
on conflict (descripcion) do nothing;

-- Impuesto — más reciente = vigente (ordering -id)
insert into public.impuesto (descripcion, valor) values
    ('IVA 16%', 16.00),
    ('IVA 8%',  8.00),
    ('Sin IVA', 0.00);

-- TasaDivisas inicial (FIN-06)
insert into public.tasa_divisas (tasa, fecha, activa)
values (36.50, current_date, true);

-- ------------------------------------------------------------
-- Usuario admin:
-- 1) Crear usuario en Supabase Auth
-- 2) Asignar rol:
-- update public.profiles set rol = 'admin' where usuario = 'admin';
-- ------------------------------------------------------------
