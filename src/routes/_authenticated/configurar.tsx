import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Wrench, ImagePlus, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { miTallerQuery } from "@/lib/taller";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/configurar")({
  head: () => ({ meta: [{ title: "Configurá tu taller · R&M Motors" }] }),
  beforeLoad: async ({ context }) => {
    const taller = await context.queryClient.ensureQueryData(miTallerQuery);
    if (taller) throw redirect({ to: "/panel" });
  },
  component: Configurar,
});

function Configurar() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [direccion, setDireccion] = useState("");
  const [logo, setLogo] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setGuardando(true);
    try {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Sesión vencida");
      let logoPath = "";
      if (logo) {
        const ext = logo.name.split(".").pop() ?? "png";
        logoPath = `${auth.user.id}/logo-${Date.now()}.${ext}`;
        const { error } = await supabase.storage.from("logos").upload(logoPath, logo, { upsert: true });
        if (error) throw new Error("No se pudo subir el logo");
      }
      const { error } = await supabase.rpc("crear_taller", {
        _nombre: nombre,
        _telefono: telefono,
        _direccion: direccion,
        _logo_url: logoPath,
      });
      if (error) throw new Error(error.message);
      await qc.invalidateQueries({ queryKey: miTallerQuery.queryKey });
      toast.success("¡Taller creado!");
      navigate({ to: "/panel" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Algo salió mal");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="min-h-screen bg-background px-4 py-10">
      <div className="mx-auto max-w-lg">
        <div className="mb-8 flex items-center gap-3">
          <div className="grid size-11 place-items-center rounded-xl bg-primary text-primary-foreground">
            <Wrench className="size-5" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Paso final</p>
            <h1 className="font-display text-2xl font-bold">Configurá tu taller</h1>
          </div>
        </div>
        <form onSubmit={onSubmit} className="space-y-5 rounded-2xl border bg-card p-6 shadow-sm">
          <div className="flex items-center gap-4">
            <label className="grid size-20 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-xl border-2 border-dashed bg-muted text-muted-foreground hover:border-primary">
              {preview ? <img src={preview} alt="Logo" className="size-full object-cover" /> : <ImagePlus className="size-6" />}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                aria-label="Logo del taller"
                onChange={(e) => {
                  const f = e.target.files?.[0] ?? null;
                  if (f && f.size > 5 * 1024 * 1024) {
                    toast.error("El logo debe pesar menos de 5 MB");
                    return;
                  }
                  setLogo(f);
                  setPreview(f ? URL.createObjectURL(f) : null);
                }}
              />
            </label>
            <div className="text-sm">
              <p className="font-medium">Logo del taller</p>
              <p className="text-muted-foreground">Opcional. PNG o JPG, hasta 5 MB.</p>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="nombre">Nombre del taller</Label>
            <Input id="nombre" required value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Taller Los Hermanos" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="telefono">Teléfono</Label>
            <Input id="telefono" type="tel" value={telefono} onChange={(e) => setTelefono(e.target.value)} placeholder="11 5555-1234" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="direccion">Dirección</Label>
            <Input id="direccion" value={direccion} onChange={(e) => setDireccion(e.target.value)} placeholder="Av. Rivadavia 1234, CABA" />
          </div>
          <Button type="submit" className="w-full" size="lg" disabled={guardando}>
            {guardando && <Loader2 className="animate-spin" />} Crear taller
          </Button>
        </form>
      </div>
    </div>
  );
}
