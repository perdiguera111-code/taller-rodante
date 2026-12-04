import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { CalendarClock, Plus, Search, Car, User, Clock3 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { vehiculosQuery } from "@/lib/clientes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/panel/turnos")({
  head: () => ({ meta: [{ title: "Turnos · R&M Motors" }] }),
  loader: ({context}) => Promise.all([context.queryClient.ensureQueryData(turnosQuery),context.queryClient.ensureQueryData(vehiculosQuery)]),
  component: TurnosPage,
  errorComponent: ({error}) => <p className="text-destructive">{error instanceof Error?error.message:"No se pudieron cargar los turnos."}</p>,
});
const turnosQuery = {queryKey:["turnos"],queryFn:async()=>{const {data,error}=await supabase.from("turnos").select("id,fecha_hora,estado,motivo,cliente:clientes(id,nombre,telefono),vehiculo:vehiculos(id,patente,marca,modelo)").order("fecha_hora",{ascending:true});if(error)throw error;return data;}};
const fechaLocal = (v:string) => new Date(v).toLocaleString("es-AR",{dateStyle:"short",timeStyle:"short"});
const estados = ["pendiente","confirmado","en curso","completado","cancelado"];
function TurnosPage(){
 const {data:turnos}=useSuspenseQuery(turnosQuery);const {data:vehiculos}=useSuspenseQuery(vehiculosQuery);const qc=useQueryClient();
 const [abierto,setAbierto]=useState(false);const [q,setQ]=useState("");const [estadoFiltro,setEstadoFiltro]=useState("todos");
 const [vehiculoId,setVehiculoId]=useState("");const [fecha,setFecha]=useState("");const [hora,setHora]=useState("09:00");const [motivo,setMotivo]=useState("");const [estado,setEstado]=useState("pendiente");
 const lista=useMemo(()=>turnos.filter(t=>(estadoFiltro==="todos"||t.estado===estadoFiltro)&&(!q.trim()||[t.cliente?.nombre,t.vehiculo?.patente,t.motivo].join(" ").toLowerCase().includes(q.trim().toLowerCase()))),[turnos,q,estadoFiltro]);
 const guardar=useMutation({mutationFn:async()=>{if(!fecha)throw new Error("Elegí la fecha del turno.");const v=vehiculos.find(x=>x.id===vehiculoId);const {error}=await supabase.from("turnos").insert({vehiculo_id:vehiculoId||null,cliente_id:v?.cliente?.id??null,fecha_hora:new Date(fecha+"T"+hora+":00").toISOString(),motivo:motivo.trim()||null,estado});if(error)throw error;},onSuccess:()=>{toast.success("Turno agendado");qc.invalidateQueries({queryKey:["turnos"]});setAbierto(false);setVehiculoId("");setFecha("");setHora("09:00");setMotivo("");setEstado("pendiente");},onError:e=>toast.error(e instanceof Error?e.message:"No se pudo agendar")});
 const cambiarEstado=useMutation({mutationFn:async({id,estado}:{id:string;estado:string})=>{const {error}=await supabase.from("turnos").update({estado}).eq("id",id);if(error)throw error;},onSuccess:()=>qc.invalidateQueries({queryKey:["turnos"]}),onError:e=>toast.error(e instanceof Error?e.message:"No se pudo actualizar")});
 const hoy=new Date().toLocaleDateString("en-CA");const hoyCount=turnos.filter(t=>t.fecha_hora.slice(0,10)===hoy&&t.estado!=="cancelado").length;
 return <div className="space-y-5">
 <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm text-muted-foreground">Agenda del taller</p><h1 className="font-display text-2xl font-bold sm:text-3xl">Turnos</h1></div><Button size="lg" className="h-12" onClick={()=>setAbierto(true)}><Plus className="size-5"/> Agendar turno</Button></div>
 <div className="grid grid-cols-2 gap-3"><div className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">Turnos registrados</p><p className="mt-1 text-2xl font-bold">{turnos.length}</p></div><div className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">Para hoy</p><p className="mt-1 text-2xl font-bold">{hoyCount}</p></div></div>
 <div className="flex flex-col gap-2 sm:flex-row"><div className="relative min-w-0 flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/><Input className="h-12 pl-10" value={q} onChange={e=>setQ(e.target.value)} placeholder="Buscar cliente, patente o motivo…"/></div><select className="h-12 rounded-md border bg-background px-3 text-sm" value={estadoFiltro} onChange={e=>setEstadoFiltro(e.target.value)}><option value="todos">Todos los estados</option>{estados.map(s=><option key={s} value={s}>{s}</option>)}</select></div>
 {lista.length===0?<div className="rounded-xl border border-dashed p-10 text-center"><CalendarClock className="mx-auto size-9 text-muted-foreground"/><p className="mt-3 font-medium">No hay turnos para mostrar</p><Button className="mt-4" onClick={()=>setAbierto(true)}><Plus className="size-4"/> Agendar primer turno</Button></div>:<div className="space-y-3">{lista.map(t=><article key={t.id} className="rounded-xl border bg-card p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="flex items-center gap-2 font-semibold"><Clock3 className="size-4 text-muted-foreground"/>{fechaLocal(t.fecha_hora)}</p><p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground"><User className="size-4"/>{t.cliente?.nombre??"Cliente sin asignar"}</p><p className="flex items-center gap-2 text-sm text-muted-foreground"><Car className="size-4"/>{t.vehiculo?[t.vehiculo.patente,t.vehiculo.marca,t.vehiculo.modelo].filter(Boolean).join(" · "):"Sin vehículo asignado"}</p>{t.motivo&&<p className="mt-2 text-sm">{t.motivo}</p>}</div><select aria-label="Estado del turno" className="h-10 rounded-md border bg-background px-2 text-sm capitalize" value={t.estado} onChange={e=>cambiarEstado.mutate({id:t.id,estado:e.target.value})}>{estados.map(s=><option key={s} value={s}>{s}</option>)}</select></div></article>)}</div>}
 <Dialog open={abierto} onOpenChange={v=>setAbierto(v)}><DialogContent className="sm:max-w-lg"><DialogHeader><DialogTitle>Agendar turno</DialogTitle></DialogHeader><form className="space-y-4" onSubmit={e=>{e.preventDefault();guardar.mutate()}}>
 <div className="space-y-1.5"><Label>Vehículo / cliente</Label><select className="h-11 w-full rounded-md border bg-background px-3 text-sm" value={vehiculoId} onChange={e=>setVehiculoId(e.target.value)}><option value="">Sin vehículo asignado</option>{vehiculos.map(v=><option key={v.id} value={v.id}>{v.patente} · {[v.marca,v.modelo].filter(Boolean).join(" ")} · {v.cliente?.nombre??"Sin cliente"}</option>)}</select></div>
 <div className="grid grid-cols-2 gap-3"><div className="space-y-1.5"><Label>Fecha *</Label><Input type="date" required value={fecha} onChange={e=>setFecha(e.target.value)}/></div><div className="space-y-1.5"><Label>Hora *</Label><Input type="time" required value={hora} onChange={e=>setHora(e.target.value)}/></div></div>
 <div className="space-y-1.5"><Label>Motivo / trabajo solicitado</Label><Textarea rows={3} value={motivo} onChange={e=>setMotivo(e.target.value)} placeholder="Ej. Diagnóstico, cambio de distribución…"/></div>
 <div className="space-y-1.5"><Label>Estado inicial</Label><select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={estado} onChange={e=>setEstado(e.target.value)}>{estados.map(s=><option key={s} value={s}>{s}</option>)}</select></div>
 <Button className="w-full" type="submit" disabled={guardar.isPending}>{guardar.isPending?"Guardando…":"Guardar turno"}</Button></form></DialogContent></Dialog>
 </div>;
}
