DROP POLICY IF EXISTS "Anyone can view media" ON storage.objects;
CREATE POLICY "Users read own media" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'media' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);