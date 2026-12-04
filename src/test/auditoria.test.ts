import { describe, expect, it } from "vitest";
import { crearEventoAuditoria } from "../lib/auditoria";

const eventoBase = {
  id: "evt-1",
  tallerId: "taller-1",
  actorId: "usuario-1",
  entidad: "orden_trabajo" as const,
  entidadId: "orden-10",
  accion: "cambiar_estado" as const,
  ocurridoEn: "2026-12-04T12:00:00.000Z",
  cambios: [{ campo: "estado" }],
};

describe("contrato de auditoría", () => {
  it("normaliza y conserva quién hizo qué, dónde y cuándo", () => {
    expect(crearEventoAuditoria(eventoBase)).toEqual({
      ...eventoBase,
      ocurridoEn: "2026-12-04T12:00:00.000Z",
    });
  });

  it("rechaza eventos sin taller, actor o registro", () => {
    expect(() => crearEventoAuditoria({ ...eventoBase, tallerId: " " })).toThrow(/taller/);
    expect(() => crearEventoAuditoria({ ...eventoBase, actorId: "" })).toThrow(/usuario responsable/);
    expect(() => crearEventoAuditoria({ ...eventoBase, entidadId: " " })).toThrow(/identificador del registro/);
  });

  it("rechaza fechas y acciones inválidas", () => {
    expect(() => crearEventoAuditoria({ ...eventoBase, ocurridoEn: "ayer" })).toThrow(/fecha/);
    expect(() => crearEventoAuditoria({ ...eventoBase, accion: "hack" as never })).toThrow(/Acción/);
  });

  it("registra nombres de campos sin duplicar datos privados", () => {
    const result = crearEventoAuditoria({
      ...eventoBase,
      cambios: [{ campo: "estado" }, { campo: "fecha_entrega" }],
      referencia: " OT-010 ",
    });
    expect(result.cambios).toEqual([{ campo: "estado" }, { campo: "fecha_entrega" }]);
    expect(result.referencia).toBe("OT-010");
    expect(result).not.toHaveProperty("valoresAnteriores");
    expect(result).not.toHaveProperty("valoresNuevos");
  });
});
