# Requerimientos Funcionales — RLCMS (Restaurant Los Cinco Mejores Sabores C.A)

Documento de requerimientos funcionales de la aplicación **rlcms-vue**, sistema web administrativo/TPV para el restaurante "Los Cinco Mejores Sabores C.A" (RIF: J-29708212-3).

---

## 1. Introducción

### 1.1 Descripción general
Aplicación SPA de gestión y punto de venta (TPV) para restaurante que permite: toma de pedidos, facturación (crédito y contado), gestión de clientes, productos, empleados, compras/egresos, control de pagos con tasa de divisas y reportes de estadísticas.

### 1.2 Stack técnico
- **Frontend:** Vue 2.6 + Vue Router (history mode) + Bootstrap-Vue 4
- **HTTP:** axios (vía vue-axios)
- **Moneda:** filtros `$` (dólares) y `Bs` (bolívares) — `vue-currency-filter`
- **Backend:** API REST separada en `http://…:8000` (patrón Django/DRF), endpoints definidos en `config/dev.env.js`

### 1.3 Alcance
Sistema web multiusuario con dos roles (administrador y empleado), consumiendo ~25 endpoints REST para: autenticación, clientes, productos, menús, pedidos/facturas, pagos, egresos, empleados, estadísticas e impresión de tickets.

---

## 2. Autenticación y seguridad

| ID | Requerimiento |
|----|---------------|
| **AUT-01** | El usuario debe iniciar sesión con usuario y contraseña (`POST /apiegresos/authenticacion`). |
| **AUT-02** | Tras autenticar, el sistema debe guardar en `localStorage`: `token`, `usuario` y flag `administrador`. |
| **AUT-03** | Todas las rutas (excepto `/registro` y 404) requieren autenticación; sin token se redirige a `/registro`. |
| **AUT-04** | El rol **administrador** habilita las opciones "GESTIONAR EMPLEADO" y "FINANZAS" en el menú principal; el empleado no las ve. |
| **AUT-05** | El usuario debe poder cerrar sesión desde el header (limpia `localStorage` y redirige a login). |
| **AUT-06** | El endpoint `/registro` debe mostrar el formulario de login. |

---

## 3. Gestión de clientes

| ID | Requerimiento |
|----|---------------|
| **CLI-01** | Registrar un nuevo cliente (`POST /apiclientes/cliente`) con sus datos y tipo de cliente. |
| **CLI-02** | Editar un cliente existente (`PUT`). |
| **CLI-03** | Buscar clientes localmente por nombre/datos en el formulario de alta. |
| **CLI-04** | Listar clientes paginados (`GET`), con paginación Bootstrap-Vue. |
| **CLI-05** | Consultar tipos de cliente desde `/apiclientes/tipocliente`. |
| **CLI-06** | Seleccionar un cliente como paso previo a crear un pedido (`/pedido/solicitud`). |
| **CLI-07** | Mostrar alertas temporizadas (3 s) al guardar/editar correctamente. |

---

## 4. Gestión de productos y menús

| ID | Requerimiento |
|----|---------------|
| **PRD-01** | Registrar un producto (`POST /apiproductos/producto`). |
| **PRD-02** | Editar un producto (`PUT`). |
| **PRD-03** | Eliminar un producto (`DELETE`) desde el listado, con confirmación modal. |
| **PRD-04** | Listar productos paginados con filtros (categoría, disponibilidad). |
| **PRD-05** | Gestionar categorías de producto: **Almuerzo, Almidón, Granos, Contorno, Bebida, Postre, Extra, Envase** (`/apiproductos/categoria`). |
| **PRD-06** | Gestionar unidades de medida (`/apiproductos/unidad`). |
| **PRD-07** | Gestionar disponibilidad de productos (`/apiproductos/producto/disponible`). |
| **PRD-08** | Consultar menús pre-armados y su composición (`/apiproductos/menu`, `/menuproducto`). |
| **PRD-09** | Mostrar alertas temporizadas al guardar/editar. |

---

## 5. Gestión de empleados (solo administrador)

| ID | Requerimiento |
|----|---------------|
| **EMP-01** | Registrar un empleado con usuario y contraseña (`POST /apiegresos/empleado`). |
| **EMP-02** | Listar empleados. |
| **EMP-03** | Eliminar un empleado (`DELETE`), con confirmación modal. |
| **EMP-04** | Solo el rol administrador puede acceder a `/empleado`. |

---

## 6. Gestión de egresos / compras

| ID | Requerimiento |
|----|---------------|
| **EGR-01** | Registrar un egreso/compra (`POST /apiegresos/egreso`). |
| **EGR-02** | Editar un egreso (`PUT`). |
| **EGR-03** | Listar egresos paginados (`GET /apiegresos/egreso`). |
| **EGR-04** | Consultar empleados asociados a egresos (`/apiegresos/empleado`). |
| **EGR-05** | Mostrar alertas temporizadas al guardar/editar. |

---

## 7. Gestión de pedidos

| ID | Requerimiento |
|----|---------------|
| **PED-01** | Ensamblar un nuevo pedido seleccionando productos por categoría (Almuerzo, Almidón, Granos, Contorno, Bebida, Postre, Extra, Envase). |
| **PED-02** | Agregar un menú pre-armado al pedido de forma rápida. |
| **PED-03** | Especificar cantidades y notas/especificaciones libres por línea del pedido. |
| **PED-04** | Marcar el pedido como "para llevar" (suma automáticamente el costo del envase). |
| **PED-05** | Agregar, modificar y quitar pedidos locales antes de facturar. |
| **PED-06** | Crear la factura a partir del pedido: `POST /apipedidos/factura` + `POST /apipedidos/facturaproductos` (renglones por componente del plato), indicando fecha, cliente, empleado y mesa. |
| **PED-07** | Tras facturar, redirigir al detalle de factura (`/factura/:id`) o abrirlo en ventana nueva. |
| **PED-08** | Visualizar los pedidos en espera agrupados por factura (`GET /apipedidos/pedidos/espera`), con datos de cliente, mesa y empleado. |
| **PED-09** | Marcar/desmarcar un pedido como "en espera" (`PUT /apipedidos/factura-en-espera`). |
| **PED-10** | Modificar un pedido dentro de una factura existente (`PUT /apipedidos/facturapedido`). |
| **PED-11** | Eliminar un pedido de una factura (`DELETE`). |
| **PED-12** | Agregar nuevos pedidos a una factura ya creada. |
| **PED-13** | Imprimir el ticket de un pedido o de una factura (`/apipedidos/imprimiendopedido/{pedido\|factura}/{id}`). |

---

## 8. Facturación

| ID | Requerimiento |
|----|---------------|
| **FAC-01** | Visualizar el detalle de una factura: renglones, cliente, mesa, empleado, fecha (`GET /apipedidos/factura`). |
| **FAC-02** | Calcular subtotal, impuesto (%) y total en **Bs** y **$** según la tasa de divisas vigente. |
| **FAC-03** | Cambiar el tipo de factura entre **crédito** y **contado** (`PUT /apipedidos/factura/tipo`). |
| **FAC-04** | Registrar pagos con métodos de pago configurables (`/apipedodos/tipopago…`): pagos parciales y abonos. |
| **FAC-05** | Validar montos: exceso de pago y estado "ya cancelada". |
| **FAC-06** | Convertir montos entre Bs y $ usando la tasa de divisas vigente. |
| **FAC-07** | Separar una factura en dos (crear nueva factura para otro cliente) y abrir el resultado en ventana nueva. |
| **FAC-08** | Anular/eliminar una factura (`DELETE /apipedidos/factura`). |
| **FAC-09** | Listar facturas paginadas (`/listaFactura`). |
| **FAC-10** | Imprimir el ticket de la factura completa. |

---

## 9. Estadísticas y finanzas (solo administrador)

| ID | Requerimiento |
|----|---------------|
| **FIN-01** | Consultar ingresos totales por fecha y por rango de fechas. |
| **FIN-02** | Consultar número de facturas por fecha, por cliente y por crédito. |
| **FIN-03** | Consultar gastos/egresos por fecha, rango de fechas, empleado y producto. |
| **FIN-04** | Mostrar totales: platos vendidos, bebidas, comidas para llevar y sumatorias de costos. |
| **FIN-05** | Consultar el endpoint `/apipedidos/estadistica/{tipo}/{fecha}`. |
| **FIN-06** | Actualizar la tasa de divisas (`GET`/`PUT` tasa, id 3) desde el panel. |
| **FIN-07** | Solo el rol administrador puede acceder a `/estadistica`. |

---

## 10. Requerimientos no funcionales

| ID | Requerimiento |
|----|---------------|
| **NF-01** | Interfaz en **español** (sin i18n). |
| **NF-02** | UI responsive basada en Bootstrap 4 + Bootstrap-Vue. |
| **NF-03** | Estado global gestionado en `App.vue` (sin Vuex) y propagado por props. |
| **NF-04** | Listados con paginación (5–10 elementos por página). |
| **NF-05** | Confirmaciones destructivas mediante modales (`$bvModal`). |
| **NF-06** | Formateo de moneda dual: `$` (USD) y `Bs` (VES). |
| **NF-07** | Reloj en vivo en header y pantalla principal. |
| **NF-08** | Página 404 para rutas no encontradas. |
| **NF-09** | Dependencia total de la API backend en puerto 8000 (los endpoints se configuran por variables de entorno webpack). |
| **NF-10** | Sin interceptor HTTP: las peticiones no envían headers de autorización (el token solo sirve como flag de sesión en el cliente). |

---

## Anexo — Módulos y rutas

| Ruta | Módulo |
|------|--------|
| `/` | Menú principal |
| `/registro` | Login |
| `/cliente?id=` | Alta/edición de cliente |
| `/clientes/listado` | Listado de clientes |
| `/producto?id=` | Alta/edición de producto |
| `/productos/listado` | Listado de productos |
| `/egreso?id=` | Alta/edición de egreso |
| `/egreso/listado` | Listado de egresos |
| `/empleado` | Empleados (admin) |
| `/pedido/solicitud` | Selección de cliente para pedido |
| `/pedido?cliente=` | Ensamblado de pedido |
| `/pedidos` | Pedidos en espera |
| `/factura/:factura` | Detalle/edición de factura |
| `/listaFactura` | Listado de facturas |
| `/estadistica` | Finanzas/estadísticas (admin) |
| `/not-found` y `*` | 404 |
