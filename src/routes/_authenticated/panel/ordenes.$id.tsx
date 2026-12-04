import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, Printer, Plus, Car, User, Wallet, Wrench, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/panel/ordenes/$id")({
  head: () => ({ meta: [{ title: "Detalle de orden · R&M Motors" }] }),
  loader: async ({ context, params }) => {
    const result = await context.queryClient.ensureQueryData(ordenQuery(params.id));
    if (!result) throw notFound();
  },
  component: DetalleOrden,
  notFoundComponent: () => <div className="space-y-3"><p>No encontramos esa orden.</p><Link to="/panel/ordenes" className="text-primary underline">Volver a órdenes</Link></div>,
  errorComponent: ({ error }) => <p className="text-destructive">{error instanceof Error ? error.message : "No se pudo cargar la orden."}</p>,
});

const ordenQuery = (id: string) => ({
  queryKey: ["orden-detalle", id],
  queryFn: async () => {
    const { data, error } = await supabase.from("ordenes_trabajo")
      .select("*, cliente:clientes(id,nombre,telefono), vehiculo:vehiculos(id,patente,marca,modelo,anio), items:orden_items(id,tipo,descripcion,cantidad,precio_unitario,producto_id)")
      .eq("id", id).maybeSingle();
    if (error) throw error;
    if (!data) return null;
    const { data: pagos, error: pagoError } = await supabase.from("movimientos_caja")
      .select("id,concepto,monto,fecha,medio_pago").eq("orden_id", id).eq("tipo", "ingreso").order("fecha", { ascending: true });
    if (pagoError) throw pagoError;
    return { ...data, estado: normalizarEstado(data.estado), pagos: pagos ?? [] };
  },
});
const ars = (n: number) => new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 2 }).format(n || 0);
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
const estados = [
  { value: "pendiente", label: "Pendiente" },
  { value: "en_proceso", label: "En reparación" },
  { value: "esperando_repuestos", label: "Esperando repuestos" },
  { value: "listo_para_retirar", label: "Listo para retirar" },
  { value: "entregado", label: "Entregado" },
];

function DetalleOrden() {
  const { id } = Route.useParams();
  const { data: orden } = useSuspenseQuery(ordenQuery(id));
  const qc = useQueryClient();
  const [estado, setEstado] = useState(orden.estado);
  const [descripcion, setDescripcion] = useState(orden.descripcion ?? "");
  const [fechaEntrega, setFechaEntrega] = useState(orden.fecha_entrega?.slice(0, 10) ?? "");
  const [kmIngreso, setKmIngreso] = useState(orden.km_ingreso != null ? String(orden.km_ingreso) : "");
  const [nuevoTrabajo, setNuevoTrabajo] = useState("");
  const [nuevoPrecio, setNuevoPrecio] = useState("");
  const [nuevaCantidad, setNuevaCantidad] = useState("1");
  const [nuevoTipo, setNuevoTipo] = useState<"mano_obra" | "repuesto">("mano_obra");
  const [pago, setPago] = useState("");
  const [medio, setMedio] = useState("efectivo");
  const [editar, setEditar] = useState(false);
  const abonado = orden.pagos.reduce((s, p) => s + Number(p.monto), 0);
  const saldo = Math.max(0, Number(orden.total) - abonado);

  const refrescar = () => {
    qc.invalidateQueries({ queryKey: ["orden-detalle", id] });
    qc.invalidateQueries({ queryKey: ["ordenes-trabajo"] });
    qc.invalidateQueries({ queryKey: ["movimientos-caja"] });
    qc.invalidateQueries({ queryKey: ["panel-resumen"] });
    qc.invalidateQueries({ queryKey: ["vehiculo", orden.vehiculo_id] });
  };
  const guardarCambios = useMutation({
    mutationFn: async () => {
      const km = kmIngreso.trim() ? Number(kmIngreso) : null;
      if (km !== null && (!Number.isFinite(km) || km < 0)) throw new Error("El kilometraje debe ser un número válido y no negativo.");
      const { error } = await supabase.from("ordenes_trabajo").update({
        estado,
        descripcion: descripcion.trim() || null,
        fecha_entrega: fechaEntrega || null,
        km_ingreso: km,
      }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Orden actualizada"); setEditar(false); refrescar(); },
    onError: e => toast.error(e instanceof Error ? e.message : "No se pudo actualizar"),
  });
  const agregarItem = useMutation({
    mutationFn: async () => {
      const precio = Number(nuevoPrecio);
      if (!nuevoTrabajo.trim()) throw new Error("Escribí la descripción del trabajo.");
      const cantidad = Number(nuevaCantidad);
      if (!Number.isFinite(precio) || precio < 0) throw new Error("Ingresá un precio válido.");
      if (!Number.isFinite(cantidad) || cantidad <= 0) throw new Error("Ingresá una cantidad mayor a cero.");
      const totalAnterior = Number(orden.total);
      const nuevoTotal = totalAnterior + cantidad * precio;
      const { error: totalError } = await supabase.from("ordenes_trabajo").update({ total: nuevoTotal }).eq("id", id);
      if (totalError) throw totalError;
      const { error: itemError } = await supabase.from("orden_items").insert({ orden_id: id, tipo: nuevoTipo, descripcion: nuevoTrabajo.trim(), cantidad, precio_unitario: precio });
      if (itemError) {
        const { error: rollbackError } = await supabase.from("ordenes_trabajo").update({ total: totalAnterior }).eq("id", id);
        throw new Error(rollbackError
          ? "No se pudo agregar el renglón ni restaurar el total. Revisá la orden antes de continuar."
          : "No se pudo agregar el renglón; el total anterior fue restaurado.");
      }
    },
    onSuccess: () => { toast.success("Renglón agregado"); setNuevoTrabajo(""); setNuevoPrecio(""); setNuevaCantidad("1"); refrescar(); },
    onError: e => toast.error(e instanceof Error ? e.message : "No se pudo agregar"),
  });
  const eliminarItem = useMutation({
    mutationFn: async (itemId: string) => {
      const item = orden.items.find((i) => i.id === itemId);
      if (!item) throw new Error("No encontramos ese renglón.");
      const nuevoTotal = Math.max(0, Number(orden.total) - Number(item.cantidad) * Number(item.precio_unitario));
      if (nuevoTotal < abonado) throw new Error("No se puede quitar este renglón porque el total quedaría por debajo de lo que el cliente ya abonó.");
      const totalAnterior = Number(orden.total);
      const { error: totalError } = await supabase.from("ordenes_trabajo").update({ total: nuevoTotal }).eq("id", id);
      if (totalError) throw totalError;
      const { error: borrarError } = await supabase.from("orden_items").delete().eq("id", itemId);
      if (borrarError) {
        const { error: rollbackError } = await supabase.from("ordenes_trabajo").update({ total: totalAnterior }).eq("id", id);
        throw new Error(rollbackError
          ? "No se pudo eliminar el renglón ni restaurar el total. Revisá la orden antes de continuar."
          : "No se pudo eliminar el renglón; el total anterior fue restaurado.");
      }
    },
    onSuccess: () => { toast.success("Renglón eliminado"); refrescar(); },
    onError: e => toast.error(e instanceof Error ? e.message : "No se pudo eliminar el renglón"),
  });

  const registrarPago = useMutation({
    mutationFn: async () => {
      const valor = Number(pago);
      if (!Number.isFinite(valor) || valor <= 0) throw new Error("Ingresá un importe mayor a cero.");
      if (valor > saldo) throw new Error("El pago supera el saldo pendiente.");
      const { error } = await supabase.from("movimientos_caja").insert({ tipo: "ingreso", concepto: `Pago orden #${orden.numero}`, monto: valor, medio_pago: medio, orden_id: id });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Pago registrado en caja"); setPago(""); refrescar(); },
    onError: e => toast.error(e instanceof Error ? e.message : "No se pudo registrar el pago"),
  });

  return <div className="mx-auto max-w-4xl space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3 no-print">
      <Link to="/panel/ordenes" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4"/> Volver a órdenes</Link>
      <Button variant="outline" onClick={() => window.print()}><Printer className="size-4"/> Imprimir orden</Button>
    </div>
    <section className="rounded-xl border bg-card p-5 print:border-0">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-4">
        <div><p className="font-mono text-sm text-muted-foreground">ORDEN DE TRABAJO</p><h1 className="text-2xl font-bold">N.º {String(orden.numero).padStart(5,"0")}</h1><p className="text-sm text-muted-foreground">Ingreso: {new Date(orden.fecha_ingreso).toLocaleDateString("es-AR")}</p></div>
        <span className="rounded-full bg-accent px-3 py-1 text-sm font-semibold">{estados.find((e) => e.value === orden.estado)?.label ?? orden.estado}</span>
      </div>
      <div className="grid gap-4 py-4 sm:grid-cols-2">
        <div className="flex gap-3"><User className="mt-1 size-5 text-muted-foreground"/><div><p className="text-xs text-muted-foreground">Cliente</p><p className="font-semibold">{orden.cliente?.nombre ?? "Sin cliente"}</p><p className="text-sm text-muted-foreground">{orden.cliente?.telefono ?? ""}</p></div></div>
        <div className="flex gap-3"><Car className="mt-1 size-5 text-muted-foreground"/><div><p className="text-xs text-muted-foreground">Vehículo</p><p className="font-semibold">{orden.vehiculo?.patente ?? "Sin vehículo"}</p><p className="text-sm text-muted-foreground">{[orden.vehiculo?.marca,orden.vehiculo?.modelo,orden.vehiculo?.anio].filter(Boolean).join(" ")}</p></div></div>
      </div>
      <div className="grid grid-cols-2 gap-3 border-y py-3 text-sm sm:grid-cols-3"><div><p className="text-xs text-muted-foreground">Kilometraje de ingreso</p><p className="font-medium">{orden.km_ingreso?.toLocaleString("es-AR") ?? "—"} km</p></div><div><p className="text-xs text-muted-foreground">Entrega estimada</p><p className="font-medium">{orden.fecha_entrega ? new Date(orden.fecha_entrega).toLocaleDateString("es-AR") : "—"}</p></div><div><p className="text-xs text-muted-foreground">Estado de pago</p><p className="font-medium">{saldo > 0 ? "Saldo pendiente" : "Pagado"}</p></div></div>
      <div className="py-4"><h2 className="mb-2 flex items-center gap-2 font-semibold"><Wrench className="size-4"/> Trabajos y repuestos</h2>
        {orden.items.length ? <div className="divide-y">{orden.items.map(item=><div key={item.id} className="flex justify-between gap-3 py-2 text-sm"><div><p className="font-medium">{item.descripcion}</p><p className="text-xs capitalize text-muted-foreground">{item.tipo.replace("_"," ")} · {item.cantidad} × {ars(Number(item.precio_unitario))}</p></div><p className="shrink-0 font-semibold">{ars(Number(item.cantidad)*Number(item.precio_unitario))}</p></div>)}</div> : <p className="text-sm text-muted-foreground">Sin renglones cargados.</p>}
        <div className="mt-3 flex justify-end border-t pt-3"><p className="font-bold">Total: {ars(Number(orden.total))}</p></div>
      </div>
      {orden.descripcion && <div className="border-t py-3"><h2 className="text-sm font-semibold">Diagnóstico / observaciones</h2><p className="mt-1 whitespace-pre-wrap text-sm">{orden.descripcion}</p></div>}
      <div className="border-t py-3"><h2 className="mb-2 flex items-center gap-2 font-semibold"><Wallet className="size-4"/> Pagos registrados</h2>
        {orden.pagos.length ? <div className="divide-y">{orden.pagos.map(p=><div key={p.id} className="flex justify-between gap-3 py-2 text-sm"><div><p>{p.concepto}</p><p className="text-xs text-muted-foreground">{new Date(p.fecha).toLocaleDateString("es-AR")} · {p.medio_pago ?? "Sin medio"}</p></div><strong>{ars(Number(p.monto))}</strong></div>)}</div> : <p className="text-sm text-muted-foreground">Todavía no hay pagos.</p>}
        <div className="mt-3 flex justify-between border-t pt-3 text-sm"><span>Abonado</span><strong>{ars(abonado)}</strong></div><div className="flex justify-between text-base font-bold"><span>Saldo pendiente</span><span>{ars(saldo)}</span></div>
      </div>
    </section>
    <section className="rounded-xl border bg-card p-5 no-print">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Seguimiento de la orden</h2><Button variant="outline" size="sm" onClick={()=>setEditar(v=>!v)}>{editar?"Cancelar":"Editar estado y notas"}</Button></div>
      {editar && <form className="mt-4 space-y-3" onSubmit={e=>{e.preventDefault();guardarCambios.mutate();}}>
        <div className="space-y-1"><Label>Estado</Label><select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={estado} onChange={e=>setEstado(e.target.value)}>{estados.map(s=><option key={s.value} value={s.value}>{s.label}</option>)}</select></div>
        <div className="grid gap-3 sm:grid-cols-2"><div className="space-y-1"><Label>Entrega estimada</Label><Input type="date" value={fechaEntrega} onChange={e=>setFechaEntrega(e.target.value)}/></div><div className="space-y-1"><Label>Kilometraje de ingreso</Label><Input type="number" min="0" value={kmIngreso} onChange={e=>setKmIngreso(e.target.value)}/></div></div>
         <div className="space-y-1"><Label>Diagnóstico / observaciones</Label><Textarea rows={4} value={descripcion} onChange={e=>setDescripcion(e.target.value)}/></div>
        <Button type="submit" disabled={guardarCambios.isPending}>{guardarCambios.isPending?"Guardando…":"Guardar cambios"}</Button>
      </form>}
      <div className="mt-4 border-t pt-4"><h3 className="font-medium">Agregar trabajo o repuesto</h3><form className="mt-2 grid gap-2 sm:grid-cols-[minmax(0,1fr)_130px_90px_130px_auto]" onSubmit={e=>{e.preventDefault();agregarItem.mutate();}}><Input value={nuevoTrabajo} onChange={e=>setNuevoTrabajo(e.target.value)} placeholder="Descripción del trabajo o repuesto" required/><select aria-label="Tipo de renglón" className="h-10 rounded-md border bg-background px-2 text-sm" value={nuevoTipo} onChange={e=>setNuevoTipo(e.target.value as "mano_obra" | "repuesto")}><option value="mano_obra">Mano de obra</option><option value="repuesto">Repuesto</option></select><Input aria-label="Cantidad" type="number" min="0.01" step="0.01" value={nuevaCantidad} onChange={e=>setNuevaCantidad(e.target.value)} placeholder="Cant."/><Input aria-label="Precio unitario" type="number" min="0" step="0.01" value={nuevoPrecio} onChange={e=>setNuevoPrecio(e.target.value)} placeholder="Precio $"/><Button type="submit" disabled={agregarItem.isPending}><Plus className="size-4"/> Agregar</Button></form></div>
      {saldo > 0 && <div className="mt-4 border-t pt-4"><h3 className="font-medium">Registrar pago</h3><form className="mt-2 grid gap-2 sm:grid-cols-[1fr_160px_auto]" onSubmit={e=>{e.preventDefault();registrarPago.mutate();}}><Input type="number" min="0.01" max={saldo} step="0.01" value={pago} onChange={e=>setPago(e.target.value)} placeholder={`Saldo: ${ars(saldo)}`}/><select className="h-10 rounded-md border bg-background px-3 text-sm" value={medio} onChange={e=>setMedio(e.target.value)}><option value="efectivo">Efectivo</option><option value="transferencia">Transferencia</option><option value="debito">Débito</option><option value="credito">Crédito</option><option value="mercado_pago">Mercado Pago</option><option value="otro">Otro</option></select><Button type="submit" disabled={registrarPago.isPending}>Registrar pago</Button></form></div>}
    </section>
  </div>;
}
