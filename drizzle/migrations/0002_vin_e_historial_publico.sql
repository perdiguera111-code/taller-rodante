ALTER TABLE public.vehiculos ADD COLUMN vin text;

CREATE OR REPLACE FUNCTION public.historial_publico(_token text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'taller', jsonb_build_object('nombre', t.nombre, 'telefono', t.telefono, 'direccion', t.direccion, 'logo_path', t.logo_url),
    'vehiculo', jsonb_build_object('patente', v.patente, 'marca', v.marca, 'modelo', v.modelo, 'anio', v.anio, 'km', v.km),
    'trabajos', coalesce((
      SELECT jsonb_agg(jsonb_build_object(
        'numero', o.numero, 'fecha', o.fecha_ingreso, 'fecha_entrega', o.fecha_entrega,
        'estado', o.estado, 'descripcion', o.descripcion, 'km', o.km_ingreso,
        'items', coalesce((SELECT jsonb_agg(i.descripcion ORDER BY i.created_at) FROM public.orden_items i WHERE i.orden_id = o.id), '[]'::jsonb)
      ) ORDER BY o.fecha_ingreso DESC)
      FROM public.ordenes_trabajo o WHERE o.vehiculo_id = v.id
    ), '[]'::jsonb)
  )
  FROM public.vehiculos v JOIN public.talleres t ON t.id = v.taller_id
  WHERE v.qr_token = _token AND length(_token) >= 16
$$;
REVOKE ALL ON FUNCTION public.historial_publico(text) FROM public;
GRANT EXECUTE ON FUNCTION public.historial_publico(text) TO anon, authenticated, service_role;