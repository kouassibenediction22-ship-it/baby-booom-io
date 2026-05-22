
-- 1. Make expense-attachments bucket private
UPDATE storage.buckets SET public = false WHERE id = 'expense-attachments';

-- 2. Add admin-only storage policy for expense-attachments
CREATE POLICY "Admins can manage expense attachments"
  ON storage.objects FOR ALL
  USING (bucket_id = 'expense-attachments' AND public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (bucket_id = 'expense-attachments' AND public.has_role(auth.uid(), 'admin'::public.app_role));

-- 3. Revoke direct access to purchase_price column for public roles
REVOKE SELECT (purchase_price) ON public.products FROM anon, authenticated;
