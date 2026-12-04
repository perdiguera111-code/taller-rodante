import { describe, expect, it } from "vitest";
import { calcularEstadoCuenta, type PagoRegistrado } from "../lib/pagos";

const pagos: PagoRegistrado[] = [
  { id: "p1", monto: 30_000, medio: "efectivo", fecha: "2026-12-04T10:00:00.000Z" },
  { id: "p2", monto: 20_000, medio: "transferencia", fecha: "2026-12-04T11:00:00.000Z" },
];

describe("cuenta corriente y pagos parciales", () => {
  it("calcula el saldo pendiente con pagos parciales", () => {
    expect(calcularEstadoCuenta(100_000, pagos)).toEqual({
      totalDocumento: 100_000,
      totalCobrado: 50_000,
      saldoPendiente: 50_000,
      creditoAFavor: 0,
      estado: "parcial",
    });
  });

  it("marca como pagado cuando se cancela el total", () => {
    expect(calcularEstadoCuenta(50_000, pagos).estado).toBe("pagado");
  });

  it("separa un crédito a favor cuando hay sobrepago", () => {
    const resultado = calcularEstadoCuenta(40_000, pagos);
    expect(resultado.saldoPendiente).toBe(0);
    expect(resultado.creditoAFavor).toBe(10_000);
    expect(resultado.estado).toBe("a_favor");
  });

  it("ignora pagos anulados en el total cobrado", () => {
    const resultado = calcularEstadoCuenta(100_000, [
      ...pagos,
      { id: "p3", monto: 50_000, medio: "tarjeta", fecha: "2026-12-04", anulado: true },
    ]);
    expect(resultado.totalCobrado).toBe(50_000);
  });

  it("rechaza importes negativos e identificadores duplicados", () => {
    expect(() => calcularEstadoCuenta(10_000, [{ ...pagos[0], monto: -1 }])).toThrow(RangeError);
    expect(() => calcularEstadoCuenta(10_000, [pagos[0], pagos[0]])).toThrow(/repetirse/);
  });
});
