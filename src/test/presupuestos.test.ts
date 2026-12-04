import { describe, expect, it } from "vitest";
import {
  calcularPresupuesto,
  CONFIGURACION_FISCAL_PREDETERMINADA,
  type ItemPresupuesto,
} from "../lib/presupuestos";

const cuatroReparaciones = (completadas: number): ItemPresupuesto[] =>
  Array.from({ length: 4 }, (_, i) => ({
    id: String(i + 1),
    descripcion: `Reparación ${i + 1}`,
    tipo: "reparacion" as const,
    cantidad: 1,
    precioUnitario: 80_000,
    completado: i < completadas,
  }));

describe("calcularPresupuesto", () => {
  it("calcula subtotales de mano de obra, repuestos y materiales", () => {
    const result = calcularPresupuesto([
      { id: "1", descripcion: "Mano de obra", tipo: "reparacion", cantidad: 2, precioUnitario: 50_000 },
      { id: "2", descripcion: "Filtro", tipo: "repuesto", cantidad: 1, precioUnitario: 12_000 },
      { id: "3", descripcion: "Limpiador", tipo: "material", cantidad: 3, precioUnitario: 1_000 },
    ]);
    expect(result.subtotalReparaciones).toBe(100_000);
    expect(result.subtotalRepuestos).toBe(12_000);
    expect(result.subtotalMateriales).toBe(3_000);
    expect(result.total).toBe(115_000);
  });

  it("no aplica bonificación si todavía no hay trabajos completados", () => {
    const result = calcularPresupuesto(cuatroReparaciones(0));
    expect(result.bonificacionAplicada).toBe(false);
    expect(result.bonificacionAutomatica).toBe(0);
  });

  it("aplica 10% sólo sobre la mano de obra realmente completada", () => {
    const result = calcularPresupuesto(cuatroReparaciones(3));
    expect(result.bonificacionAplicada).toBe(true);
    expect(result.bonificacionAutomatica).toBe(24_000);
    expect(result.reparacionesPendientes).toBe(1);
  });

  it("no aplica bonificación con dos o más reparaciones pendientes", () => {
    const result = calcularPresupuesto(cuatroReparaciones(2));
    expect(result.bonificacionAutomatica).toBe(0);
  });

  it("no aplica bonificación con menos de cuatro reparaciones o mano de obra menor al mínimo", () => {
    const tres = calcularPresupuesto(cuatroReparaciones(3).slice(0, 3));
    const bajoMinimo = calcularPresupuesto(
      cuatroReparaciones(4).map((item) => ({ ...item, precioUnitario: 70_000 })),
    );
    expect(tres.bonificacionAutomatica).toBe(0);
    expect(bajoMinimo.bonificacionAutomatica).toBe(0);
  });

  it("IVA y descuento manual se activan de forma independiente", () => {
    const items = [{ id: "1", descripcion: "Trabajo", tipo: "reparacion" as const, cantidad: 1, precioUnitario: 100_000 }];
    const ivaSolo = calcularPresupuesto(items, { ...CONFIGURACION_FISCAL_PREDETERMINADA, ivaActivo: true });
    const descuentoSolo = calcularPresupuesto(items, { ...CONFIGURACION_FISCAL_PREDETERMINADA, descuentoManualActivo: true, descuentoManualPorcentaje: 10 });
    expect(ivaSolo.total).toBe(121_000);
    expect(descuentoSolo.total).toBe(90_000);
  });

  it("calcula IVA sobre el neto descontado por defecto", () => {
    const result = calcularPresupuesto(
      [{ id: "1", descripcion: "Trabajo", tipo: "reparacion", cantidad: 1, precioUnitario: 100_000 }],
      { ivaActivo: true, ivaPorcentaje: 21, descuentoManualActivo: true, descuentoManualPorcentaje: 10, ivaSobre: "neto_con_descuentos" },
    );
    expect(result.baseIva).toBe(90_000);
    expect(result.iva).toBe(18_900);
    expect(result.total).toBe(108_900);
  });

  it("permite configurar la base del IVA sin ocultar el criterio", () => {
    const result = calcularPresupuesto(
      [{ id: "1", descripcion: "Trabajo", tipo: "reparacion", cantidad: 1, precioUnitario: 100_000 }],
      { ivaActivo: true, ivaPorcentaje: 21, descuentoManualActivo: true, descuentoManualPorcentaje: 10, ivaSobre: "subtotal_sin_descuentos" },
    );
    expect(result.baseIva).toBe(100_000);
    expect(result.iva).toBe(21_000);
    expect(result.total).toBe(111_000);
  });

  it("rechaza porcentajes fuera de rango y cantidades negativas", () => {
    expect(() => calcularPresupuesto([], { ...CONFIGURACION_FISCAL_PREDETERMINADA, ivaPorcentaje: 150 })).toThrow(RangeError);
    expect(() => calcularPresupuesto([{ id: "1", descripcion: "x", tipo: "reparacion", cantidad: -1, precioUnitario: 10 }])).toThrow(RangeError);
  });
});
