CREATE TYPE public.rol_taller AS ENUM ('dueno', 'mecanico');

CREATE TABLE public.talleres (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre text NOT NULL,
  telefono text,
  direccion text,
  logo_url text,
  creado_por uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.perfiles_usuarios (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  taller_id uuid NOT NULL REFERENCES public.talleres(id) ON DELETE CASCADE,
  nombre text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX perfiles_taller_idx ON public.perfiles_usuarios(taller_id);

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  taller_id uuid NOT NULL REFERENCES public.talleres(id) ON DELETE CASCADE,
  role public.rol_taller NOT NULL,
  UNIQUE (user_id, taller_id, role)
);
CREATE INDEX user_roles_taller_idx ON public.user_roles(taller_id);

CREATE OR REPLACE FUNCTION public.mi_taller_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT taller_id FROM public.perfiles_usuarios WHERE user_id = auth.uid()
$$;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _taller_id uuid, _role public.rol_taller)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND taller_id = _taller_id AND role = _role)
$$;

GRANT SELECT, UPDATE ON public.talleres TO authenticated;
GRANT ALL ON public.talleres TO service_role;
GRANT SELECT, UPDATE ON public.perfiles_usuarios TO authenticated;
GRANT ALL ON public.perfiles_usuarios TO service_role;
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;

ALTER TABLE public.talleres ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.perfiles_usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Ver mi taller" ON public.talleres FOR SELECT TO authenticated USING (id = public.mi_taller_id());
CREATE POLICY "Dueño edita taller" ON public.talleres FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), id, 'dueno')) WITH CHECK (public.has_role(auth.uid(), id, 'dueno'));
CREATE POLICY "Ver perfiles del taller" ON public.perfiles_usuarios FOR SELECT TO authenticated USING (taller_id = public.mi_taller_id());
CREATE POLICY "Editar mi perfil" ON public.perfiles_usuarios FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid() AND taller_id = public.mi_taller_id());
CREATE POLICY "Ver roles del taller" ON public.user_roles FOR SELECT TO authenticated USING (taller_id = public.mi_taller_id());

-- Alta de taller: crea taller, perfil y rol dueño en una sola operación
CREATE OR REPLACE FUNCTION public.crear_taller(_nombre text, _telefono text, _direccion text, _logo_url text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _id uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'No autenticado'; END IF;
  IF EXISTS (SELECT 1 FROM public.perfiles_usuarios WHERE user_id = auth.uid()) THEN
    RAISE EXCEPTION 'El usuario ya tiene un taller';
  END IF;
  IF coalesce(trim(_nombre), '') = '' THEN RAISE EXCEPTION 'El nombre es obligatorio'; END IF;
  INSERT INTO public.talleres (nombre, telefono, direccion, logo_url, creado_por)
  VALUES (trim(_nombre), _telefono, _direccion, _logo_url, auth.uid()) RETURNING id INTO _id;
  INSERT INTO public.perfiles_usuarios (user_id, taller_id) VALUES (auth.uid(), _id);
  INSERT INTO public.user_roles (user_id, taller_id, role) VALUES (auth.uid(), _id, 'dueno');
  RETURN _id;
END $$;
REVOKE ALL ON FUNCTION public.crear_taller(text,text,text,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.crear_taller(text,text,text,text) TO authenticated;

CREATE TABLE public.clientes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  taller_id uuid NOT NULL DEFAULT public.mi_taller_id() REFERENCES public.talleres(id) ON DELETE CASCADE,
  nombre text NOT NULL,
  telefono text, email text, dni_cuit text, direccion text, notas text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX clientes_taller_idx ON public.clientes(taller_id);

CREATE TABLE public.vehiculos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  taller_id uuid NOT NULL DEFAULT public.mi_taller_id() REFERENCES public.talleres(id) ON DELETE CASCADE,
  cliente_id uuid REFERENCES public.clientes(id) ON DELETE SET NULL,
  patente text NOT NULL,
  marca text, modelo text, anio integer, color text, km integer,
  qr_token text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (taller_id, patente)
);
CREATE INDEX vehiculos_taller_idx ON public.vehiculos(taller_id);
CREATE INDEX vehiculos_cliente_idx ON public.vehiculos(cliente_id);

CREATE TABLE public.ordenes_trabajo (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  taller_id uuid NOT NULL DEFAULT public.mi_taller_id() REFERENCES public.talleres(id) ON DELETE CASCADE,
  numero serial,
  cliente_id uuid REFERENCES public.clientes(id) ON DELETE SET NULL,
  vehiculo_id uuid REFERENCES public.vehiculos(id) ON DELETE SET NULL,
  mecanico_id uuid,
  estado text NOT NULL DEFAULT 'pendiente',
  descripcion text,
  km_ingreso integer,
  total numeric(12,2) NOT NULL DEFAULT 0,
  fecha_ingreso timestamptz NOT NULL DEFAULT now(),
  fecha_entrega timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ordenes_taller_idx ON public.ordenes_trabajo(taller_id);
CREATE INDEX ordenes_cliente_idx ON public.ordenes_trabajo(cliente_id);
CREATE INDEX ordenes_vehiculo_idx ON public.ordenes_trabajo(vehiculo_id);

CREATE TABLE public.stock_productos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  taller_id uuid NOT NULL DEFAULT public.mi_taller_id() REFERENCES public.talleres(id) ON DELETE CASCADE,
  codigo text, nombre text NOT NULL,
  cantidad numeric(12,2) NOT NULL DEFAULT 0,
  stock_minimo numeric(12,2) NOT NULL DEFAULT 0,
  precio_costo numeric(12,2) NOT NULL DEFAULT 0,
  precio_venta numeric(12,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX stock_taller_idx ON public.stock_productos(taller_id);

CREATE TABLE public.orden_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  taller_id uuid NOT NULL DEFAULT public.mi_taller_id() REFERENCES public.talleres(id) ON DELETE CASCADE,
  orden_id uuid NOT NULL REFERENCES public.ordenes_trabajo(id) ON DELETE CASCADE,
  producto_id uuid REFERENCES public.stock_productos(id) ON DELETE SET NULL,
  tipo text NOT NULL DEFAULT 'repuesto',
  descripcion text NOT NULL,
  cantidad numeric(12,2) NOT NULL DEFAULT 1,
  precio_unitario numeric(12,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX items_taller_idx ON public.orden_items(taller_id);
CREATE INDEX items_orden_idx ON public.orden_items(orden_id);
CREATE INDEX items_producto_idx ON public.orden_items(producto_id);

CREATE TABLE public.movimientos_caja (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  taller_id uuid NOT NULL DEFAULT public.mi_taller_id() REFERENCES public.talleres(id) ON DELETE CASCADE,
  tipo text NOT NULL,
  concepto text NOT NULL,
  monto numeric(12,2) NOT NULL,
  medio_pago text,
  orden_id uuid REFERENCES public.ordenes_trabajo(id) ON DELETE SET NULL,
  usuario_id uuid DEFAULT auth.uid(),
  fecha timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX caja_taller_idx ON public.movimientos_caja(taller_id);
CREATE INDEX caja_orden_idx ON public.movimientos_caja(orden_id);

CREATE TABLE public.turnos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  taller_id uuid NOT NULL DEFAULT public.mi_taller_id() REFERENCES public.talleres(id) ON DELETE CASCADE,
  cliente_id uuid REFERENCES public.clientes(id) ON DELETE SET NULL,
  vehiculo_id uuid REFERENCES public.vehiculos(id) ON DELETE SET NULL,
  fecha_hora timestamptz NOT NULL,
  motivo text,
  estado text NOT NULL DEFAULT 'pendiente',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX turnos_taller_idx ON public.turnos(taller_id);
CREATE INDEX turnos_cliente_idx ON public.turnos(cliente_id);
CREATE INDEX turnos_vehiculo_idx ON public.turnos(vehiculo_id);

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['clientes','vehiculos','ordenes_trabajo','orden_items','stock_productos','movimientos_caja','turnos'] LOOP
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY "Taller ve sus datos" ON public.%I FOR SELECT TO authenticated USING (taller_id = public.mi_taller_id())', t);
    EXECUTE format('CREATE POLICY "Taller crea sus datos" ON public.%I FOR INSERT TO authenticated WITH CHECK (taller_id = public.mi_taller_id())', t);
    EXECUTE format('CREATE POLICY "Taller edita sus datos" ON public.%I FOR UPDATE TO authenticated USING (taller_id = public.mi_taller_id()) WITH CHECK (taller_id = public.mi_taller_id())', t);
    EXECUTE format('CREATE POLICY "Taller borra sus datos" ON public.%I FOR DELETE TO authenticated USING (taller_id = public.mi_taller_id())', t);
  END LOOP;
END $$;
GRANT USAGE, SELECT ON SEQUENCE public.ordenes_trabajo_numero_seq TO authenticated;

-- Logos: carpeta por usuario
CREATE POLICY "Logos públicos" ON storage.objects FOR SELECT USING (bucket_id = 'logos');
CREATE POLICY "Subir mi logo" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'logos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Editar mi logo" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'logos' AND (storage.foldername(name))[1] = auth.uid()::text);