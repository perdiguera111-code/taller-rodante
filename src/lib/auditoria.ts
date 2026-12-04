/**
 * Contrato de auditoría para acciones sensibles del taller.
 *
 * Este módulo valida y normaliza eventos, pero no los persiste. La escritura
 * debe realizarse en una tabla protegida por RLS y con actor obtenido de
 * Supabase Auth (nunca desde un formulario del cliente).
 */

export type EntidadAuditable =
  | "cliente"
  | "vehiculo"
  | "presupuesto"
  | "orden_trabajo"
  | "trabajo_orden"
  | "pago"
  | "movimiento_caja"
  | "producto_stock"
  | "turno"
  | "usuario"
  | "configuracion";

export type AccionAuditoria =
  | "crear"
  | "editar"
  | "eliminar"
  | "cambiar_estado"
  | "aprobar"
  | "rechazar"
  | "asignar"
  | "cobrar"
  | "entregar"
  | "iniciar_sesion"
  | "cerrar_sesion";

export interface CambioAuditado {
  /** Nombre técnico del campo; no guardar valores sensibles en este registro. */
  campo: string;
}

export interface EventoAuditoria {
  id: string;
  tallerId: string;
  actorId: string;
  entidad: EntidadAuditable;
  entidadId: string;
  accion: AccionAuditoria;
  ocurridoEn: string;
  cambios: CambioAuditado[];
  /** Referencia corta no sensible, por ejemplo "OT-104". */
  referencia?: string;
}

export interface NuevoEventoAuditoria extends Omit<EventoAuditoria, "ocurridoEn" | "cambios"> {
  ocurridoEn?: string;
  cambios?: CambioAuditado[];
}

const ENTIDADES: readonly EntidadAuditable[] = [
  "cliente", "vehiculo", "presupuesto", "orden_trabajo", "trabajo_orden",
  "pago", "movimiento_caja", "producto_stock", "turno", "usuario", "configuracion",
];

const ACCIONES: readonly AccionAuditoria[] = [
  "crear", "editar", "eliminar", "cambiar_estado", "aprobar", "rechazar",
  "asignar", "cobrar", "entregar", "iniciar_sesion", "cerrar_sesion",
];

function requerido(nombre: string, valor: string): string {
  const limpio = valor.trim();
  if (!limpio) throw new Error(`${nombre} es obligatorio`);
  return limpio;
}

/** Construye un evento sin copiar valores privados de los registros modificados. */
export function crearEventoAuditoria(input: NuevoEventoAuditoria): EventoAuditoria {
  const ocurridoEn = input.ocurridoEn ?? new Date().toISOString();
  if (!Number.isFinite(Date.parse(ocurridoEn))) {
    throw new Error("La fecha del evento de auditoría no es válida");
  }
  if (!ENTIDADES.includes(input.entidad)) throw new Error("Entidad de auditoría no válida");
  if (!ACCIONES.includes(input.accion)) throw new Error("Acción de auditoría no válida");

  const cambios = (input.cambios ?? []).map(({ campo }) => ({
    campo: requerido("El nombre del campo", campo),
  }));

  return {
    id: requerido("El identificador del evento", input.id),
    tallerId: requerido("El taller", input.tallerId),
    actorId: requerido("El usuario responsable", input.actorId),
    entidad: input.entidad,
    entidadId: requerido("El identificador del registro", input.entidadId),
    accion: input.accion,
    ocurridoEn: new Date(ocurridoEn).toISOString(),
    cambios,
    ...(input.referencia?.trim() ? { referencia: input.referencia.trim() } : {}),
  };
}
