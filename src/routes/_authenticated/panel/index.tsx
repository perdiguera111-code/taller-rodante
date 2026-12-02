import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { miTallerQuery } from "@/lib/taller";
import { SECCIONES } from "@/lib/secciones";

export const Route = createFileRoute("/_authenticated/panel/")({
  head: () => ({ meta: [{ title: "Inicio · R&M Motors" }] }),
  component: Inicio,
});

function Inicio() {
  const { data: taller } = useSuspenseQuery(miTallerQuery);
  return (
    <div>
      <p className="text-sm text-muted-foreground">¡Hola!</p>
      <h1 className="font-display text-2xl font-bold sm:text-3xl">Bienvenido a {taller?.nombre}</h1>
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
        {SECCIONES.slice(1).map((s) => (
          <Link key={s.to} to={s.to} className="group rounded-2xl border bg-card p-4 transition hover:border-primary hover:shadow-md sm:p-5">
            <div className="grid size-10 place-items-center rounded-xl bg-accent text-accent-foreground group-hover:bg-primary group-hover:text-primary-foreground">
              <s.icon className="size-5" />
            </div>
            <p className="mt-3 font-semibold">{s.label}</p>
            <p className="text-xs text-muted-foreground">Próximamente</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
