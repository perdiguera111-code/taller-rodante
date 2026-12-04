import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { ArrowLeft, ClipboardList, ExternalLink, MessageCircle, Printer } from "lucide-react";
import { vehiculoQuery } from "@/lib/clientes";
import { miTallerQuery } from "@/lib/taller";
import { linkWhatsApp } from "@/lib/whatsapp";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/panel/vehiculos/$id")({
  head: () => ({ meta: [{ title: "Ficha del vehículo · R&M Motors" }] }),
  loader: async ({ context, params }) => {
    const v = await context.queryClient.ensureQueryData(vehiculoQuery(params.id));
    if (!v) throw notFound();
  },
  component: FichaVehiculo,
  errorComponent: ({ error }) => <p className="text-destructive">{error instanceof Error ? error.message : "Error al cargar"}</p>,
  notFoundComponent: () => (
    <div className="space-y-3"><p>No encontramos ese vehículo.</p><Link to="/panel/clientes" className="text-primary underline">Volver a Clientes y Autos</Link></div>
  ),
});

const ESTADOS: Record<string, string> = {
  pendiente: "Pendiente",
  en_proceso: "En reparación",
  esperando_repuestos: "Esperando repuestos",
  listo_para_retirar: "Listo para retirar",
  terminado: "Terminado",
  entregado: "Entregado",
  "en reparación": "En reparación",
  "esperando repuestos": "Esperando repuestos",
  "listo para retirar": "Listo para retirar",
};

function FichaVehiculo() {
  const { id } = Route.useParams();
  const { data: v } = useSuspenseQuery(vehiculoQuery(id));
  const { data: taller } = useSuspenseQuery(miTallerQuery);
  if (!v) return null;
  const url = `${typeof window !== "undefined" ? window.location.origin : ""}/historial/${v.qr_token}`;
  const wa = linkWhatsApp(v.cliente?.telefono);
  const ordenes = [...(v.ordenes ?? [])].sort((a, b) => b.fecha_ingreso.localeCompare(a.fecha_ingreso));
  const dato = (l: string, val: string | number | null | undefined) => (
    <div className="min-w-0"><dt className="text-xs text-muted-foreground">{l}</dt><dd className="truncate font-medium">{val ?? "—"}</dd></div>
  );

  return (
    <div className="space-y-5">
      <Link to="/panel/clientes" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground no-print"><ArrowLeft className="size-4" /> Clientes y Autos</Link>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5 no-print">
          <section className="rounded-xl border bg-card p-5">
            <span className="inline-block rounded-md border-2 border-foreground px-3 py-1 font-mono text-2xl font-bold tracking-widest">{v.patente}</span>
            <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
              {dato("Marca", v.marca)}{dato("Modelo", v.modelo)}{dato("Año", v.anio)}
              {dato("Kilometraje", v.km != null ? `${v.km.toLocaleString("es-AR")} km` : null)}{dato("Color", v.color)}{dato("Chasis / VIN", v.vin)}
            </dl>
          </section>
          {v.cliente && (
            <section className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border bg-card p-5">
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">Dueño</p>
                <p className="truncate font-semibold">{v.cliente.nombre}</p>
                <p className="truncate text-sm text-muted-foreground">{[v.cliente.telefono, v.cliente.dni_cuit].filter(Boolean).join(" · ")}</p>
                {v.cliente.notas && <p className="mt-1 text-sm">{v.cliente.notas}</p>}
              </div>
              {wa && <a href={wa} target="_blank" rel="noreferrer" className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-[#25D366] px-4 font-medium text-white"><MessageCircle className="size-5" /><span className="hidden sm:inline">WhatsApp</span></a>}
            </section>
          )}
          <section className="rounded-xl border bg-card p-5">
            <h2 className="mb-3 flex items-center gap-2 font-semibold"><ClipboardList className="size-4" /> Historial de órdenes</h2>
            {ordenes.length === 0 ? (
              <p className="text-sm text-muted-foreground">Todavía no hay órdenes de trabajo para este vehículo.</p>
            ) : (
              <ul className="divide-y">
                {ordenes.map((o) => (
                  <li key={o.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-3">
                    <div className="min-w-0"><p className="font-medium">#{o.numero} · {new Date(o.fecha_ingreso).toLocaleDateString("es-AR")}</p><p className="truncate text-sm text-muted-foreground">{o.descripcion ?? "Sin descripción"}</p></div>
                    <span className="shrink-0 self-start rounded-full bg-accent px-2.5 py-0.5 text-xs font-medium text-accent-foreground">{ESTADOS[o.estado] ?? o.estado}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="space-y-3">
          <div className="oblea mx-auto w-[300px] rounded-2xl border-2 border-foreground bg-white p-5 text-center text-black">
            <div className="flex items-center justify-center gap-2">
              {taller?.logoUrl && <img src={taller.logoUrl} alt="" className="size-10 rounded-md object-cover" />}
              <p className="font-display text-lg font-bold leading-tight">{taller?.nombre}</p>
            </div>
            <div className="my-4 flex justify-center"><QRCodeSVG value={url} size={200} level="M" marginSize={1} /></div>
            <p className="font-mono text-2xl font-bold tracking-widest">{v.patente}</p>
            <p className="mt-1 text-xs">Escaneá para ver el historial de servicio</p>
          </div>
          <div className="no-print mx-auto grid w-[300px] gap-2">
            <Button size="lg" onClick={() => window.print()}><Printer className="size-4" /> Imprimir / Descargar Oblea QR</Button>
            <Button variant="outline" asChild><a href={url} target="_blank" rel="noreferrer"><ExternalLink className="size-4" /> Ver portal público</a></Button>
            <p className="text-center text-xs text-muted-foreground">Para descargarla, elegí “Guardar como PDF” al imprimir.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
