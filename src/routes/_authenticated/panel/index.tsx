import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ClipboardList, CarFront, Package, CalendarClock, Wallet, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { miTallerQuery } from "@/lib/taller";
import { SECCIONES } from "@/lib/secciones";

const resumenQuery = {queryKey:["panel-resumen"],queryFn:async()=>{
 const [o,v,s,t,c]=await Promise.all([
  supabase.from("ordenes_trabajo").select("id,estado,total,fecha_entrega"),
  supabase.from("vehiculos").select("id"),
  supabase.from("stock_productos").select("id,cantidad,stock_minimo"),
  supabase.from("turnos").select("id,fecha_hora,estado"),
  supabase.from("clientes").select("id"),
 ]);
 for(const x of [o,v,s,t,c])if(x.error)throw x.error;
 const movimientos=await supabase.from("movimientos_caja").select("tipo,monto,orden_id");
 if(movimientos.error)throw movimientos.error;
 const ingresos=movimientos.data.filter(x=>x.tipo==="ingreso").reduce((a,x)=>a+Number(x.monto),0);
 const egresos=movimientos.data.filter(x=>x.tipo==="egreso").reduce((a,x)=>a+Number(x.monto),0);
 const cobradoPorOrden=new Map<string,number>();
 for(const movimiento of movimientos.data)if(movimiento.tipo==="ingreso"&&movimiento.orden_id)cobradoPorOrden.set(movimiento.orden_id,(cobradoPorOrden.get(movimiento.orden_id)??0)+Number(movimiento.monto));
 const deuda=o.data.reduce((s,orden)=>s+Math.max(0,Number(orden.total)-(cobradoPorOrden.get(orden.id)??0)),0);
 return {ordenes:o.data,vehiculos:v.data.length,stock:s.data,turnos:t.data,clientes:c.data.length,ingresos,egresos,deuda};
}};
export const Route = createFileRoute("/_authenticated/panel/")({
 head:()=>({meta:[{title:"Inicio · R&M Motors"}]}),
 loader:({context})=>Promise.all([context.queryClient.ensureQueryData(miTallerQuery),context.queryClient.ensureQueryData(resumenQuery)]),
 component:Inicio,
});
const ars=(n:number)=>new Intl.NumberFormat("es-AR",{style:"currency",currency:"ARS",maximumFractionDigits:0}).format(n);
function Inicio(){
 const {data:taller}=useSuspenseQuery(miTallerQuery);const {data}=useSuspenseQuery(resumenQuery);
 const activas=data.ordenes.filter(o=>o.estado!=="entregado").length;
 const hoy=new Date().toLocaleDateString("en-CA");
 const limite=new Date();limite.setDate(limite.getDate()+7);
 const hasta=limite.toLocaleDateString("en-CA");
 const turnosHoy=data.turnos.filter(t=>t.fecha_hora.slice(0,10)===hoy&&t.estado!=="cancelado").length;
 const entregasVencidas=data.ordenes.filter(o=>o.estado!=="entregado"&&o.fecha_entrega&&o.fecha_entrega.slice(0,10)<hoy).length;
 const entregasProximas=data.ordenes.filter(o=>o.estado!=="entregado"&&o.fecha_entrega&&o.fecha_entrega.slice(0,10)>=hoy&&o.fecha_entrega.slice(0,10)<=hasta).length;
 const bajo=data.stock.filter(p=>Number(p.cantidad)<=Number(p.stock_minimo)).length;
 const saldo=data.ingresos-data.egresos;
 const kpis=[{label:"Órdenes activas",value:String(activas),icon:ClipboardList},{label:"Vehículos registrados",value:String(data.vehiculos),icon:CarFront},{label:"Clientes",value:String(data.clientes),icon:Users},{label:"Turnos de hoy",value:String(turnosHoy),icon:CalendarClock},{label:"Alertas de stock",value:String(bajo),icon:Package},{label:"Balance de caja",value:ars(saldo),icon:Wallet},{label:"Saldos por cobrar",value:ars(data.deuda),icon:ClipboardList},{label:"Entregas vencidas",value:String(entregasVencidas),icon:CalendarClock},{label:"Entregas en 7 días",value:String(entregasProximas),icon:CalendarClock}];
 return <div className="space-y-6">
  <div><p className="text-sm text-muted-foreground">Panel de control</p><h1 className="font-display text-2xl font-bold sm:text-3xl">Bienvenido a {taller?.nombre}</h1><p className="mt-1 text-sm text-muted-foreground">Resumen general de la actividad del taller.</p></div>
  <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">{kpis.map(k=><div key={k.label} className="rounded-xl border bg-card p-4"><div className="flex items-center justify-between gap-2"><p className="text-xs text-muted-foreground">{k.label}</p><k.icon className="size-4 text-muted-foreground"/></div><p className="mt-2 text-xl font-bold tabular-nums">{k.value}</p></div>)}</div>
  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{SECCIONES.slice(1).map(s=><Link key={s.to} to={s.to} className="group flex items-center gap-3 rounded-xl border bg-card p-4 transition hover:border-primary hover:shadow-sm"><div className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground group-hover:bg-primary group-hover:text-primary-foreground"><s.icon className="size-5"/></div><div className="min-w-0"><p className="font-semibold">{s.label}</p><p className="text-xs text-muted-foreground">Abrir módulo</p></div></Link>)}</div>
 </div>;
}
