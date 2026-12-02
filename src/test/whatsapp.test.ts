import { describe, expect, it } from "vitest";
import { normalizarPatente, telefonoWhatsApp } from "@/lib/whatsapp";

describe("telefonoWhatsApp", () => {
  it("convierte un celular de CABA con 15", () => expect(telefonoWhatsApp("011 15 5555-1234")).toBe("5491155551234"));
  it("acepta 10 dígitos", () => expect(telefonoWhatsApp("11 5555 1234")).toBe("5491155551234"));
  it("acepta formato internacional", () => expect(telefonoWhatsApp("+54 9 351 555 1234")).toBe("5493515551234"));
  it("rechaza números incompletos", () => expect(telefonoWhatsApp("1234")).toBeNull());
});
describe("normalizarPatente", () => {
  it("mayúsculas sin espacios", () => expect(normalizarPatente("ab 123 cd")).toBe("AB123CD"));
});
