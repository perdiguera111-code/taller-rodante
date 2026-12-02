import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Loader2, Wrench } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Ingresar · R&M Motors" },
      { name: "description", content: "Ingresá o creá la cuenta de tu taller en R&M Motors." },
      { property: "og:title", content: "Ingresar · R&M Motors" },
      { property: "og:description", content: "Ingresá o creá la cuenta de tu taller." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [cargando, setCargando] = useState(false);
  const [enviado, setEnviado] = useState(false);

  async function ingresar(e: React.FormEvent) {
    e.preventDefault();
    setCargando(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setCargando(false);
    if (error) {
      toast.error("Email o contraseña incorrectos");
      return;
    }
    navigate({ to: "/panel" });
  }

  async function registrar(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 6) {
      toast.error("La contraseña debe tener al menos 6 caracteres");
      return;
    }
    setCargando(true);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${window.location.origin}/panel` },
    });
    setCargando(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setEnviado(true);
  }

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-sidebar p-12 text-sidebar-foreground lg:flex">
        <Link to="/" className="flex items-center gap-2 font-display text-xl font-bold text-sidebar-accent-foreground">
          <Wrench className="size-5 text-sidebar-primary" /> R&M Motors
        </Link>
        <div>
          <h2 className="font-display text-4xl font-bold leading-tight text-sidebar-accent-foreground">
            Tu taller, ordenado.<br />Desde el celu o la compu.
          </h2>
          <p className="mt-4 max-w-md">Órdenes de trabajo, clientes, autos, turnos, caja y stock en un solo lugar.</p>
        </div>
        <p className="text-sm">Hecho para talleres de Argentina.</p>
      </div>
      <div className="flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm">
          <Link to="/" className="mb-8 flex items-center gap-2 font-display text-xl font-bold lg:hidden">
            <Wrench className="size-5 text-primary" /> R&M Motors
          </Link>
          {enviado ? (
            <div className="rounded-2xl border bg-card p-6 text-center">
              <h1 className="font-display text-2xl font-bold">Revisá tu email</h1>
              <p className="mt-2 text-muted-foreground">
                Te enviamos un enlace a <strong>{email}</strong> para confirmar tu cuenta. Después vas a poder configurar tu taller.
              </p>
              <Button variant="outline" className="mt-6" onClick={() => setEnviado(false)}>Volver</Button>
            </div>
          ) : (
            <Tabs defaultValue="ingresar">
              <TabsList className="mb-6 grid w-full grid-cols-2">
                <TabsTrigger value="ingresar">Ingresar</TabsTrigger>
                <TabsTrigger value="registro">Crear cuenta</TabsTrigger>
              </TabsList>
              {(["ingresar", "registro"] as const).map((modo) => (
                <TabsContent key={modo} value={modo}>
                  <h1 className="font-display text-2xl font-bold">
                    {modo === "ingresar" ? "Bienvenido de nuevo" : "Registrá tu taller"}
                  </h1>
                  <p className="mb-6 mt-1 text-sm text-muted-foreground">
                    {modo === "ingresar" ? "Ingresá con tu email y contraseña." : "Creá tu cuenta de dueño en un minuto."}
                  </p>
                  <form onSubmit={modo === "ingresar" ? ingresar : registrar} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor={`${modo}-email`}>Email</Label>
                      <Input id={`${modo}-email`} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`${modo}-pass`}>Contraseña</Label>
                      <Input id={`${modo}-pass`} type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                    </div>
                    <Button type="submit" className="w-full" size="lg" disabled={cargando}>
                      {cargando && <Loader2 className="animate-spin" />}
                      {modo === "ingresar" ? "Ingresar" : "Crear cuenta"}
                    </Button>
                  </form>
                </TabsContent>
              ))}
            </Tabs>
          )}
        </div>
      </div>
    </div>
  );
}
