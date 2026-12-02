import { createFileRoute } from "@tanstack/react-router";
import { CalendarClock } from "lucide-react";
import { SeccionVacia } from "@/components/SeccionVacia";

export const Route = createFileRoute("/_authenticated/panel/turnos")({
  head: () => ({ meta: [{ title: "Turnos · R&M Motors" }] }),
  component: () => <SeccionVacia titulo="Turnos" descripcion="Acá vas a agendar los turnos del taller." icon={CalendarClock} />,
});
