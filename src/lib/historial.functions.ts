import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export type HistorialPublico = {
  taller: { nombre: string; telefono: string | null; direccion: string | null; logoUrl: string | null };
  vehiculo: { patente: string; marca: string | null; modelo: string | null; anio: number | null; km: number | null };
  trabajos: { numero: number; fecha: string; fecha_entrega: string | null; estado: string; descripcion: string | null; km: number | null; items: string[] }[];
};

// Public: anyone with the QR token. Returns only non-sensitive fields (no prices, notes or client data).
export const getHistorialPublico = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ token: z.string().min(16).max(64) }).parse(d))
  .handler(async ({ data }): Promise<HistorialPublico | null> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: res, error } = await supabaseAdmin.rpc("historial_publico", { _token: data.token });
    if (error) {
      console.error(error);
      throw new Error("No se pudo cargar el historial");
    }
    if (!res) return null;
    const r = res as unknown as {
      taller: { nombre: string; telefono: string | null; direccion: string | null; logo_path: string | null };
      vehiculo: HistorialPublico["vehiculo"];
      trabajos: HistorialPublico["trabajos"];
    };
    let logoUrl: string | null = null;
    if (r.taller.logo_path) {
      const { data: s } = await supabaseAdmin.storage.from("logos").createSignedUrl(r.taller.logo_path, 60 * 60);
      logoUrl = s?.signedUrl ?? null;
    }
    return {
      taller: { nombre: r.taller.nombre, telefono: r.taller.telefono, direccion: r.taller.direccion, logoUrl },
      vehiculo: r.vehiculo,
      trabajos: r.trabajos,
    };
  });
