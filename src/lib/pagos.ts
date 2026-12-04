/**
 * Reglas puras para pagos parciales y saldo de una orden/presupuesto.
 * La persistencia y la autorización deben resolverse en Supabase con RLS.
 */

export type MedioPago = "efectivo" | "transferencia" | "tarjeta" | "otro";

export interface PagoRegistrado {
  id: string;
  monto: number;
  medio: MedioPago;
  fecha: string;
  anulado?: boolean;
}

export interface EstadoCuenta {
  totalDocumento: number;
  totalCobrado: number;
  saldoPendiente: number;
  creditoAFavor: number;
  estado: "pendiente" | "parcial" | "pagado" | "a_favor";
}

function importeValido(nombre: string, valor: number): void {
  if (!Number.isFinite(valor) || valor < 0) {
    throw new RangeError(`${nombre} debe ser un importe válido mayor o igual a cero`);
  }
}

/** Calcula el saldo usando sólo pagos no anulados. No modifica los pagos recibidos. */
export function calcularEstadoCuenta(totalDocumento: number, pagos: PagoRegistrado[]): EstadoCuenta {
  importeValido("El total del documento", totalDocumento);

  const ids = new Set<string>();
  for (const pago of pagos) {
    if (!pago.id.trim()) throw new Error("Cada pago debe tener identificador");
    if (ids.has(pago.id)) throw new Error("No puede repetirse el identificador de un pago");
    ids.add(pago.id);
    importeValido("El pago", pago.monto);
    if (!Number.isFinite(Date.parse(pago.fecha))) throw new Error("La fecha de un pago no es válida");
    if (!["efectivo", "transferencia", "tarjeta", "otro"].includes(pago.medio)) {
      throw new Error("El medio de pago no es válido");
    }
  }

  const totalCobrado = Math.round(
    pagos.filter((pago) => !pago.anulado).reduce((suma, pago) => suma + pago.monto, 0) * 100,
  ) / 100;
  const diferencia = Math.round((totalDocumento - totalCobrado) * 100) / 100;
  const saldoPendiente = Math.max(0, diferencia);
  const creditoAFavor = Math.max(0, -diferencia);

  return {
    totalDocumento,
    totalCobrado,
    saldoPendiente,
    creditoAFavor,
    estado: creditoAFavor > 0 ? "a_favor" : saldoPendiente === 0 ? "pagado" : totalCobrado > 0 ? "parcial" : "pendiente",
  };
}
