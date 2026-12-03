# Pendientes para Lovable — Taller Rodante

Este documento separa lo que puede resolverse desde el código de la aplicación de lo que requiere cambios administrados por Lovable en Supabase.

## Antes de aplicar cambios

1. Leer `docs/LOVABLE_SCHEMA_PLAN.md` completo.
2. Revisar el esquema real de Supabase contra las columnas y relaciones propuestas.
3. No borrar ni renombrar tablas/columnas existentes sin una migración compatible.
4. Mantener aislamiento multi-taller: `taller_id` y políticas RLS en todas las tablas de negocio.
5. Mantener los roles en `public.user_roles`; no guardar roles en `perfiles_usuarios`.
6. Regenerar `src/integrations/supabase/types.ts` desde el esquema real al terminar.

## Cambios de base de datos pendientes

- [ ] Configuración fiscal por taller: IVA activado, alícuota, descuentos y condiciones.
- [ ] Presupuestos y renglones de presupuesto, estados, vencimiento y conversión a orden.
- [ ] Snapshot de impuestos/descuentos aplicado en cada documento para preservar históricos.
- [ ] Empleados, especialidades, asignaciones y colaboradores por orden.
- [ ] Proveedores y movimientos de inventario (ingreso, consumo, devolución, ajuste).
- [ ] Diagnósticos estructurados: DTC, síntomas, mediciones, pruebas, resultados, recomendaciones y adjuntos.
- [ ] Historial/auditoría de cambios de órdenes y movimientos.
- [ ] Notificaciones internas y bandeja de sugerencias.
- [ ] Garantías y seguimiento de mantenimientos, si se decide guardar vencimientos por vehículo.

## Operaciones que conviene hacer atómicas en el servidor

- [ ] Crear orden + renglones + pago inicial en una sola RPC transaccional.
- [ ] Convertir presupuesto aprobado en orden sin duplicar renglones ni importes.
- [ ] Aplicar consumo/devolución de stock junto con el cambio del renglón de orden.
- [ ] Recalcular totales y saldos cuando se agregan, modifican o eliminan renglones.
- [ ] Registrar pagos evitando sobrepagos y manteniendo conciliación de caja.
- [ ] Registrar auditoría junto con cada operación sensible.

## Validaciones y seguridad

- [ ] Confirmar RLS para lectura/escritura por taller en todas las tablas nuevas.
- [ ] Restringir configuración, empleados, caja y acciones administrativas según rol.
- [ ] Verificar que un mecánico no pueda cambiar el taller_id ni consultar datos de otro taller.
- [ ] Mantener el bucket de logos privado y servirlos mediante signed URLs.
- [ ] No exponer secretos ni claves de servicio en el navegador.

## Verificación técnica luego de sincronizar

- [ ] Ejecutar instalación de dependencias y `npm run lint`.
- [ ] Ejecutar `npm run build` y `npm test`.
- [ ] Confirmar generación de rutas TanStack, incluida la ruta dinámica de detalle de órdenes.
- [ ] Probar alta y consulta de clientes, vehículos, órdenes, renglones, pagos, caja, stock y turnos.
- [ ] Probar impresión y exportación CSV con tildes, ñ, comillas y valores decimales.
- [ ] Probar en móvil y escritorio con usuarios de ambos roles.
- [ ] Probar con dos talleres distintos para confirmar aislamiento total.

## Nota sobre el código ya disponible

La rama `feature/sistema-completo` incluye mejoras de interfaz y lógica que usan el esquema actual: gestión de órdenes y detalle, registro de pagos parciales, caja, stock, turnos, panel con alertas y exportación CSV. Estos cambios todavía deben pasar por lint/build/tests y una prueba real conectada a Supabase antes de considerarlos listos para producción.

No aplicar los cambios de esquema editando migraciones a mano desde este repositorio: este proyecto establece que Lovable administra el esquema y las migraciones.
