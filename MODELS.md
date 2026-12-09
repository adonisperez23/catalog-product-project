# Modelos del proyecto RLCMS

Backend **Django + Django REST Framework**. 4 apps, 11 modelos.

- `rlcms/apps/productos` — catálogo de productos, menús y recetas
- `rlcms/apps/clientes` — clientes y sus tipos
- `rlcms/apps/pedidos` — facturas, impuestos, pagos y líneas de detalle
- `rlcms/apps/egresos` — salidas de producto registradas por empleados

---

## Diagrama de relaciones

```mermaid
erDiagram
    TipoCliente ||--o{ Cliente : tiene
    Categoria ||--o{ Producto : agrupa
    UnidadMedida ||--o{ Producto : mide
    Menu ||--o{ MenuProducto : incluye
    Producto ||--o{ MenuProducto : aparece
    Producto ||--o{ ProductoMateriaPrima : compone
    Producto ||--o{ ProductoMateriaPrima : es_materia_prima
    TipoPago ||--o{ TipoPagoFactura : forma_de_pago
    Factura ||--o{ TipoPagoFactura : paga_con
    Impuesto ||--o{ Factura : aplica
    Cliente ||--o{ Factura : recibe
    User ||--o{ Factura : emite
    Factura ||--o{ FacturaProducto : contiene
    Producto ||--o{ FacturaProducto : se_factura
    Producto ||--o{ Egreso : sale_en
    User ||--o{ Egreso : registra
```

---

## 1. App `productos` (5 modelos)

### UnidadMedida

| Campo | Tipo | Restricciones |
|-------|------|---------------|
| simbolo | CharField(max_length=3) | |
| descripcion | CharField(max_length=15) | |

### Categoria

| Campo | Tipo | Restricciones |
|-------|------|---------------|
| descripcion | CharField(max_length=20) | |

- `Meta.ordering = ['descripcion']`

### Menu

| Campo | Tipo | Restricciones |
|-------|------|---------------|
| descripcion | CharField(max_length=40) | **unique** |

- `Meta.ordering = ['id']`

### Producto

| Campo | Tipo | Relación / Restricciones |
|-------|------|--------------------------|
| categoria | FK → Categoria | `on_delete=CASCADE`, obligatorio |
| unidad_medida | FK → UnidadMedida | `on_delete=CASCADE`, obligatorio |
| descripcion | CharField(max_length=40) | **unique** |
| minimo | Decimal(4,2) | |
| disponible | BooleanField | default=True |
| materia_prima | BooleanField | default=True (indica que es insumo) |
| merma | Decimal(4,2) | |
| precio_venta | Decimal(18,2) | null=True |
| consumo_familiar | BooleanField | default=False |
| procesado | BooleanField | obligatorio (sin default) |

### ProductoMateriaPrima (tabla puente: autorelación sobre Producto)

| Campo | Relación |
|-------|----------|
| producto | FK → Producto (`CASCADE`) |
| materia_prima | FK → Producto (`CASCADE`, `related_name='producto_materia_prima'`) |
| cantidad | Decimal(4,2) |

**Regla:** un producto se compone de N materias primas (también `Producto`). Que `producto != materia_prima` debe garantizarlo la lógica de aplicación (no está en la DB).

### MenuProducto (tabla puente N↔N Menu–Producto)

| Campo | Relación |
|-------|----------|
| menu | FK → Menu (`CASCADE`) |
| producto | FK → Producto (`CASCADE`) |

- `Meta.ordering = ['menu_id', 'producto_id']`

---

## 2. App `clientes` (2 modelos)

### TipoCliente

| Campo | Tipo |
|-------|------|
| nomenclatura | CharField(max_length=1) |
| descripcion | CharField(max_length=13) |

### Cliente

| Campo | Tipo | Relación / Restricciones |
|-------|------|--------------------------|
| codigo | CharField(max_length=10) | **primary_key** (no usa `id` autoincremental) |
| tipo_cliente | FK → TipoCliente | `CASCADE`, obligatorio |
| nombre | CharField(max_length=100) | |
| domicilio | TextField | |
| telefono | CharField(max_length=11) | |

---

## 3. App `pedidos` (5 modelos)

### TipoPago

| Campo | Tipo |
|-------|------|
| descripcion | CharField(max_length=30) |
| tasa | Decimal(18,2) |
| referencia | BooleanField default=False |

### Impuesto

| Campo | Tipo |
|-------|------|
| descripcion | CharField(max_length=20) |
| valor | Decimal(4,2) |

- `Meta.ordering = ['-id']` → el registro más reciente representa el IVA vigente.

### Factura

| Campo | Tipo | Relación / Restricciones |
|-------|------|--------------------------|
| empleado | FK → `auth.User` | `CASCADE`, obligatorio |
| cliente | FK → Cliente | `CASCADE`, obligatorio |
| impuesto | FK → Impuesto | `CASCADE`, obligatorio; **default = último Impuesto al importar el módulo** |
| fecha | DateTimeField | |
| mesa | PositiveSmallIntegerField | null/blank |
| credito | BooleanField | default=False |
| espera | BooleanField | default=True |

- `Meta.ordering = ['-id']`

### TipoPagoFactura (pago parcial/total de una factura)

| Campo | Relación / Tipo |
|-------|-----------------|
| tipo_pago | FK → TipoPago (`CASCADE`) |
| factura | FK → Factura (`CASCADE`) |
| monto | Decimal(18,2) |
| referencia | PositiveSmallIntegerField null |
| tasa | Decimal(18,2) |

### FacturaProducto (línea de detalle)

| Campo | Relación / Tipo |
|-------|-----------------|
| factura | FK → Factura (`CASCADE`) |
| producto | FK → Producto (`CASCADE`) |
| cantidad | PositiveSmallIntegerField |
| precio | Decimal(18,2) |
| tasa | Decimal(18,2) |
| especificacion | TextField null |
| pedido | PositiveSmallIntegerField (orden de preparación) |

- `Meta.ordering = ['-id', 'pedido']`

---

## 4. App `egresos` (1 modelo)

### Egreso

| Campo | Relación / Tipo |
|-------|-----------------|
| producto | **ManyToMany → Producto** (blank=False) |
| empleado | FK → `auth.User` (`CASCADE`) |
| momento | CharField(max_length=100) |
| costo_unitario | Decimal(18,2) |
| cantidad | Decimal(4,2) |
| fecha | DateField |

---

## Tabla resumen de relaciones

| Origen | Campo | Tipo | Destino | on_delete |
|--------|-------|------|---------|-----------|
| Producto | categoria | FK | Categoria | CASCADE |
| Producto | unidad_medida | FK | UnidadMedida | CASCADE |
| ProductoMateriaPrima | producto | FK | Producto | CASCADE |
| ProductoMateriaPrima | materia_prima | FK | Producto (`related_name=producto_materia_prima`) | CASCADE |
| MenuProducto | menu | FK | Menu | CASCADE |
| MenuProducto | producto | FK | Producto | CASCADE |
| Cliente | tipo_cliente | FK | TipoCliente | CASCADE |
| Factura | empleado | FK | auth.User | CASCADE |
| Factura | cliente | FK | Cliente | CASCADE |
| Factura | impuesto | FK | Impuesto | CASCADE |
| TipoPagoFactura | tipo_pago | FK | TipoPago | CASCADE |
| TipoPagoFactura | factura | FK | Factura | CASCADE |
| FacturaProducto | factura | FK | Factura | CASCADE |
| FacturaProducto | producto | FK | Producto | CASCADE |
| Egreso | empleado | FK | auth.User | CASCADE |
| Egreso | producto | M2M | Producto | — |

---

## Reglas que deben seguir los modelos

1. **CASCADE en todas las FK** — borrar un padre borra los hijos (producto borrado → desaparecen líneas de factura, entradas de menú, recetas y egresos asociados).
2. **PK de `Cliente` es `codigo`** — cualquier FK a Cliente referencia ese string; no existe columna `id`.
3. **FKs obligatorias** (`null=False, blank=False`) salvo opcionales explícitos: `mesa`, `referencia` (en TipoPagoFactura), `especificacion`, `precio_venta`.
4. **Tablas puente sin unicidad en DB** — `MenuProducto` y `ProductoMateriaPrima` no declaran `unique_together`; la unicidad debe garantizarla la aplicación.
5. **`Factura.impuesto`** se resuelve una sola vez al importar el módulo; cambiar el IVA vigente no afecta defaults ya escritos en filas existentes.
6. **Orden por defecto** — `Impuesto` y `Factura` usan `-id` (más reciente primero); `Categoria` por `descripcion`; `Menu`, `MenuProducto` y `FacturaProducto` por id o compuestos.
7. **Productos compuestos** — `Producto.materia_prima=True` indica insumo; la receta se lee en `ProductoMateriaPrima`.
8. **Empleados** — `Factura.empleado` y `Egreso.empleado` apuntan a `django.contrib.auth.models.User`.

---

## Observaciones / bugs detectados

- `Egreso.__str__` usa `self.descripcion`, que **no existe** → `AttributeError` al imprimir un Egreso (`rlcms/apps/egresos/models.py:24`).
- `Producto.__str__` formatea 2 argumentos con 3 placeholders → `TypeError` (`rlcms/apps/productos/models.py:49-51`).
- `ProductoMateriaPrima` sin `__str__` ni protección `producto != materia_prima`.
- Sin `related_name` en la FK `producto` de `ProductoMateriaPrima` (solo `materia_prima` lo tiene) → accesos inversos ambiguos desde `Producto`.
- `Factura` ejecuta una query en el cuerpo de la clase al importar (`Impuesto.objects...`), lo que falla si la tabla aún no existe durante migraciones iniciales.
