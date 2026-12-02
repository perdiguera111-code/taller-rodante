import { createFileRoute } from "@tanstack/react-router";
import { Settings } from "lucide-react";
import { SeccionVacia } from "@/components/SeccionVacia";

export const Route = createFileRoute("/_authenticated/panel/configuracion")({
  head: () => ({ meta: [{ title: "Configuración del Taller · R&M Motors" }] }),
  component: () => <SeccionVacia titulo="Configuración del Taller" descripcion="Acá vas a editar los datos de tu taller y sumar mecánicos." icon={Settings} />,
});
