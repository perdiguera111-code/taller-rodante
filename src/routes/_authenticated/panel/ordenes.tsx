import { createFileRoute } from "@tanstack/react-router";
import { ClipboardList } from "lucide-react";
import { SeccionVacia } from "@/components/SeccionVacia";

export const Route = createFileRoute("/_authenticated/panel/ordenes")({
  head: () => ({ meta: [{ title: "Órdenes de Trabajo · R&M Motors" }] }),
  component: () => <SeccionVacia titulo="Órdenes de Trabajo" descripcion="Acá vas a cargar y seguir las órdenes de trabajo de cada auto." icon={ClipboardList} />,
});
