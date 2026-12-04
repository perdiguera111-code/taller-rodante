import { describe, expect, it } from "vitest";
import {
  calcularFechaVencimientoGarantia,
  obtenerEstadoGarantia,
  type GarantiaReparacion,
} from "../lib/garantias";

const garantia: GarantiaReparacion = {
  reparacionId: "trabajo-1",
  descripcionPublica: "Cambio de bomba de agua",
  fechaInicio: "2026-12-04",
  fechaVencimiento: "2027-01-03",
};

describe("garantías por reparación", () => {
  it("calcula vencimientos sin depender de la zona horaria", () => {
    expect(calcularFechaVencimientoGarantia("2026-12-04", 30)).toBe("2027-01-03");
    expect(calcularFechaVencimientoGarantia("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("considera vigente toda la fecha de vencimiento", () => {
    expect(obtenerEstadoGarantia(garantia, "2027-01-03").estado).toBe("vigente");
  });

  it("marca la garantía vencida al día siguiente", () => {
    expect(obtenerEstadoGarantia(garantia, "2027-01-04")).toMatchObject({
      estado: "vencida",
      mensaje: "Garantía vencida el 2027-01-03.",
    });
  });

  it("permite indicar una reparación sin garantía", () => {
    expect(obtenerEstadoGarantia({ ...garantia, fechaVencimiento: null }, "2026-12-20").estado)
      .toBe("sin_garantia");
  });

  it("rechaza duración, fechas y vencimientos inválidos", () => {
    expect(() => calcularFechaVencimientoGarantia("2026-02-30", 30)).toThrow(/fecha válida/);
    expect(() => calcularFechaVencimientoGarantia("2026-12-04", -1)).toThrow(RangeError);
    expect(() => obtenerEstadoGarantia({ ...garantia, fechaVencimiento: "2026-12-03" }, "2026-12-04"))
      .toThrow(/anterior/);
  });
});
