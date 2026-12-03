import { createFileRoute, notFound } from "@tanstack/react-router";
import { MapPin, MessageCircle, Wrench } from "lucide-react";
import { getHistorialPublico } from "@/lib/historial.functions";
import { linkWhatsApp } from "@/lib/whatsapp";

export const Route = createFileRoute("/historial/$token")({
  loader: async ({ params }) => {
    const h = await getHistorialPublico({ data: { token: params.token } }).catch(() => null);
    if (!h) throw notFound();
    return h;
  },
  head: ({ loaderData }) => {
    const t = loaderData ? `${loaderData.vehiculo.patente} · Historial en ${loaderData.taller.nombre}` : "Historial del vehículo · R&M Motors";
    const d = "Historial de servicio del vehículo en el taller.";
    return { meta: [{ title: t }, { name: "description", content: d }, { property: "og:title", content: t }, { property: "og:description", content: d }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] };
  },
  component: Historial,
  errorComponent: () => <Mensaje texto="No se pudo cargar el historial. Probá de nuevo en un rato." />,
  notFoundComponent: () => <Mensaje texto="Este código QR no corresponde a ningún vehículo." />,
});

const ESTADOS: Record<string, string> = { pendiente: "Pendiente", en_proceso: "En proceso", terminado: "Terminado", entregado: "Entregado" };

function Mensaje({ texto }: { texto: string }) {
  return <div className="grid min-h-screen place-items-center p-6 text-center text-muted-foreground">{texto}</div>;
}

function Historial() {
  const { taller, vehiculo, trabajos } = Route.useLoaderData();
  const wa = linkWhatsApp(taller.telefono, `Hola, te escribo por mi vehículo patente ${vehiculo.patente}.`);
  const lista = [...trabajos].sort((a, b) => b.fecha.localeCompare(a.fecha));
  return (
    <div className="min-h-screen bg-background">
      <header className="bg-sidebar text-sidebar-foreground">
        <div className="mx-auto max-w-2xl space-y-4 px-5 py-6">
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
            {taller.logoUrl ? <img src={taller.logoUrl} alt={`Logo de ${taller.nombre}`} className="size-14 rounded-xl object-cover" /> : <div className="grid size-14 place-items-center rounded-xl bg-sidebar-primary text-sidebar-primary-foreground"><Wrench className="size-6" /></div>}
            <div className="min-w-0">
              <h1 className="truncate font-display text-xl font-bold text-sidebar-accent-foreground">{taller.nombre}</h1>
              {taller.direccion && <p className="flex items-center gap-1 truncate text-sm"><MapPin className="size-3.5 shrink-0" />{taller.direccion}</p>}
            </div>
          </div>
          {wa && <a href={wa} target="_blank" rel="noreferrer" className="flex h-12 items-center justify-center gap-2 rounded-xl bg-[#25D366] font-semibold text-white"><MessageCircle className="size-5" /> Escribir por WhatsApp</a>}
        </div>
      </header>
      <main className="mx-auto max-w-2xl space-y-5 px-5 py-6">
        <section className="rounded-xl border bg-card p-5">
          <span className="inline-block rounded-md border-2 border-foreground px-3 py-1 font-mono text-2xl font-bold tracking-widest">{vehiculo.patente}</span>
          <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[["Marca", vehiculo.marca], ["Modelo", vehiculo.modelo], ["Año", vehiculo.anio], ["Kilometraje", vehiculo.km != null ? `${vehiculo.km.toLocaleString("es-AR")} km` : null]].map(([l, val]) => (
              <div key={String(l)} className="min-w-0"><dt className="text-xs text-muted-foreground">{l}</dt><dd className="truncate font-medium">{val ?? "—"}</dd></div>
            ))}
          </dl>
        </section>
        <section>
          <h2 className="mb-3 font-display text-lg font-bold">Trabajos realizados</h2>
          {lista.length === 0 ? (
            <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">Todavía no hay trabajos registrados.</p>
          ) : (
            <ol className="relative space-y-4 border-l-2 border-primary/30 pl-5">
              {lista.map((t) => (
                <li key={t.numero} className="relative rounded-xl border bg-card p-4">
                  <span className="absolute -left-[29px] top-5 size-3 rounded-full bg-primary" />
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                    <p className="font-semibold">{new Date(t.fecha).toLocaleDateString("es-AR")}{t.km != null && <span className="font-normal text-muted-foreground"> · {t.km.toLocaleString("es-AR")} km</span>}</p>
                    <span className="shrink-0 self-start rounded-full bg-accent px-2.5 py-0.5 text-xs font-medium text-accent-foreground">{ESTADOS[t.estado] ?? t.estado}</span>
                  </div>
                  {t.descripcion && <p className="mt-1 text-sm">{t.descripcion}</p>}
                  {t.items.length > 0 && <ul className="mt-2 list-disc pl-5 text-sm text-muted-foreground">{t.items.map((i, k) => <li key={k}>{i}</li>)}</ul>}
                </li>
              ))}
            </ol>
          )}
        </section>
        <p className="text-center text-xs text-muted-foreground">Gestionado con R&M Motors</p>
      </main>
    </div>
  );
}
