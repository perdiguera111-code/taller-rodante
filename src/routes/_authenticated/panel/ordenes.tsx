import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { ClipboardList, Plus, Car, CalendarDays, Gauge, ArrowRight, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { miTallerQuery } from "@/lib/taller";
import { puedeCambiarEstadoOrden, type EstadoOrden } from "@/lib/ordenes-trabajo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/panel/ordenes")({
  head: () => ({ meta: [{ title: "Órdenes de Trabajo · R&M Motors" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(miTallerQuery),
  component: OrdenesPage,
});

type Vehiculo = { id: string; patente: string; marca: string | null; modelo: string | null; km: number | null; cliente_id: string | null };
type Orden = { id: string; numero: number; estado: string; descripcion: string | null; fecha_ingreso: string; fecha_entrega: string | null; km_ingreso: number | null; total: number; vehiculo_id: string | null; cliente_id: string | null };
const LABEL: Record<string, string> = { recibido:"Recibido", diagnostico:"Diagnóstico", reparacion:"En reparación", esperando_repuestos:"Esperando repuestos", completado:"Completado", entregado:"Entregado", cancelado:"Cancelado", pendiente:"Pendiente" };
const ESTADOS: EstadoOrden[] = ["recibido","diagnostico","reparacion","esperando_repuestos","completado","entregado","cancelado"];\n// La transición a entregado queda oculta hasta que cada trabajo tenga estado persistido.

function OrdenesPage() {
  const { data: taller } = useSuspenseQuery(miTallerQuery);
  const qc = useQueryClient();
  const [crearAbierto, setCrearAbierto] = useState(false);
  const [vehiculoId, setVehiculoId] = useState("");
  const [km, setKm] = useState("");
  const [descripcion, setDescripcion] = useState("");

  const ordenesQuery = useQuery({
    queryKey: ["ordenes-trabajo", taller?.id],
    enabled: Boolean(taller?.id),
    queryFn: async (): Promise<Orden[]> => {
      const { data, error } = await supabase.from("ordenes_trabajo").select("*").eq("taller_id", taller!.id).order("fecha_ingreso", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Orden[];
    },
  });
  const vehiculosQuery = useQuery({
    queryKey: ["vehiculos-ordenes", taller?.id],
    enabled: Boolean(taller?.id),
    queryFn: async (): Promise<Vehiculo[]> => {
      const { data, error } = await supabase.from("vehiculos").select("id,patente,marca,modelo,km,cliente_id").eq("taller_id", taller!.id).order("patente");
      if (error) throw error;
      return (data ?? []) as Vehiculo[];
    },
  });
  const vehiculos = useMemo(() => new Map((vehiculosQuery.data ?? []).map((v) => [v.id, v])), [vehiculosQuery.data]);

  const crear = useMutation({
    mutationFn: async () => {
      const v = vehiculos.get(vehiculoId);
      if (!v) throw new Error("Elegí un vehículo válido");
      const kilometraje = km.trim() ? Number(km) : v.km;
      if (kilometraje !== null && (!Number.isFinite(kilometraje) || kilometraje < 0)) throw new Error("Kilometraje inválido");
      const { error } = await supabase.from("ordenes_trabajo").insert({
        taller_id: taller!.id, cliente_id: v.cliente_id, vehiculo_id: v.id,
        km_ingreso: kilometraje, descripcion: descripcion.trim() || null, estado: "recibido",
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["ordenes-trabajo", taller?.id] });
      toast.success("Orden de trabajo creada");
      setCrearAbierto(false); setVehiculoId(""); setKm(""); setDescripcion("");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "No se pudo crear la orden"),
  });
  const cambiarEstado = useMutation({
    mutationFn: async ({ orden, estado }: { orden: Orden; estado: EstadoOrden }) => {
      const actual = ESTADOS.includes(orden.estado as EstadoOrden) ? orden.estado as EstadoOrden : orden.estado === "pendiente" ? "recibido" : null;
      if (!actual || !puedeCambiarEstadoOrden(actual, estado)) throw new Error("Cambio de estado no permitido");
      const { error } = await supabase.from("ordenes_trabajo").update({
        estado, ...(estado === "entregado" ? { fecha_entrega: new Date().toISOString() } : {}),
      }).eq("id", orden.id).eq("taller_id", taller!.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ordenes-trabajo", taller?.id] }),
    onError: (e) => toast.error(e instanceof Error ? e.message : "No se pudo cambiar el estado"),
  });

  const ordenes = ordenesQuery.data ?? [];
  const cargando = ordenesQuery.isLoading || vehiculosQuery.isLoading;
  const error = ordenesQuery.error ?? vehiculosQuery.error;
  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="font-display text-2xl font-bold">Órdenes de trabajo</h1><p className="text-sm text-muted-foreground">Ingresos, seguimiento y entrega de vehículos.</p></div>
      <Button size="lg" className="h-11" onClick={() => setCrearAbierto(true)}><Plus className="size-4" /> Nueva orden</Button>
    </div>
    {cargando ? <div className="flex items-center justify-center gap-2 rounded-xl border p-10 text-muted-foreground"><LoaderCircle className="size-5 animate-spin" /> Cargando órdenes…</div>
    : error ? <p className="rounded-xl border border-destructive/40 p-5 text-sm text-destructive">{error instanceof Error ? error.message : "No se pudieron cargar las órdenes."}</p>
    : ordenes.length === 0 ? <div className="rounded-xl border border-dashed p-10 text-center"><ClipboardList className="mx-auto mb-3 size-9 text-muted-foreground" /><p className="font-semibold">Todavía no hay órdenes de trabajo</p><p className="mt-1 text-sm text-muted-foreground">Creá una orden para registrar el ingreso de un vehículo.</p><Button className="mt-4" onClick={() => setCrearAbierto(true)}><Plus className="size-4" /> Crear primera orden</Button></div>
    : <div className="grid gap-3 lg:grid-cols-2">{ordenes.map((o) => {
      const v = o.vehiculo_id ? vehiculos.get(o.vehiculo_id) : undefined;
      const actual = ESTADOS.includes(o.estado as EstadoOrden) ? o.estado as EstadoOrden : o.estado === "pendiente" ? "recibido" : null;
      const siguientes = actual ? ESTADOS.filter((s) => s !== "entregado" && puedeCambiarEstadoOrden(actual, s)) : [];
      return <article key={o.id} className="space-y-3 rounded-xl border bg-card p-4 shadow-xs">
        <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Orden #{o.numero}</p><p className="mt-1 flex items-center gap-2 font-mono text-lg font-bold tracking-wider"><Car className="size-4 text-primary" />{v?.patente ?? "Vehículo sin asignar"}</p><p className="text-sm text-muted-foreground">{[v?.marca,v?.modelo].filter(Boolean).join(" ") || "Sin datos del vehículo"}</p></div><span className="shrink-0 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">{LABEL[o.estado] ?? o.estado}</span></div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground"><span className="flex items-center gap-1"><CalendarDays className="size-3.5" />Ingreso: {new Date(o.fecha_ingreso).toLocaleDateString("es-AR")}</span>{o.km_ingreso != null && <span className="flex items-center gap-1"><Gauge className="size-3.5" />{o.km_ingreso.toLocaleString("es-AR")} km</span>}</div>
        {o.descripcion && <p className="whitespace-pre-wrap text-sm">{o.descripcion}</p>}
        {siguientes.length > 0 && <div className="flex flex-wrap gap-2 border-t pt-3">{siguientes.map((s) => <Button key={s} size="sm" variant={s === "cancelado" ? "destructive" : "outline"} disabled={cambiarEstado.isPending} onClick={() => cambiarEstado.mutate({ orden: o, estado: s })}><ArrowRight className="size-3.5" />{LABEL[s]}</Button>)}</div>}\n        {o.estado === "completado" && <p className="text-xs text-muted-foreground">La entrega se habilitará cuando cada reparación tenga su estado individual registrado.</p>}
      </article>;
    })}</div>}
    <Dialog open={crearAbierto} onOpenChange={setCrearAbierto}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg"><DialogHeader><DialogTitle>Nueva orden de trabajo</DialogTitle></DialogHeader>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); crear.mutate(); }}>
          <div className="space-y-1.5"><Label htmlFor="orden-vehiculo">Vehículo *</Label><select id="orden-vehiculo" required value={vehiculoId} onChange={(e) => { const id=e.target.value; setVehiculoId(id); const v=vehiculos.get(id); setKm(v?.km == null ? "" : String(v.km)); }} className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="">Seleccionar vehículo…</option>{(vehiculosQuery.data ?? []).map((v) => <option key={v.id} value={v.id}>{v.patente} · {[v.marca,v.modelo].filter(Boolean).join(" ")}</option>)}</select>{(vehiculosQuery.data ?? []).length === 0 && <p className="text-xs text-muted-foreground">Primero registrá un cliente y su vehículo.</p>}</div>
          <div className="space-y-1.5"><Label htmlFor="orden-km">Kilometraje de ingreso</Label><Input id="orden-km" type="number" min={0} inputMode="numeric" value={km} onChange={(e) => setKm(e.target.value)} /></div>
          <div className="space-y-1.5"><Label htmlFor="orden-descripcion">Motivo de ingreso / trabajo solicitado</Label><Textarea id="orden-descripcion" rows={4} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} placeholder="Describí el problema o los trabajos solicitados…" /></div>
          <Button type="submit" className="h-11 w-full" disabled={crear.isPending || !vehiculoId}>{crear.isPending ? "Guardando…" : "Crear orden de trabajo"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  </div>;
}
