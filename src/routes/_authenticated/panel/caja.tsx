import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Wallet, Plus, Search, ArrowDownLeft, ArrowUpRight, Download } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/panel/caja")({
  head: () => ({ meta: [{ title: "Caja · R&M Motors" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(movimientosQuery),
  component: CajaPage,
  errorComponent: ({ error }) => <p className="text-destructive">{error instanceof Error ? error.message : "No se pudo cargar la caja."}</p>,
});

const movimientosQuery = {
  queryKey: ["movimientos-caja"],
  queryFn: async () => {
    const { data, error } = await supabase.from("movimientos_caja")
      .select("id,tipo,concepto,monto,medio_pago,fecha,orden_id")
      .order("fecha", { ascending: false });
    if (error) throw error;
    return data;
  },
};
const pesos = (n: number) => new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 2 }).format(n || 0);
const csvCell = (value: string | number | null) => `"${String(value ?? "").replace(/"/g, '""')}"`;
const exportarMovimientos = (movimientos: Awaited<ReturnType<typeof movimientosQuery.queryFn>>) => {
  const filas = [
    ["Fecha", "Tipo", "Concepto", "Medio de pago", "Importe", "Orden vinculada"],
    ...movimientos.map((m) => [new Date(m.fecha).toLocaleDateString("es-AR"), m.tipo, m.concepto, m.medio_pago ?? "", Number(m.monto).toFixed(2), m.orden_id ?? ""]),
  ];
  const contenido = "\uFEFF" + filas.map((fila) => fila.map(csvCell).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob([contenido], { type: "text/csv;charset=utf-8;" }));
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = `caja-movimientos-${new Date().toLocaleDateString("en-CA")}.csv`;
  enlace.click();
  URL.revokeObjectURL(url);
};

function CajaPage() {
  const { data } = useSuspenseQuery(movimientosQuery);
  const qc = useQueryClient();
  const [modal, setModal] = useState(false);
  const [filtro, setFiltro] = useState("todos");
  const [q, setQ] = useState("");
  const [periodo, setPeriodo] = useState("mes");
  const [tipo, setTipo] = useState<"ingreso" | "egreso">("ingreso");
  const [concepto, setConcepto] = useState("");
  const [monto, setMonto] = useState("");
  const [medio, setMedio] = useState("efectivo");
  const [fecha, setFecha] = useState(new Date().toLocaleDateString("en-CA"));
  const hoy = new Date().toLocaleDateString("en-CA");
  const mesActual = hoy.slice(0, 7);
  const anioActual = hoy.slice(0, 4);
  const movimientosPeriodo = data.filter((m) => {
    const fechaMovimiento = m.fecha.slice(0, 10);
    if (periodo === "hoy") return fechaMovimiento === hoy;
    if (periodo === "mes") return fechaMovimiento.slice(0, 7) === mesActual;
    if (periodo === "anio") return fechaMovimiento.slice(0, 4) === anioActual;
    return true;
  });
  const ingresos = movimientosPeriodo.filter((m) => m.tipo === "ingreso").reduce((s,m) => s + Number(m.monto), 0);
  const egresos = movimientosPeriodo.filter((m) => m.tipo === "egreso").reduce((s,m) => s + Number(m.monto), 0);
  const ingresosHoy = data.filter((m) => m.tipo === "ingreso" && m.fecha.slice(0,10) === hoy).reduce((s,m) => s + Number(m.monto), 0);
  const egresosHoy = data.filter((m) => m.tipo === "egreso" && m.fecha.slice(0,10) === hoy).reduce((s,m) => s + Number(m.monto), 0);
  const lista = useMemo(() => movimientosPeriodo.filter((m) => (filtro === "todos" || m.tipo === filtro) && (!q.trim() || m.concepto.toLowerCase().includes(q.trim().toLowerCase()))), [movimientosPeriodo,filtro,q]);
  const guardar = useMutation({
    mutationFn: async () => {
      const valor = Number(monto);
      if (!concepto.trim()) throw new Error("Escribí el concepto del movimiento.");
      if (!Number.isFinite(valor) || valor <= 0) throw new Error("El importe debe ser mayor a cero.");
      const { error } = await supabase.from("movimientos_caja").insert({
        tipo, concepto: concepto.trim(), monto: valor, medio_pago: medio,
        fecha: new Date(`${fecha}T12:00:00`).toISOString(),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(tipo === "ingreso" ? "Ingreso registrado" : "Egreso registrado");
      qc.invalidateQueries({ queryKey: ["movimientos-caja"] });
      setConcepto(""); setMonto(""); setMedio("efectivo"); setFecha(hoy); setModal(false);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "No se pudo guardar el movimiento"),
  });
  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm text-muted-foreground">Control financiero</p><h1 className="font-display text-2xl font-bold sm:text-3xl">Caja</h1></div><Button size="lg" className="h-12" onClick={() => setModal(true)}><Plus className="size-5" /> Nuevo movimiento</Button></div>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">Ingresos del período</p><p className="mt-1 text-lg font-bold text-emerald-600">{pesos(ingresos)}</p></div>
      <div className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">Egresos del período</p><p className="mt-1 text-lg font-bold text-destructive">{pesos(egresos)}</p></div>
      <div className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">Saldo del período</p><p className="mt-1 text-lg font-bold">{pesos(ingresos-egresos)}</p></div>
      <div className="col-span-2 rounded-xl border bg-card p-4 lg:col-span-1"><p className="text-xs text-muted-foreground">Balance de hoy</p><p className="mt-1 text-lg font-bold">{pesos(ingresosHoy-egresosHoy)}</p><p className="text-xs text-muted-foreground">+{pesos(ingresosHoy)} / -{pesos(egresosHoy)}</p></div>
    </div>
    <div className="flex flex-col gap-2 sm:flex-row"><select aria-label="Período de caja" value={periodo} onChange={(e) => setPeriodo(e.target.value)} className="h-12 rounded-md border bg-background px-3 text-sm"><option value="hoy">Hoy</option><option value="mes">Este mes</option><option value="anio">Este año</option><option value="todos">Todo el historial</option></select><div className="relative min-w-0 flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={q} onChange={(e) => setQ(e.target.value)} className="h-12 pl-10" placeholder="Buscar concepto…" /></div><select value={filtro} onChange={(e) => setFiltro(e.target.value)} className="h-12 rounded-md border bg-background px-3 text-sm"><option value="todos">Todos</option><option value="ingreso">Ingresos</option><option value="egreso">Egresos</option></select><Button type="button" variant="outline" className="h-12" onClick={() => exportarMovimientos(lista)} disabled={!lista.length}><Download className="size-4"/> Exportar CSV</Button></div>
    <div className="overflow-hidden rounded-xl border bg-card">
      <div className="border-b p-4"><h2 className="font-semibold">Movimientos</h2><p className="text-xs text-muted-foreground">{lista.length} registros</p></div>
      {lista.length === 0 ? <div className="p-10 text-center text-sm text-muted-foreground">Todavía no hay movimientos para mostrar.</div> : <div className="divide-y">{lista.map((m) => <div key={m.id} className="flex items-center justify-between gap-3 p-4"><div className="flex min-w-0 items-center gap-3"><div className={m.tipo === "ingreso" ? "grid size-10 shrink-0 place-items-center rounded-full bg-emerald-500/10 text-emerald-600" : "grid size-10 shrink-0 place-items-center rounded-full bg-destructive/10 text-destructive"}>{m.tipo === "ingreso" ? <ArrowDownLeft className="size-5" /> : <ArrowUpRight className="size-5" />}</div><div className="min-w-0"><p className="truncate font-medium">{m.concepto}</p><p className="text-xs capitalize text-muted-foreground">{new Date(m.fecha).toLocaleDateString("es-AR")} · {(m.medio_pago ?? "Sin medio").replace("_"," ")}</p></div></div><p className={m.tipo === "ingreso" ? "shrink-0 font-semibold text-emerald-600" : "shrink-0 font-semibold text-destructive"}>{m.tipo === "ingreso" ? "+" : "−"}{pesos(Number(m.monto))}</p></div>)}</div>}
    </div>
    <DialogCaja abierto={modal} onClose={() => setModal(false)} tipo={tipo} setTipo={setTipo} concepto={concepto} setConcepto={setConcepto} monto={monto} setMonto={setMonto} medio={medio} setMedio={setMedio} fecha={fecha} setFecha={setFecha} guardar={() => guardar.mutate()} cargando={guardar.isPending} />
  </div>;
}

function DialogCaja({ abierto,onClose,tipo,setTipo,concepto,setConcepto,monto,setMonto,medio,setMedio,fecha,setFecha,guardar,cargando }: {
  abierto:boolean; onClose:()=>void; tipo:"ingreso"|"egreso"; setTipo:(v:"ingreso"|"egreso")=>void;
  concepto:string; setConcepto:(v:string)=>void; monto:string; setMonto:(v:string)=>void;
  medio:string; setMedio:(v:string)=>void; fecha:string; setFecha:(v:string)=>void; guardar:()=>void; cargando:boolean;
}) {
  return <Dialog open={abierto} onOpenChange={(v) => !v && onClose()}><DialogContent className="sm:max-w-md"><DialogHeader><DialogTitle>Registrar movimiento de caja</DialogTitle></DialogHeader>
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); guardar(); }}>
      <div className="grid grid-cols-2 gap-2"><Button type="button" variant={tipo === "ingreso" ? "default" : "outline"} onClick={() => setTipo("ingreso")}><ArrowDownLeft className="size-4" /> Ingreso</Button><Button type="button" variant={tipo === "egreso" ? "default" : "outline"} onClick={() => setTipo("egreso")}><ArrowUpRight className="size-4" /> Egreso</Button></div>
      <div className="space-y-1.5"><Label>Concepto *</Label><Input autoFocus required value={concepto} onChange={(e) => setConcepto(e.target.value)} placeholder={tipo === "ingreso" ? "Ej. Pago de reparación" : "Ej. Compra de insumos"} /></div>
      <div className="space-y-1.5"><Label>Importe *</Label><Input required type="number" min="0.01" step="0.01" value={monto} onChange={(e) => setMonto(e.target.value)} placeholder="0,00" /></div>
      <div className="grid grid-cols-2 gap-3"><div className="space-y-1.5"><Label>Fecha</Label><Input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} /></div><div className="space-y-1.5"><Label>Medio de pago</Label><select value={medio} onChange={(e) => setMedio(e.target.value)} className="h-10 w-full rounded-md border bg-background px-2 text-sm"><option value="efectivo">Efectivo</option><option value="transferencia">Transferencia</option><option value="debito">Débito</option><option value="credito">Crédito</option><option value="mercado_pago">Mercado Pago</option><option value="otro">Otro</option></select></div></div>
      <Button type="submit" className="w-full" disabled={cargando}>{cargando ? "Guardando…" : "Guardar movimiento"}</Button>
    </form>
  </DialogContent></Dialog>;
}
