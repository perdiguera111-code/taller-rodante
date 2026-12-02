import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type MiTaller = {
  id: string;
  nombre: string;
  telefono: string | null;
  direccion: string | null;
  logoUrl: string | null;
  rol: "dueno" | "mecanico" | null;
  email: string | null;
};

// Returns null when the signed-in user has not created a workshop yet.
export const miTallerQuery = queryOptions({
  queryKey: ["mi-taller"],
  queryFn: async (): Promise<MiTaller | null> => {
    const { data: auth } = await supabase.auth.getUser();
    const user = auth.user;
    if (!user) return null;
    const { data: perfil, error } = await supabase
      .from("perfiles_usuarios")
      .select("taller_id")
      .eq("user_id", user.id)
      .maybeSingle();
    if (error) throw error;
    if (!perfil) return null;
    const [{ data: taller, error: e2 }, { data: roles }] = await Promise.all([
      supabase.from("talleres").select("*").eq("id", perfil.taller_id).single(),
      supabase.from("user_roles").select("role").eq("user_id", user.id),
    ]);
    if (e2) throw e2;
    let logoUrl: string | null = null;
    if (taller.logo_url) {
      const { data: signed } = await supabase.storage
        .from("logos")
        .createSignedUrl(taller.logo_url, 60 * 60 * 24);
      logoUrl = signed?.signedUrl ?? null;
    }
    const rol = roles?.some((r) => r.role === "dueno")
      ? "dueno"
      : roles?.[0]?.role ?? null;
    return {
      id: taller.id,
      nombre: taller.nombre,
      telefono: taller.telefono,
      direccion: taller.direccion,
      logoUrl,
      rol,
      email: user.email ?? null,
    };
  },
});
