import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Car, MessageCircle, Plus, Search, Trash2, User, Download } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { clientesSinAutoQuery, vehiculosQuery } from "@/lib/clientes";
import { linkWhatsApp, normalizarPatente } from "@/lib/whatsapp";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/panel/clientes")({
  head: () => ({ meta: [{ title: "Clientes y Autos · R&M Motors" }] }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(vehiculosQuery),
      context.queryClient.ensureQueryData(clientesSinAutoQuery),
    ]),
  component: ClientesPage,
  errorComponent: ({ error }) => <p className="text-destructive">{error instanceof Error ? error.message : "Error al cargar"}</p>,
  notFoundComponent: () => <p>No encontrado</p>,
});

function ClientesPage() {
  const { data: vehiculos } = useSuspenseQuery(vehiculosQuery);
  const { data: sinAuto } = useSuspenseQuery(clientesSinAutoQuery);
  const [q, setQ] = useState("");
  const [abierto, setAbierto] = useState(false);

  const filtro = q.trim().toLowerCase();
  const filtroDig = filtro.replace(/\D/g, "");
  const filtroPat = normalizarPatente(q);
  const lista = useMemo(
    () =>
      vehiculos.filter((v) => {
        if (!filtro) return true;
        return (
          (filtroPat && v.patente.includes(filtroPat)) ||
          (v.cliente?.nombre ?? "").toLowerCase().includes(filtro) ||
          (filtroDig.length >= 3 && (v.cliente?.telefono ?? "").replace(/\D/g, "").includes(filtroDig))
        );
      }),
    [vehiculos, filtro, filtroDig, filtroPat],
  );
  const clientesFiltrados = sinAuto.filter(
    (c) => !filtro || c.nombre.toLowerCase().includes(filtro) || (filtroDig.length >= 3 && (c.telefono ?? "").replace(/\D/g, "").includes(filtroDig)),
  );
  const exportarClientes = () => {
    const escapar = (valor: string | number | null | undefined) => `"${String(valor ?? "").replace(/"/g, '""')}"`;
    const filas = [
      ["Cliente", "Teléfono", "Patente", "Marca", "Modelo", "Año", "Kilometraje", "DNI/CUIT"],
      ...vehiculos.map((v) => [v.cliente?.nombre ?? "", v.cliente?.telefono ?? "", v.patente, v.marca ?? "", v.modelo ?? "", v.anio ?? "", v.km ?? "", v.cliente?.dni_cuit ?? ""]),
      ...sinAuto.map((cliente) => [cliente.nombre, cliente.telefono ?? "", "", "", "", "", "", cliente.dni_cuit ?? ""]),
    ];
    const csv = "\\uFEFF" + filas.map((fila) => fila.map(escapar).join(";")).join("\\r\\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = `clientes-taller-${new Date().toLocaleDateString("en-CA")}.csv`;
    enlace.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h1 className="truncate font-display text-2xl font-bold">Clientes y Autos</h1>
        <Button size="lg" onClick={() => setAbierto(true)} className="h-12 px-4 text-base">
          <Plus className="size-5" /> <span className="hidden sm:inline">Nuevo Ingreso / Cliente</span><span className="sm:hidden">Nuevo</span>
        </Button>
      </div>
      <div className="relative">
        <Search className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar por patente, nombre o teléfono…"
          aria-label="Buscar"
          className="h-14 rounded-xl pl-12 text-base shadow-sm"
        />
      </div>
      <div className="flex justify-end"><Button type="button" variant="outline" onClick={exportarClientes} disabled={!vehiculos.length && !sinAuto.length}><Download className="size-4"/> Exportar clientes</Button></div>

      {lista.length === 0 && clientesFiltrados.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">
          {vehiculos.length === 0 && sinAuto.length === 0 ? "Todavía no cargaste clientes. Tocá “Nuevo” para empezar." : "No hay resultados para tu búsqueda."}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {lista.map((v) => {
            const wa = linkWhatsApp(v.cliente?.telefono, `Hola ${v.cliente?.nombre ?? ""}, te escribimos del taller por tu ${v.marca ?? "auto"} ${v.patente}.`);
            return (
              <div key={v.id} className="relative rounded-xl border bg-card p-4 shadow-xs transition-shadow hover:shadow-md">
                <Link to="/panel/vehiculos/$id" params={{ id: v.id }} className="absolute inset-0 rounded-xl" aria-label={`Ver ficha de ${v.patente}`} />
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <div className="min-w-0">
                    <span className="inline-block rounded-md border-2 border-foreground bg-background px-2 py-0.5 font-mono text-lg font-bold tracking-widest">{v.patente}</span>
                    <p className="mt-2 truncate font-medium">{[v.marca, v.modelo, v.anio].filter(Boolean).join(" ") || "Sin datos del modelo"}</p>
                    <p className="flex items-center gap-1 truncate text-sm text-muted-foreground"><User className="size-3.5 shrink-0" />{v.cliente?.nombre ?? "Sin dueño"}</p>
                  </div>
                  {wa && (
                    <a href={wa} target="_blank" rel="noreferrer" className="relative z-10 grid size-11 shrink-0 place-items-center rounded-full bg-[#25D366] text-white" aria-label={`WhatsApp a ${v.cliente?.nombre}`}>
                      <MessageCircle className="size-5" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
          {clientesFiltrados.map((c) => {
            const wa = linkWhatsApp(c.telefono);
            return (
              <div key={c.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-dashed bg-card p-4">
                <div className="min-w-0">
                  <p className="truncate font-medium">{c.nombre}</p>
                  <p className="text-sm text-muted-foreground">Cliente sin vehículo</p>
                </div>
                {wa && <a href={wa} target="_blank" rel="noreferrer" className="grid size-11 shrink-0 place-items-center rounded-full bg-[#25D366] text-white" aria-label={`WhatsApp a ${c.nombre}`}><MessageCircle className="size-5" /></a>}
              </div>
            );
          })}
        </div>
      )}
      <NuevoIngreso abierto={abierto} onClose={() => setAbierto(false)} />
    </div>
  );
}

type AutoForm = { patente: string; marca: string; modelo: string; anio: string; km: string; vin: string };
const autoVacio = (): AutoForm => ({ patente: "", marca: "", modelo: "", anio: "", km: "", vin: "" });

function NuevoIngreso({ abierto, onClose }: { abierto: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const [cli, setCli] = useState({ nombre: "", telefono: "", dni_cuit: "", notas: "" });
  const [autos, setAutos] = useState<AutoForm[]>([autoVacio()]);

  const guardar = useMutation({
    mutationFn: async () => {
      const { data: c, error } = await supabase
        .from("clientes")
        .insert({ nombre: cli.nombre.trim(), telefono: cli.telefono.trim() || null, dni_cuit: cli.dni_cuit.trim() || null, notas: cli.notas.trim() || null })
        .select("id")
        .single();
      if (error) throw error;
      const filas = autos
        .filter((a) => normalizarPatente(a.patente))
        .map((a) => ({
          cliente_id: c.id,
          patente: normalizarPatente(a.patente),
          marca: a.marca.trim() || null,
          modelo: a.modelo.trim() || null,
          anio: a.anio ? Number(a.anio) : null,
          km: a.km ? Number(a.km) : null,
          vin: a.vin.trim().toUpperCase() || null,
        }));
      if (filas.length) {
        const { error: e2 } = await supabase.from("vehiculos").insert(filas);
        if (e2) {
          const { error: rollbackError } = await supabase.from("clientes").delete().eq("id", c.id);
          if (rollbackError) {
            throw new Error(`No se pudieron guardar los vehículos (${e2.message}) y tampoco se pudo revertir el cliente. El cliente quedó guardado sin vehículos; revisalo antes de volver a cargarlo.`);
          }
          throw new Error(e2.code === "23505" ? "La patente ya existe. Se canceló el alta completa para evitar un cliente duplicado." : `No se pudieron guardar los vehículos. Se canceló el alta del cliente: ${e2.message}`);
        }
      }
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["vehiculos"] });
      qc.invalidateQueries({ queryKey: ["clientes-sin-auto"] });
    },
    onSuccess: () => {
      toast.success("Cliente guardado");
      setCli({ nombre: "", telefono: "", dni_cuit: "", notas: "" });
      setAutos([autoVacio()]);
      onClose();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "No se pudo guardar"),
  });

  const setAuto = (i: number, k: keyof AutoForm, v: string) => setAutos((as) => as.map((a, j) => (j === i ? { ...a, [k]: v } : a)));
  const waOk = !cli.telefono || linkWhatsApp(cli.telefono);

  return (
    <Dialog open={abierto} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader><DialogTitle>Nuevo ingreso / cliente</DialogTitle></DialogHeader>
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            guardar.mutate();
          }}
        >
          <fieldset className="grid gap-3 sm:grid-cols-2">
            <legend className="mb-2 flex items-center gap-2 font-semibold"><User className="size-4" /> Cliente</legend>
            <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="c-nombre">Nombre *</Label><Input id="c-nombre" required value={cli.nombre} onChange={(e) => setCli({ ...cli, nombre: e.target.value })} /></div>
            <div className="space-y-1.5">
              <Label htmlFor="c-tel">Teléfono (WhatsApp)</Label>
              <Input id="c-tel" type="tel" inputMode="tel" placeholder="11 2345-6789" value={cli.telefono} onChange={(e) => setCli({ ...cli, telefono: e.target.value })} />
              {!waOk && <p className="text-xs text-destructive">Poné código de área + número, sin 0 ni 15 (ej: 11 2345-6789).</p>}
            </div>
            <div className="space-y-1.5"><Label htmlFor="c-dni">DNI / CUIT</Label><Input id="c-dni" value={cli.dni_cuit} onChange={(e) => setCli({ ...cli, dni_cuit: e.target.value })} /></div>
            <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="c-notas">Notas</Label><Textarea id="c-notas" rows={2} value={cli.notas} onChange={(e) => setCli({ ...cli, notas: e.target.value })} /></div>
          </fieldset>

          {autos.map((a, i) => (
            <fieldset key={i} className="grid gap-3 rounded-xl border p-4 sm:grid-cols-3">
              <legend className="flex items-center gap-2 px-1 font-semibold"><Car className="size-4" /> Vehículo {autos.length > 1 ? i + 1 : ""}</legend>
              <div className="space-y-1.5"><Label htmlFor={`patente-${i}`}>Patente</Label><Input id={`patente-${i}`} className="font-mono uppercase tracking-widest" placeholder="AB123CD" value={a.patente} onChange={(e) => setAuto(i, "patente", normalizarPatente(e.target.value))} /></div>
              <div className="space-y-1.5"><Label htmlFor={`marca-${i}`}>Marca</Label><Input id={`marca-${i}`} value={a.marca} onChange={(e) => setAuto(i, "marca", e.target.value)} /></div>
              <div className="space-y-1.5"><Label htmlFor={`modelo-${i}`}>Modelo</Label><Input id={`modelo-${i}`} value={a.modelo} onChange={(e) => setAuto(i, "modelo", e.target.value)} /></div>
              <div className="space-y-1.5"><Label htmlFor={`anio-${i}`}>Año</Label><Input id={`anio-${i}`} type="number" inputMode="numeric" min={1900} max={2100} value={a.anio} onChange={(e) => setAuto(i, "anio", e.target.value)} /></div>
              <div className="space-y-1.5"><Label htmlFor={`km-${i}`}>Kilometraje actual</Label><Input id={`km-${i}`} type="number" inputMode="numeric" min={0} value={a.km} onChange={(e) => setAuto(i, "km", e.target.value)} /></div>
              <div className="space-y-1.5"><Label htmlFor={`vin-${i}`}>N° Chasis / VIN</Label><Input id={`vin-${i}`} placeholder="Opcional" value={a.vin} onChange={(e) => setAuto(i, "vin", e.target.value)} /></div>
              {autos.length > 1 && (
                <Button type="button" variant="ghost" size="sm" className="justify-self-start text-destructive sm:col-span-3" onClick={() => setAutos((as) => as.filter((_, j) => j !== i))}>
                  <Trash2 className="size-4" /> Quitar vehículo
                </Button>
              )}
            </fieldset>
          ))}
          <Button type="button" variant="outline" className="w-full" onClick={() => setAutos((as) => [...as, autoVacio()])}><Plus className="size-4" /> Agregar otro vehículo</Button>
          <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={guardar.isPending || !cli.nombre.trim()}>
            {guardar.isPending ? "Guardando…" : "Guardar"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
