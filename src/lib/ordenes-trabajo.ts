/**
 * Reglas de dominio para órdenes de trabajo.
 * No persiste datos: las operaciones de UI/servidor deben guardar el resultado
 * y registrar el actor y la fecha en el historial de auditoría.
 */

export type EstadoOrden =
  | "recibido"
  | "diagnostico"
  | "reparacion"
  | "esperando_repuestos"
  | "completado"
  | "entregado"
  | "cancelado";

export type EstadoTrabajo =
  | "pendiente"
  | "en_proceso"
  | "esperando_repuesto"
  | "completado"
  | "no_realizado";

export interface TrabajoOrden {
  id: string;
  descripcion: string;
  estado: EstadoTrabajo;
}

const TRANSICIONES: Record<EstadoOrden, readonly EstadoOrden[]> = {
  recibido: ["diagnostico", "cancelado"],
  diagnostico: ["reparacion", "esperando_repuestos", "completado", "cancelado"],
  reparacion: ["diagnostico", "esperando_repuestos", "completado", "cancelado"],
  esperando_repuestos: ["diagnostico", "reparacion", "cancelado"],
  completado: ["reparacion", "entregado"],
  entregado: [],
  cancelado: [],
};

export function puedeCambiarEstadoOrden(actual: EstadoOrden, siguiente: EstadoOrden): boolean {
  return TRANSICIONES[actual].includes(siguiente);
}

export function validarCambioEstadoOrden(actual: EstadoOrden, siguiente: EstadoOrden): void {
  if (!puedeCambiarEstadoOrden(actual, siguiente)) {
    throw new Error(`No se permite pasar una orden de "${actual}" a "${siguiente}"`);
  }
}

export function calcularAvanceTrabajos(trabajos: TrabajoOrden[]): {
  total: number;
  completados: number;
  pendientes: number;
  porcentaje: number;
} {
  if (trabajos.some((trabajo) => !trabajo.id.trim() || !trabajo.descripcion.trim())) {
    throw new Error("Cada trabajo debe tener identificador y descripción");
  }
  const total = trabajos.length;
  const completados = trabajos.filter((trabajo) => trabajo.estado === "completado").length;
  const pendientes = total - completados;
  return {
    total,
    completados,
    pendientes,
    porcentaje: total === 0 ? 0 : Math.round((completados / total) * 100),
  };
}

/** Impide marcar como entregada una orden con trabajos pendientes. */
export function validarEntregaOrden(estado: EstadoOrden, trabajos: TrabajoOrden[]): void {
  if (estado !== "completado") {
    throw new Error("La orden debe estar completada antes de entregarse");
  }
  const avance = calcularAvanceTrabajos(trabajos);
  if (avance.pendientes > 0) {
    throw new Error("No se puede entregar: todavía hay trabajos sin completar");
  }
}
