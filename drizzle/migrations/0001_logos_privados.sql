DROP POLICY "Logos públicos" ON storage.objects;
CREATE POLICY "Ver logo de mi taller" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'logos' AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR (storage.foldername(name))[1] IN (SELECT creado_por::text FROM public.talleres WHERE id = public.mi_taller_id())
  ));