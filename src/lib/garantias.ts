/**
 * Garantías por reparación para el historial público del QR.
 * Las fechas son YYYY-MM-DD (sin hora) para evitar diferencias de zona horaria.
 * El QR sólo debe recibir estos datos después de validar la visibilidad pública
 * del trabajo en el servidor y la pertenencia al mismo taller/vehículo.
 */

export type EstadoGarantia = "vigente" | "vencida" | "sin_garantia";

export interface GarantiaReparacion {
  reparacionId: string;
  descripcionPublica: string;
  fechaInicio: string;
  fechaVencimiento: string | null;
}

export interface GarantiaPublica extends GarantiaReparacion {
  estado: EstadoGarantia;
  mensaje: string;
}

function parseFecha(fecha: string, nombre: string): Date {
  if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(fecha)) {
    throw new Error(`${nombre} debe tener formato AAAA-MM-DD`);
  }
  const date = new Date(`${fecha}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== fecha) {
    throw new Error(`${nombre} no es una fecha válida`);
  }
  return date;
}

/** Calcula una fecha de vencimiento inclusiva: 30 días desde el inicio vence ese día. */
export function calcularFechaVencimientoGarantia(fechaInicio: string, dias: number): string {
  const inicio = parseFecha(fechaInicio, "La fecha de inicio");
  if (!Number.isInteger(dias) || dias < 0 || dias > 3650) {
    throw new RangeError("La duración de la garantía debe ser un número entero entre 0 y 3650 días");
  }
  inicio.setUTCDate(inicio.getUTCDate() + dias);
  return inicio.toISOString().slice(0, 10);
}

/** Devuelve el estado usando la fecha local del taller suministrada explícitamente. */
export function obtenerEstadoGarantia(
  garantia: GarantiaReparacion,
  fechaActual: string,
): GarantiaPublica {
  if (!garantia.reparacionId.trim()) throw new Error("La reparación debe tener identificador");
  if (!garantia.descripcionPublica.trim()) throw new Error("La reparación debe tener descripción pública");
  parseFecha(garantia.fechaInicio, "La fecha de inicio");
  const hoy = parseFecha(fechaActual, "La fecha actual");

  if (garantia.fechaVencimiento === null) {
    return { ...garantia, estado: "sin_garantia", mensaje: "Esta reparación no tiene garantía registrada." };
  }

  const vencimiento = parseFecha(garantia.fechaVencimiento, "La fecha de vencimiento");
  if (vencimiento < parseFecha(garantia.fechaInicio, "La fecha de inicio")) {
    throw new Error("La fecha de vencimiento no puede ser anterior al inicio de la garantía");
  }

  if (hoy <= vencimiento) {
    return {
      ...garantia,
      estado: "vigente",
      mensaje: `Garantía vigente hasta el ${garantia.fechaVencimiento}.`,
    };
  }

  return {
    ...garantia,
    estado: "vencida",
    mensaje: `Garantía vencida el ${garantia.fechaVencimiento}.`,
  };
}
