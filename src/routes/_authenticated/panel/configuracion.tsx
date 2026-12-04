import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Settings, Save, Building2, Phone, MapPin, Mail, Percent, ReceiptText, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { miTallerQuery } from "@/lib/taller";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/panel/configuracion")({
  head: () => ({ meta: [{ title: "Configuración del Taller · R&M Motors" }] }),
  loader: ({context}) => context.queryClient.ensureQueryData(miTallerQuery),
  component: ConfiguracionPage,
});
function ConfiguracionPage(){
 const {data:taller}=useSuspenseQuery(miTallerQuery);const qc=useQueryClient();
 const [nombre,setNombre]=useState(taller?.nombre??"");const [telefono,setTelefono]=useState(taller?.telefono??"");const [direccion,setDireccion]=useState(taller?.direccion??"");
 useEffect(()=>{setNombre(taller?.nombre??"");setTelefono(taller?.telefono??"");setDireccion(taller?.direccion??"");},[taller?.nombre,taller?.telefono,taller?.direccion]);
 const guardar=useMutation({mutationFn:async()=>{if(!nombre.trim())throw new Error("El nombre del taller es obligatorio.");if(!taller)throw new Error("No se encontró el taller.");const {error}=await supabase.from("talleres").update({nombre:nombre.trim(),telefono:telefono.trim()||null,direccion:direccion.trim()||null}).eq("id",taller.id);if(error)throw error;},onSuccess:()=>{toast.success("Datos del taller actualizados");qc.invalidateQueries({queryKey:["mi-taller"]});},onError:e=>toast.error(e instanceof Error?e.message:"No se pudo guardar")});
 return <div className="mx-auto max-w-3xl space-y-5">
 <div><p className="text-sm text-muted-foreground">Administración</p><h1 className="font-display text-2xl font-bold sm:text-3xl">Configuración del taller</h1><p className="mt-1 text-sm text-muted-foreground">Datos que identifican al taller en el sistema y en los documentos.</p></div>
 <section className="rounded-xl border bg-card p-5"><h2 className="flex items-center gap-2 font-semibold"><Building2 className="size-5"/> Datos generales</h2><form className="mt-4 space-y-4" onSubmit={e=>{e.preventDefault();guardar.mutate();}}>
 <div className="space-y-1.5"><Label>Nombre del taller *</Label><Input value={nombre} onChange={e=>setNombre(e.target.value)} required maxLength={120}/></div>
 <div className="space-y-1.5"><Label className="flex items-center gap-2"><Phone className="size-4"/> Teléfono / WhatsApp</Label><Input value={telefono} onChange={e=>setTelefono(e.target.value)} placeholder="+54 9…"/></div>
 <div className="space-y-1.5"><Label className="flex items-center gap-2"><MapPin className="size-4"/> Dirección</Label><Input value={direccion} onChange={e=>setDireccion(e.target.value)} placeholder="Calle, número, localidad"/></div>
 <div className="rounded-lg bg-muted p-3 text-sm"><p className="flex items-center gap-2 font-medium"><Mail className="size-4"/> Cuenta administradora</p><p className="mt-1 text-muted-foreground">{taller?.email??"No disponible"} · Rol: {taller?.rol==="dueno"?"Dueño":"Mecánico"}</p></div>
 <Button type="submit" disabled={guardar.isPending}><Save className="size-4"/>{guardar.isPending?"Guardando…":"Guardar datos"}</Button>
 </form></section>
 <section className="rounded-xl border bg-card p-5"><h2 className="flex items-center gap-2 font-semibold"><ReceiptText className="size-5"/> Impuestos y descuentos</h2><p className="mt-2 text-sm text-muted-foreground">Quedará configurable por taller: activar/desactivar IVA, elegir alícuota y activar/desactivar descuentos con porcentaje y condiciones. Los valores aplicados se guardarán en cada presupuesto y orden para no modificar documentos anteriores.</p><div className="mt-3 flex items-start gap-2 rounded-lg border border-dashed p-3 text-sm"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-muted-foreground"/>Esta sección necesita agregar campos y políticas en Supabase mediante Lovable antes de habilitar los controles. No voy a guardar esas preferencias localmente porque se perderían y no serían seguras ni independientes por taller.</div></section>
 <section className="rounded-xl border bg-card p-5"><h2 className="flex items-center gap-2 font-semibold"><Percent className="size-5"/> Próximas configuraciones</h2><p className="mt-2 text-sm text-muted-foreground">Logo del taller, datos fiscales, condiciones de garantía, formato de presupuestos, empleados y permisos se conectarán al esquema de configuración ampliado.</p></section>
 </div>;
}
