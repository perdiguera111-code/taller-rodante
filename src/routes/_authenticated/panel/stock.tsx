import { createFileRoute } from "@tanstack/react-router";
import { Package } from "lucide-react";
import { SeccionVacia } from "@/components/SeccionVacia";

export const Route = createFileRoute("/_authenticated/panel/stock")({
  head: () => ({ meta: [{ title: "Stock · R&M Motors" }] }),
  component: () => <SeccionVacia titulo="Stock" descripcion="Acá vas a controlar repuestos e insumos." icon={Package} />,
});
