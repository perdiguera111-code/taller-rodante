import { createFileRoute } from "@tanstack/react-router";
import { Users } from "lucide-react";
import { SeccionVacia } from "@/components/SeccionVacia";

export const Route = createFileRoute("/_authenticated/panel/clientes")({
  head: () => ({ meta: [{ title: "Clientes y Autos · R&M Motors" }] }),
  component: () => <SeccionVacia titulo="Clientes y Autos" descripcion="Acá vas a gestionar tus clientes y sus vehículos por patente." icon={Users} />,
});
