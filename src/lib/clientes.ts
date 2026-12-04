import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const vehiculosQuery = queryOptions({
  queryKey: ["vehiculos"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("vehiculos")
      .select("id, patente, marca, modelo, anio, km, cliente:clientes(id, nombre, telefono, dni_cuit)")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },
});

export const clientesSinAutoQuery = queryOptions({
  queryKey: ["clientes-sin-auto"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("clientes")
      .select("id, nombre, telefono, vehiculos(id)")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data.filter((c) => c.vehiculos.length === 0);
  },
});

export const vehiculoQuery = (id: string) =>
  queryOptions({
    queryKey: ["vehiculo", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vehiculos")
        .select("*, cliente:clientes(*), ordenes:ordenes_trabajo(id, numero, estado, descripcion, fecha_ingreso, km_ingreso, total)")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
