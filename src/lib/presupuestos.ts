/**
 * Núcleo de cálculo de presupuestos de R&M Motors.
 *
 * Mantener este módulo puro: no accede a Supabase ni modifica documentos.
 * Los importes se expresan en pesos y se redondean a 2 decimales.
 */

export type TipoItemPresupuesto = "reparacion" | "repuesto" | "material";

export interface ItemPresupuesto {
  id: string;
  descripcion: string;
  tipo: TipoItemPresupuesto;
  cantidad: number;
  precioUnitario: number;
  /** Sólo aplica a reparaciones. Se completa al cerrar el trabajo real. */
  completado?: boolean;
}

export interface ConfiguracionImpuestos {
  ivaActivo: boolean;
  ivaPorcentaje: number;
  descuentoManualActivo: boolean;
  descuentoManualPorcentaje: number;
  /** Permite definir explícitamente la base fiscal según el criterio contable adoptado. */
  ivaSobre: "neto_con_descuentos" | "subtotal_sin_descuentos";
}

export interface ReglaBonificacion {
  activa: boolean;
  minimoReparaciones: number;
  minimoManoObra: number;
  porcentaje: number;
  maximoTrabajosPendientes: number;
}

export interface ResultadoPresupuesto {
  subtotalReparaciones: number;
  subtotalRepuestos: number;
  subtotalMateriales: number;
  subtotal: number;
  descuentoManual: number;
  bonificacionAutomatica: number;
  baseAntesDeIva: number;
  baseIva: number;
  iva: number;
  total: number;
  bonificacionAplicada: boolean;
  reparacionesCompletadas: number;
  reparacionesPendientes: number;
}

const REDONDEAR = (valor: number) => Math.round((valor + Number.EPSILON) * 100) / 100;

function validarPorcentaje(nombre: string, valor: number): void {
  if (!Number.isFinite(valor) || valor < 0 || valor > 100) {
    throw new RangeError(`${nombre} debe estar entre 0 y 100`);
  }
}

function validarImporte(nombre: string, valor: number): void {
  if (!Number.isFinite(valor) || valor < 0) {
    throw new RangeError(`${nombre} debe ser un número mayor o igual a cero`);
  }
}

export const BONIFICACION_RM_PREDETERMINADA: ReglaBonificacion = {
  activa: true,
  minimoReparaciones: 4,
  minimoManoObra: 300_000,
  porcentaje: 10,
  maximoTrabajosPendientes: 1,
};

export const CONFIGURACION_FISCAL_PREDETERMINADA: ConfiguracionImpuestos = {
  ivaActivo: false,
  ivaPorcentaje: 21,
  descuentoManualActivo: false,
  descuentoManualPorcentaje: 0,
  ivaSobre: "neto_con_descuentos",
};

/**
 * Calcula el presupuesto sin mutar los ítems.
 * La bonificación sólo se determina con el avance real: nunca se descuenta
 * automáticamente sobre trabajos todavía no marcados como completados.
 */
export function calcularPresupuesto(
  items: ItemPresupuesto[],
  impuestos: ConfiguracionImpuestos = CONFIGURACION_FISCAL_PREDETERMINADA,
  reglaBonificacion: ReglaBonificacion = BONIFICACION_RM_PREDETERMINADA,
): ResultadoPresupuesto {
  validarPorcentaje("IVA", impuestos.ivaPorcentaje);
  validarPorcentaje("Descuento manual", impuestos.descuentoManualPorcentaje);
  validarPorcentaje("Bonificación", reglaBonificacion.porcentaje);
  validarImporte("Mínimo de mano de obra", reglaBonificacion.minimoManoObra);

  for (const item of items) {
    if (!item.id.trim()) throw new Error("Cada ítem debe tener un identificador");
    if (!item.descripcion.trim()) throw new Error("Cada ítem debe tener una descripción");
    validarImporte("Cantidad", item.cantidad);
    validarImporte("Precio unitario", item.precioUnitario);
  }

  const importe = (item: ItemPresupuesto) => REDONDEAR(item.cantidad * item.precioUnitario);
  const reparaciones = items.filter((item) => item.tipo === "reparacion");
  const repuestos = items.filter((item) => item.tipo === "repuesto");
  const materiales = items.filter((item) => item.tipo === "material");

  const subtotalReparaciones = REDONDEAR(reparaciones.reduce((s, item) => s + importe(item), 0));
  const subtotalRepuestos = REDONDEAR(repuestos.reduce((s, item) => s + importe(item), 0));
  const subtotalMateriales = REDONDEAR(materiales.reduce((s, item) => s + importe(item), 0));
  const subtotal = REDONDEAR(subtotalReparaciones + subtotalRepuestos + subtotalMateriales);

  const reparacionesCompletadas = reparaciones.filter((item) => item.completado === true).length;
  const reparacionesPendientes = reparaciones.length - reparacionesCompletadas;
  const cumpleBonificacion =
    reglaBonificacion.activa &&
    reparaciones.length >= reglaBonificacion.minimoReparaciones &&
    subtotalReparaciones >= reglaBonificacion.minimoManoObra &&
    reparacionesPendientes <= reglaBonificacion.maximoTrabajosPendientes &&
    reparacionesCompletadas > 0;

  const manoObraCompletada = REDONDEAR(
    reparaciones.filter((item) => item.completado === true).reduce((s, item) => s + importe(item), 0),
  );
  const bonificacionAutomatica = cumpleBonificacion
    ? REDONDEAR(manoObraCompletada * (reglaBonificacion.porcentaje / 100))
    : 0;

  const descuentoManual = impuestos.descuentoManualActivo
    ? REDONDEAR(subtotal * (impuestos.descuentoManualPorcentaje / 100))
    : 0;
  const baseAntesDeIva = REDONDEAR(Math.max(0, subtotal - descuentoManual - bonificacionAutomatica));
  const baseIva =
    impuestos.ivaActivo && impuestos.ivaSobre === "subtotal_sin_descuentos"
      ? subtotal
      : baseAntesDeIva;
  const iva = impuestos.ivaActivo
    ? REDONDEAR(baseIva * (impuestos.ivaPorcentaje / 100))
    : 0;

  return {
    subtotalReparaciones,
    subtotalRepuestos,
    subtotalMateriales,
    subtotal,
    descuentoManual,
    bonificacionAutomatica,
    baseAntesDeIva,
    baseIva,
    iva,
    total: REDONDEAR(baseAntesDeIva + iva),
    bonificacionAplicada: bonificacionAutomatica > 0,
    reparacionesCompletadas,
    reparacionesPendientes,
  };
}
