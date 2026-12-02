import type { LucideIcon } from "lucide-react";

export function SeccionVacia({ titulo, descripcion, icon: Icon }: { titulo: string; descripcion: string; icon: LucideIcon }) {
  return (
    <div>
      <h1 className="font-display text-2xl font-bold sm:text-3xl">{titulo}</h1>
      <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed bg-card px-6 py-16 text-center">
        <div className="grid size-14 place-items-center rounded-2xl bg-accent text-accent-foreground">
          <Icon className="size-6" />
        </div>
        <p className="mt-4 font-medium">Próximamente</p>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">{descripcion}</p>
      </div>
    </div>
  );
}
