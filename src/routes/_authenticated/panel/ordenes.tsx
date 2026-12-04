import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { ClipboardList, Plus, Search, Car, User, CalendarDays, Wrench, CircleDollarSign, X, Download } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { vehiculosQuery } from "@/lib/clientes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/panel/ordenes")({
  head: () => ({ meta: [{ title: "Órdenes de Trabajo · R&M Motors" }] }),
  loader: ({ context }) => Promise.all([
    context.queryClient.ensureQueryData(vehiculosQuery),
    context.queryClient.ensureQueryData(ordenesQuery),
  ]),
  component: OrdenesPage,
  errorComponent: ({ error }) => <p className="text-destructive">{error instanceof Error ? error.message : "No se pudieron cargar las órdenes."}</p>,
});

const normalizarEstado = (estado: string) => {
  const equivalencias: Record<string, string> = {
    "en reparación": "en_proceso",
    "en proceso": "en_proceso",
    "esperando repuestos": "esperando_repuestos",
    "listo para retirar": "listo_para_retirar",
    terminado: "listo_para_retirar",
  };
  return equivalencias[estado] ?? estado;
};

const ordenesQuery = {
  queryKey: ["ordenes-trabajo"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("ordenes_trabajo")
      .select("id, numero, estado, descripcion, fecha_ingreso, fecha_entrega, km_ingreso, total, cliente:clientes(id,nombre,telefono), vehiculo:vehiculos(id,patente,marca,modelo)")
      .order("created_at", { ascending: false });
    if (error) throw error;
    const ids = data.map((o) => o.id);
    if (!ids.length) return data.map((o) => ({ ...o, estado: normalizarEstado(o.estado), abonado: 0 }));
    const { data: pagos, error: pagoError } = await supabase
      .from("movimientos_caja")
      .select("orden_id,monto,tipo")
      .in("orden_id", ids)
      .eq("tipo", "ingreso");
    if (pagoError) throw pagoError;
    const abonado = new Map<string, number>();
    for (const p of pagos ?? []) if (p.orden_id) abonado.set(p.orden_id, (abonado.get(p.orden_id) ?? 0) + Number(p.monto));
    return data.map((o) => ({ ...o, estado: normalizarEstado(o.estado), abonado: abonado.get(o.id) ?? 0 }));
  },
};

type ItemForm = { tipo: "trabajo" | "repuesto"; descripcion: string; cantidad: string; precio: string };
const itemNuevo = (tipo: ItemForm["tipo"] = "trabajo"): ItemForm => ({ tipo, descripcion: "", cantidad: "1", precio: "" });
const money = (n: number) => new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 2 }).format(n || 0);
const fechaCorta = (v: string | null) => v ? new Date(v).toLocaleDateString("es-AR") : "Sin fecha";
const exportarOrdenes = (ordenes: Awaited<ReturnType<typeof ordenesQuery.queryFn>>) => {
  const escapar = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const filas = [
    ["Número", "Fecha de ingreso", "Entrega estimada", "Cliente", "Patente", "Vehículo", "Estado", "Total", "Abonado", "Saldo"],
    ...ordenes.map((o) => [o.numero, fechaCorta(o.fecha_ingreso), fechaCorta(o.fecha_entrega), o.cliente?.nombre ?? "", o.vehiculo?.patente ?? "", [o.vehiculo?.marca, o.vehiculo?.modelo].filter(Boolean).join(" "), o.estado, Number(o.total).toFixed(2), Number(o.abonado).toFixed(2), Math.max(0, Number(o.total) - Number(o.abonado)).toFixed(2)]),
  ];
  const csv = "\uFEFF" + filas.map((f) => f.map(escapar).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `ordenes-taller-${new Date().toLocaleDateString("en-CA")}.csv`;
  a.click();
  URL.revokeObjectURL(url);
};
const estados = [
  { value: "pendiente", label: "Pendiente" },
  { value: "en_proceso", label: "En reparación" },
  { value: "esperando_repuestos", label: "Esperando repuestos" },
  { value: "listo_para_retirar", label: "Listo para retirar" },
  { value: "entregado", label: "Entregado" },
];
const etiquetaEstado = (estado: string) => estados.find((e) => e.value === estado)?.label ?? estado;

function OrdenesPage() {
  const { data: ordenes } = useSuspenseQuery(ordenesQuery);
  const { data: vehiculos } = useSuspenseQuery(vehiculosQuery);
  const [busqueda, setBusqueda] = useState("");
  const [abierto, setAbierto] = useState(false);
  const [seleccion, setSeleccion] = useState("todas");
  const filtro = busqueda.trim().toLowerCase();
  const lista = useMemo(() => ordenes.filter((o) => {
    const texto = [String(o.numero), o.vehiculo?.patente, o.vehiculo?.marca, o.vehiculo?.modelo, o.cliente?.nombre, o.estado].join(" ").toLowerCase();
    return (!filtro || texto.includes(filtro)) && (seleccion === "todas" || o.estado === seleccion);
  }), [ordenes, filtro, seleccion]);
  const activas = ordenes.filter((o) => o.estado !== "entregado").length;
  const saldoTotal = ordenes.reduce((s, o) => s + Math.max(0, Number(o.total) - o.abonado), 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-sm text-muted-foreground">Gestión del taller</p><h1 className="font-display text-2xl font-bold sm:text-3xl">Órdenes de trabajo</h1></div>
        <Button size="lg" className="h-12" onClick={() => setAbierto(true)}><Plus className="size-5" /> Nueva orden</Button>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">Órdenes registradas</p><p className="mt-1 text-2xl font-bold tabular-nums">{ordenes.length}</p></div>
        <div className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">En proceso</p><p className="mt-1 text-2xl font-bold tabular-nums">{activas}</p></div>
        <div className="col-span-2 rounded-xl border bg-card p-4 sm:col-span-1"><p className="text-xs text-muted-foreground">Saldo pendiente</p><p className="mt-1 text-xl font-bold tabular-nums">{money(saldoTotal)}</p></div>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative min-w-0 flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar por orden, patente o cliente…" className="h-12 pl-10" /></div>
        <select aria-label="Filtrar por estado" value={seleccion} onChange={(e) => setSeleccion(e.target.value)} className="h-12 rounded-md border bg-background px-3 text-sm"><option value="todas">Todos los estados</option>{estados.map((e) => <option key={e.value} value={e.value}>{e.label}</option>)}</select>
        <Button type="button" variant="outline" className="h-12" onClick={() => exportarOrdenes(lista)} disabled={!lista.length}><Download className="size-4"/> Exportar CSV</Button>
      </div>
      {lista.length === 0 ? <div className="rounded-xl border border-dashed p-10 text-center"><ClipboardList className="mx-auto size-9 text-muted-foreground" /><p className="mt-3 font-medium">{ordenes.length ? "No hay órdenes que coincidan" : "Todavía no hay órdenes de trabajo"}</p><p className="mt-1 text-sm text-muted-foreground">Creá una orden para registrar el ingreso, los trabajos, repuestos y pagos del vehículo.</p>{!ordenes.length && <Button className="mt-4" onClick={() => setAbierto(true)}><Plus className="size-4" /> Crear primera orden</Button>}</div> : <div className="grid gap-3 lg:grid-cols-2">{lista.map((o) => {
        const saldo = Math.max(0, Number(o.total) - o.abonado);
        return <article key={o.id} className="rounded-xl border bg-card p-4 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-mono text-xs text-muted-foreground">ORDEN #{String(o.numero).padStart(5, "0")}</p><h2 className="mt-1 font-semibold">{o.vehiculo?.patente ?? "Vehículo sin asignar"}</h2><p className="text-sm text-muted-foreground">{[o.vehiculo?.marca, o.vehiculo?.modelo].filter(Boolean).join(" ") || "Sin datos del vehículo"}</p></div><span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold capitalize text-accent-foreground">{etiquetaEstado(o.estado)}</span></div>
          <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2"><p className="flex items-center gap-2 text-muted-foreground"><User className="size-4" />{o.cliente?.nombre ?? "Sin cliente"}</p><p className="flex items-center gap-2 text-muted-foreground"><CalendarDays className="size-4" />Ingreso: {fechaCorta(o.fecha_ingreso)}</p></div>
          {o.descripcion && <p className="mt-3 line-clamp-2 text-sm">{o.descripcion}</p>}
          <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t pt-3"><div><p className="text-xs text-muted-foreground">Total · Abonado</p><p className="font-semibold">{money(Number(o.total))} <span className="text-xs font-normal text-muted-foreground">· {money(o.abonado)}</span></p><p className={saldo > 0 ? "text-xs font-semibold text-destructive" : "text-xs font-semibold text-emerald-600"}>{saldo > 0 ? `Debe ${money(saldo)}` : "Sin saldo pendiente"}</p></div><Button asChild variant="outline" size="sm"><Link to="/panel/ordenes/$id" params={{ id: o.id }}>Ver / gestionar orden</Link></Button></div>
        </article>;
      })}</div>}
      <NuevaOrden abierto={abierto} onClose={() => setAbierto(false)} vehiculos={vehiculos} />
    </div>
  );
}

function NuevaOrden({ abierto, onClose, vehiculos }: { abierto: boolean; onClose: () => void; vehiculos: Awaited<ReturnType<typeof vehiculosQuery.queryFn>> }) {
  const qc = useQueryClient();
  const [vehiculoId, setVehiculoId] = useState("");
  const [estado, setEstado] = useState("pendiente");
  const [km, setKm] = useState("");
  const [fechaEntrega, setFechaEntrega] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [items, setItems] = useState<ItemForm[]>([itemNuevo("trabajo")]);
  const [pagoInicial, setPagoInicial] = useState("");
  const [medioPago, setMedioPago] = useState("efectivo");
  const vehiculo = vehiculos.find((v) => v.id === vehiculoId);
  const total = items.reduce((s, i) => s + Math.max(0, Number(i.cantidad) || 0) * Math.max(0, Number(i.precio) || 0), 0);
  const pago = Number(pagoInicial || 0);
  const guardar = useMutation({
    mutationFn: async () => {
      if (!vehiculoId) throw new Error("Seleccioná el vehículo para la orden.");
      const validos = items.filter((i) => i.descripcion.trim());
      if (!validos.length) throw new Error("Agregá al menos un trabajo o repuesto con descripción.");
      for (const item of validos) {
        const cantidad = Number(item.cantidad);
        const precio = Number(item.precio);
        if (!Number.isFinite(cantidad) || cantidad <= 0) throw new Error("Cada renglón debe tener una cantidad mayor a cero.");
        if (!Number.isFinite(precio) || precio < 0) throw new Error("Cada renglón debe tener un precio válido, sin valores negativos.");
      }
      if (!Number.isFinite(pago) || pago < 0 || pago > total) throw new Error("El pago inicial no puede ser negativo ni superar el total de la orden.");
      const { data: orden, error } = await supabase.from("ordenes_trabajo").insert({
        cliente_id: vehiculo?.cliente?.id ?? null, vehiculo_id: vehiculoId, estado,
        descripcion: descripcion.trim() || null, km_ingreso: km ? Number(km) : vehiculo?.km ?? null,
        fecha_entrega: fechaEntrega ? new Date(`${fechaEntrega}T12:00:00`).toISOString() : null, total,
      }).select("id,numero").single();
      if (error) throw error;
      const filas = validos.map((i) => ({ orden_id: orden.id, tipo: i.tipo === "trabajo" ? "mano_obra" : "repuesto", descripcion: i.descripcion.trim(), cantidad: Number(i.cantidad), precio_unitario: Number(i.precio) || 0 }));
      const { error: itemError } = await supabase.from("orden_items").insert(filas);
      if (itemError) {
        const { error: rollbackError } = await supabase.from("ordenes_trabajo").delete().eq("id", orden.id);
        throw new Error(rollbackError
          ? `Falló la carga de los renglones y tampoco se pudo cancelar la orden #${orden.numero}. Revisala antes de continuar.`
          : `No se pudieron guardar los renglones. La orden #${orden.numero} se canceló para evitar dejarla incompleta.`);
      }
      if (pago > 0) {
        const { error: pagoError } = await supabase.from("movimientos_caja").insert({ tipo: "ingreso", concepto: `Pago inicial orden #${orden.numero}`, monto: pago, medio_pago: medioPago, orden_id: orden.id });
        if (pagoError) {
          await supabase.from("orden_items").delete().eq("orden_id", orden.id);
          const { error: rollbackError } = await supabase.from("ordenes_trabajo").delete().eq("id", orden.id);
          throw new Error(rollbackError
            ? `Falló el registro del pago y no se pudo cancelar la orden #${orden.numero}. Revisala antes de volver a cargarla.`
            : `Falló el registro del pago inicial. La orden #${orden.numero} se canceló para evitar datos incompletos.`);
        }
      }
      return orden;
    },
    onSuccess: (orden) => {
      toast.success(`Orden #${String(orden.numero).padStart(5, "0")} creada`);
      qc.invalidateQueries({ queryKey: ["ordenes-trabajo"] });
      setVehiculoId(""); setEstado("pendiente"); setKm(""); setFechaEntrega(""); setDescripcion(""); setItems([itemNuevo("trabajo")]); setPagoInicial(""); setMedioPago("efectivo"); onClose();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "No se pudo crear la orden"),
  });
  const cambiarItem = (index: number, campo: keyof ItemForm, valor: string) => setItems((prev) => prev.map((i, n) => n === index ? { ...i, [campo]: valor } : i));
  return <Dialog open={abierto} onOpenChange={(v) => !v && onClose()}><DialogContent className="max-h-[94vh] overflow-y-auto sm:max-w-3xl">
    <DialogHeader><DialogTitle className="flex items-center gap-2"><ClipboardList className="size-5" /> Nueva orden de trabajo</DialogTitle></DialogHeader>
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); guardar.mutate(); }}>
      <section className="space-y-3"><h3 className="flex items-center gap-2 font-semibold"><Car className="size-4" /> Vehículo y recepción</h3>
        <div className="space-y-1.5"><Label>Vehículo *</Label><select required value={vehiculoId} onChange={(e) => setVehiculoId(e.target.value)} className="h-11 w-full rounded-md border bg-background px-3 text-sm"><option value="">Seleccionar vehículo…</option>{vehiculos.map((v) => <option key={v.id} value={v.id}>{v.patente} · {[v.marca,v.modelo].filter(Boolean).join(" ")} · {v.cliente?.nombre ?? "Sin cliente"}</option>)}</select>{vehiculos.length === 0 && <p className="text-xs text-destructive">Primero cargá un cliente y su vehículo en Clientes y Autos.</p>}</div>
        {vehiculo && <div className="rounded-lg bg-muted p-3 text-sm"><p className="font-semibold">{vehiculo.cliente?.nombre ?? "Sin cliente asignado"}</p><p className="text-muted-foreground">{vehiculo.patente} · {[vehiculo.marca,vehiculo.modelo,vehiculo.anio].filter(Boolean).join(" ")}</p></div>}
        <div className="grid gap-3 sm:grid-cols-3"><div className="space-y-1.5"><Label htmlFor="orden-km">Kilometraje de ingreso</Label><Input id="orden-km" type="number" min="0" value={km} onChange={(e) => setKm(e.target.value)} placeholder={vehiculo?.km ? String(vehiculo.km) : "Ej. 125000"} /></div><div className="space-y-1.5"><Label htmlFor="orden-estado">Estado</Label><select id="orden-estado" value={estado} onChange={(e) => setEstado(e.target.value)} className="h-10 w-full rounded-md border bg-background px-3 text-sm">{estados.map((e) => <option key={e.value} value={e.value}>{e.label}</option>)}</select></div><div className="space-y-1.5"><Label htmlFor="orden-entrega">Entrega estimada</Label><Input id="orden-entrega" type="date" value={fechaEntrega} onChange={(e) => setFechaEntrega(e.target.value)} /></div></div>
        <div className="space-y-1.5"><Label htmlFor="orden-notas">Diagnóstico inicial / observaciones</Label><Textarea id="orden-notas" rows={3} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} placeholder="Síntomas, pedido del cliente, daños visibles, pruebas iniciales…" /></div>
      </section>
      <section className="space-y-3 border-t pt-4"><div className="flex items-center justify-between gap-2"><h3 className="flex items-center gap-2 font-semibold"><Wrench className="size-4" /> Trabajos y repuestos</h3><span className="text-sm font-semibold">{money(total)}</span></div>
        {items.map((item, index) => <div key={index} className="grid gap-2 rounded-lg border p-3 sm:grid-cols-[1fr_115px_105px_120px_auto] sm:items-end">
          <div className="space-y-1"><Label>Descripción</Label><Input value={item.descripcion} onChange={(e) => cambiarItem(index,"descripcion",e.target.value)} placeholder={item.tipo === "trabajo" ? "Ej. Distribución completa" : "Ej. Kit de distribución"} /></div>
          <div className="space-y-1"><Label>Tipo</Label><select value={item.tipo} onChange={(e) => cambiarItem(index,"tipo",e.target.value)} className="h-10 w-full rounded-md border bg-background px-2 text-sm"><option value="trabajo">Mano de obra</option><option value="repuesto">Repuesto</option></select></div>
          <div className="space-y-1"><Label>Cantidad</Label><Input type="number" min="0.01" step="0.01" value={item.cantidad} onChange={(e) => cambiarItem(index,"cantidad",e.target.value)} /></div>
          <div className="space-y-1"><Label>Precio unitario</Label><Input type="number" min="0" step="0.01" value={item.precio} onChange={(e) => cambiarItem(index,"precio",e.target.value)} placeholder="$ 0" /></div>
          <Button type="button" variant="ghost" size="icon" aria-label="Quitar renglón" onClick={() => setItems((prev) => prev.filter((_,n) => n !== index))} disabled={items.length === 1}><X className="size-4" /></Button>
          <p className="text-right text-xs text-muted-foreground sm:col-span-5">Subtotal: {money((Number(item.cantidad)||0)*(Number(item.precio)||0))}</p>
        </div>)}
        <div className="flex flex-wrap gap-2"><Button type="button" variant="outline" size="sm" onClick={() => setItems((p) => [...p,itemNuevo("trabajo")])}><Plus className="size-4" /> Agregar trabajo</Button><Button type="button" variant="outline" size="sm" onClick={() => setItems((p) => [...p,itemNuevo("repuesto")])}><Plus className="size-4" /> Agregar repuesto</Button></div>
      </section>
      <section className="space-y-3 border-t pt-4"><h3 className="flex items-center gap-2 font-semibold"><CircleDollarSign className="size-4" /> Pago inicial (opcional)</h3>
        <div className="grid gap-3 sm:grid-cols-2"><div className="space-y-1.5"><Label htmlFor="orden-pago">Importe abonado</Label><Input id="orden-pago" type="number" min="0" max={total} step="0.01" value={pagoInicial} onChange={(e) => setPagoInicial(e.target.value)} placeholder="0" /></div><div className="space-y-1.5"><Label htmlFor="orden-medio">Medio de pago</Label><select id="orden-medio" value={medioPago} onChange={(e) => setMedioPago(e.target.value)} className="h-10 w-full rounded-md border bg-background px-3 text-sm"><option value="efectivo">Efectivo</option><option value="transferencia">Transferencia</option><option value="debito">Débito</option><option value="credito">Crédito</option><option value="mercado_pago">Mercado Pago</option><option value="otro">Otro</option></select></div></div>
      </section>
      <div className="rounded-xl bg-muted p-4"><div className="flex justify-between text-sm"><span>Total de la orden</span><strong>{money(total)}</strong></div><div className="mt-1 flex justify-between text-sm"><span>Pago inicial</span><span>{money(pago)}</span></div><div className="mt-2 flex justify-between border-t pt-2 text-base font-bold"><span>Saldo pendiente</span><span>{money(total-pago)}</span></div></div>
      <Button type="submit" size="lg" className="h-12 w-full" disabled={guardar.isPending || !vehiculoId || total < 0.01}>{guardar.isPending ? "Guardando orden…" : "Crear orden de trabajo"}</Button>
    </form>
  </DialogContent></Dialog>;
}
