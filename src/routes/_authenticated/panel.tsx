import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { LogOut, Menu, MoreHorizontal, PanelLeftClose, PanelLeftOpen, Wrench, Phone, MapPin } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { miTallerQuery } from "@/lib/taller";
import { SECCIONES } from "@/lib/secciones";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/panel")({
  head: () => ({ meta: [{ title: "Panel · R&M Motors" }] }),
  beforeLoad: async ({ context }) => {
    const taller = await context.queryClient.ensureQueryData(miTallerQuery);
    if (!taller) throw redirect({ to: "/configurar" });
  },
  component: PanelLayout,
});

function Logo({ url, nombre, className }: { url: string | null; nombre: string; className?: string }) {
  return url ? (
    <img src={url} alt={`Logo de ${nombre}`} className={cn("rounded-lg object-cover", className)} />
  ) : (
    <div className={cn("grid place-items-center rounded-lg bg-primary font-display font-bold text-primary-foreground", className)}>
      {nombre.slice(0, 1).toUpperCase()}
    </div>
  );
}

function PanelLayout() {
  const { data: taller } = useSuspenseQuery(miTallerQuery);
  const [colapsado, setColapsado] = useState(false);
  const [masAbierto, setMasAbierto] = useState(false);
  const qc = useQueryClient();
  const navigate = useNavigate();
  if (!taller) return null;

  async function salir() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const linkCls = "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground";

  return (
    <div className="min-h-screen bg-background md:flex">
      {/* Menú lateral (computadora) */}
      <aside className={cn("sticky top-0 hidden h-screen shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-all md:flex", colapsado ? "w-[72px]" : "w-64")}>
        <div className="flex h-16 items-center gap-2 px-4 font-display text-lg font-bold text-sidebar-accent-foreground">
          <Wrench className="size-5 shrink-0 text-sidebar-primary" />
          {!colapsado && <span className="truncate">R&M Motors</span>}
        </div>
        <nav className="flex-1 space-y-1 px-3">
          {SECCIONES.map((s) => (
            <Link key={s.to} to={s.to} activeOptions={{ exact: true }} title={s.label}
              className={linkCls}
              activeProps={{ className: "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary hover:text-sidebar-primary-foreground" }}>
              <s.icon className="size-5 shrink-0" />
              {!colapsado && <span className="truncate">{s.label}</span>}
            </Link>
          ))}
        </nav>
        <div className="space-y-1 border-t border-sidebar-border p-3">
          <button onClick={() => setColapsado((v) => !v)} className={cn(linkCls, "w-full")} aria-label={colapsado ? "Expandir menú" : "Colapsar menú"}>
            {colapsado ? <PanelLeftOpen className="size-5 shrink-0" /> : <PanelLeftClose className="size-5 shrink-0" />}
            {!colapsado && "Colapsar"}
          </button>
          <button onClick={salir} className={cn(linkCls, "w-full")} title="Cerrar sesión">
            <LogOut className="size-5 shrink-0" />
            {!colapsado && "Cerrar sesión"}
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1 pb-20 md:pb-0">
        {/* Encabezado con datos del taller */}
        <header className="sticky top-0 z-20 border-b bg-card/90 backdrop-blur">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <Logo url={taller.logoUrl} nombre={taller.nombre} className="size-10 shrink-0 text-lg" />
              <div className="min-w-0">
                <p className="truncate font-display font-bold leading-tight">{taller.nombre}</p>
                <div className="flex min-w-0 flex-wrap gap-x-3 text-xs text-muted-foreground">
                  {taller.telefono && <span className="flex items-center gap-1"><Phone className="size-3" />{taller.telefono}</span>}
                  {taller.direccion && <span className="hidden items-center gap-1 truncate sm:flex"><MapPin className="size-3" />{taller.direccion}</span>}
                </div>
              </div>
            </div>
            <span className="shrink-0 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground">
              {taller.rol === "mecanico" ? "Mecánico" : "Dueño"}
            </span>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          <Outlet />
        </main>
      </div>

      {/* Menú inferior (celular) */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-card md:hidden">
        {SECCIONES.slice(0, 4).map((s) => (
          <Link key={s.to} to={s.to} activeOptions={{ exact: true }}
            className="flex flex-col items-center gap-1 py-2 text-[11px] font-medium text-muted-foreground"
            activeProps={{ className: "text-primary" }}>
            <s.icon className="size-5" />
            {"corto" in s ? s.corto : s.label}
          </Link>
        ))}
        <button onClick={() => setMasAbierto(true)} className="flex flex-col items-center gap-1 py-2 text-[11px] font-medium text-muted-foreground">
          <MoreHorizontal className="size-5" /> Más
        </button>
      </nav>
      <Sheet open={masAbierto} onOpenChange={setMasAbierto}>
        <SheetContent side="bottom" className="rounded-t-2xl">
          <SheetHeader><SheetTitle className="flex items-center gap-2"><Menu className="size-4" /> Más secciones</SheetTitle></SheetHeader>
          <div className="grid gap-1 px-4 pb-6">
            {SECCIONES.slice(4).map((s) => (
              <Link key={s.to} to={s.to} onClick={() => setMasAbierto(false)}
                className="flex items-center gap-3 rounded-lg px-3 py-3 font-medium hover:bg-muted"
                activeProps={{ className: "bg-accent text-accent-foreground" }}>
                <s.icon className="size-5" /> {s.label}
              </Link>
            ))}
            <button onClick={salir} className="flex items-center gap-3 rounded-lg px-3 py-3 font-medium text-destructive hover:bg-muted">
              <LogOut className="size-5" /> Cerrar sesión
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
