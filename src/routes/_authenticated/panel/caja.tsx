import { createFileRoute } from "@tanstack/react-router";
import { Wallet } from "lucide-react";
import { SeccionVacia } from "@/components/SeccionVacia";

export const Route = createFileRoute("/_authenticated/panel/caja")({
  head: () => ({ meta: [{ title: "Caja · R&M Motors" }] }),
  component: () => <SeccionVacia titulo="Caja" descripcion="Acá vas a registrar ingresos y egresos de caja." icon={Wallet} />,
});
