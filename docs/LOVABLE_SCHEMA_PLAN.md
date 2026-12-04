# Ampliación de Supabase para completar Taller Rodante

Este documento es una especificación para aplicar desde Lovable. **No es una migración SQL**: el proyecto indica que Lovable administra el esquema, las migraciones y las políticas RLS.

## Reglas obligatorias de arquitectura

- Toda tabla operativa nueva debe tener `id`, `taller_id` (FK a `talleres.id`, default `public.mi_taller_id()`) y `created_at`.
- RLS habilitado en todas las tablas. Las políticas deben aislar por taller usando `taller_id = public.mi_taller_id()`; no confiar en filtros del cliente.
- Respetar los roles `dueno` y `mecanico` mediante `public.has_role(auth.uid(), taller_id, role)` / `public.user_roles`. No agregar roles a `perfiles_usuarios`.
- Operaciones que creen una orden, sus renglones, pagos o movimientos de stock deben ser transaccionales mediante RPC cuando haya más de una escritura dependiente.
- No permitir que un mecánico cambie datos fiscales, descuentos globales, usuarios, permisos o configuración de suscripción.
- Los documentos históricos deben guardar una copia de las tasas y valores aplicados; cambiar la configuración no puede recalcular presupuestos u órdenes ya emitidos.
- Validar importes y cantidades en servidor, usar numeric/decimal para dinero y mantener índices por `taller_id`, patente, fechas y claves foráneas.

## Esquema que ya existe (no duplicar)

`clientes`, `vehiculos` (incluye `qr_token`), `ordenes_trabajo`, `orden_items`, `movimientos_caja`, `stock_productos`, `turnos`, `talleres`, `perfiles_usuarios` y `user_roles`.

## Tablas nuevas requeridas

### 1. Configuración por taller — `taller_configuracion`
- `iva_habilitado boolean default false`, `iva_porcentaje numeric(5,2) default 21`.
- `descuento_habilitado boolean default false`, `descuento_porcentaje numeric(5,2) default 10`.
- `descuento_modo text` (manual/condicional), `descuento_min_trabajos integer`, `descuento_min_mano_obra numeric`, `descuento_max_pendientes integer`.
- `moneda text default 'ARS'`, `garantia_texto text`, `datos_fiscales jsonb`, `updated_at`.
- Una fila por taller. Solo dueño puede leer/escribir configuración fiscal y comercial.

### 2. Presupuestos — `presupuestos` y `presupuesto_items`
`presupuestos`: número secuencial por taller, cliente_id, vehiculo_id, estado (borrador/enviado/aprobado/rechazado/vencido/convertido), fecha_emision, fecha_vencimiento, notas, subtotal_mano_obra, subtotal_repuestos, subtotal, iva_habilitado_snapshot, iva_porcentaje_snapshot, iva_monto, descuento_porcentaje_snapshot, descuento_monto, total, orden_id nullable, created_by.
`presupuesto_items`: presupuesto_id, tipo (mano_obra/repuesto), descripcion, cantidad, precio_unitario, subtotal, producto_id nullable, orden/trabajo asociado nullable.
RPC para convertir un presupuesto aprobado en orden y copiar sus renglones en una sola transacción; impedir conversión duplicada.

### 3. Completar órdenes existentes
Agregar a `ordenes_trabajo`: `presupuesto_id nullable`, `subtotal_mano_obra`, `subtotal_repuestos`, `iva_habilitado_snapshot`, `iva_porcentaje_snapshot`, `iva_monto`, `descuento_porcentaje_snapshot`, `descuento_monto`, `total_pagado_snapshot` si se decide conservarlo, `updated_at`, `entregado_at nullable`.
Agregar a `orden_items`: `estado text default 'pendiente'`, `costo_unitario numeric`, `proveedor_id nullable`, `responsable_id nullable`, `producto_id nullable` (ya existe), y `updated_at`.
No cambiar el significado de columnas existentes ni eliminar datos.

### 4. Empleados y asignaciones
`empleados`: nombre, teléfono, email, especialidad, activo, user_id nullable (vinculación opcional a cuenta).
`orden_asignaciones`: orden_id, empleado_id, función (responsable/colaborador), fecha_desde, fecha_hasta.
Permisos de acceso vinculados a user_roles; no exponer información de otros talleres.

### 5. Proveedores y movimientos de inventario
`proveedores`: nombre, cuit, teléfono, email, dirección, notas, activo.
`stock_movimientos`: producto_id, tipo (entrada/salida/ajuste/uso_en_orden), cantidad, costo_unitario, orden_id nullable, proveedor_id nullable, motivo, usuario_id.
Toda entrada/salida debe actualizar `stock_productos.cantidad` en una transacción y guardar el movimiento. Al usar repuesto en una orden, descontar stock solo si el usuario confirma que salió físicamente.

### 6. Diagnósticos
`diagnosticos`: vehiculo_id, orden_id nullable, fecha, kilometraje, síntoma, conclusión, recomendación, usuario_id, estado.
`diagnostico_pruebas`: diagnostico_id, sistema/componente, prueba, valor, unidad, resultado, observaciones.
`diagnostico_codigos`: diagnostico_id, codigo_dtc, descripción, estado (actual/intermitente/histórico), datos_congelados jsonb.
Adjuntos en bucket privado con rutas por taller/vehículo; servir mediante URL firmada.

### 7. Historial y auditoría
`orden_historial`: orden_id, usuario_id, acción, campo, valor_anterior jsonb, valor_nuevo jsonb, created_at.
Registrar cambios de estado, importes, renglones, pagos y asignaciones. La auditoría no debe poder editarse desde el cliente.

### 8. Notificaciones y sugerencias
`notificaciones`: usuario_id nullable, tipo, título, mensaje, enlace, leída_at, created_at.
`sugerencias`: nombre, contacto, categoría, descripción, prioridad, estado, respuesta, created_at.
El portal público solo puede crear sugerencias y consultar el historial público asociado al token QR; nunca leer tablas internas.

## Reglas de negocio que debe implementar la aplicación

- IVA apagado: no mostrar ni sumar IVA. IVA encendido: calcularlo con la tasa configurada y mostrar base, IVA y total.
- Guardar snapshot de IVA y descuento en cada presupuesto/orden.
- Descuento configurable. Regla especial solicitada para el taller: mínimo 4 trabajos, mano de obra acumulada mínima ARS 300.000 y máximo 1 trabajo elegible pendiente; si hay 2 o más pendientes no corresponde descuento. Calcular sobre mano de obra efectivamente realizada, no sobre repuestos. El documento al cliente solo muestra el importe del descuento y el total final.
- El sistema no debe inventar stock disponible: impedir egresos que dejen cantidad negativa salvo ajuste autorizado.
- Pagos parciales crean movimientos de caja ligados a la orden; no permitir pagos superiores al saldo salvo autorización explícita.
- Los números de presupuesto y orden deben ser únicos por taller y generarse en servidor.

## Secuencia recomendada para Lovable

1. Crear configuración, presupuestos y renglones con RLS y RPC transaccional.
2. Ampliar órdenes/renglones con snapshots fiscales, estado por trabajo y auditoría.
3. Crear empleados, proveedores y movimientos de inventario.
4. Crear diagnósticos, adjuntos privados y notificaciones.
5. Generar tipos TypeScript de Supabase después de aplicar las migraciones.
6. Probar aislamiento entre dos talleres y roles dueño/mecánico antes de producción.

## Criterios de aceptación

- Un usuario de un taller no puede leer ni modificar registros de otro taller, incluso manipulando peticiones.
- Convertir un presupuesto no duplica órdenes ni renglones si se reintenta.
- Un pago o movimiento de stock fallido no deja datos parciales.
- Los documentos antiguos conservan IVA/descuento originales aunque se cambie la configuración.
- El portal QR muestra solo datos expresamente públicos y no expone datos personales, importes privados ni notas internas.
