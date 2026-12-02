import { createFileRoute, Link } from "@tanstack/react-router";
import { ClipboardList, Users, CalendarClock, Wallet, Package, QrCode, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "R&M Motors · Gestión para talleres mecánicos" },
      { name: "description", content: "Sistema de gestión para talleres mecánicos: órdenes, clientes, autos, turnos, caja y stock." },
      { property: "og:title", content: "R&M Motors · Gestión para talleres mecánicos" },
      { property: "og:description", content: "Órdenes, clientes, autos, turnos, caja y stock en un solo lugar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const FEATURES = [
  { icon: ClipboardList, t: "Órdenes de trabajo" },
  { icon: Users, t: "Clientes y autos" },
  { icon: CalendarClock, t: "Turnos" },
  { icon: Wallet, t: "Caja" },
  { icon: Package, t: "Stock" },
  { icon: QrCode, t: "QR por vehículo" },
];

function Index() {
  return (
    <div className="min-h-screen bg-sidebar text-sidebar-foreground">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <span className="flex items-center gap-2 font-display text-xl font-bold text-sidebar-accent-foreground">
          <Wrench className="size-5 text-sidebar-primary" /> R&M Motors
        </span>
        <Button asChild variant="ghost" className="text-sidebar-accent-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
          <Link to="/auth">Ingresar</Link>
        </Button>
      </header>
      <main className="mx-auto max-w-6xl px-4 pb-20 pt-12 sm:px-6 sm:pt-24">
        <p className="text-sm font-semibold uppercase tracking-widest text-sidebar-primary">Para talleres mecánicos</p>
        <h1 className="mt-4 max-w-3xl font-display text-4xl font-bold leading-[1.05] text-sidebar-accent-foreground sm:text-6xl">
          Gestioná tu taller sin papeles ni planillas.
        </h1>
        <p className="mt-5 max-w-xl text-lg">
          Órdenes, clientes, autos, turnos, caja y stock. Desde el celular en el box o desde la compu en la oficina.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild size="lg"><Link to="/auth">Crear cuenta gratis</Link></Button>
          <Button asChild size="lg" variant="outline" className="border-sidebar-border bg-transparent text-sidebar-accent-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
            <Link to="/auth">Ya tengo cuenta</Link>
          </Button>
        </div>
        <div className="mt-16 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.t} className="flex items-center gap-3 rounded-xl border border-sidebar-border bg-sidebar-accent p-4">
              <f.icon className="size-5 shrink-0 text-sidebar-primary" />
              <span className="text-sm font-medium text-sidebar-accent-foreground">{f.t}</span>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
