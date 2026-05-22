
-- Restrict review-images bucket SELECT to images attached to APPROVED reviews
DROP POLICY IF EXISTS "Review images are publicly readable" ON storage.objects;

CREATE POLICY "Approved review images are publicly readable"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'review-images'
  AND EXISTS (
    SELECT 1 FROM public.reviews r
    WHERE r.is_approved = true
      AND ('https://apnumzcidpgjawioygqb.supabase.co/storage/v1/object/public/review-images/' || storage.objects.name) = ANY(r.images)
  )
);

-- Allow authenticated users to upload review images into their own folder (user_id/...)
CREATE POLICY "Users can upload their own review images"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'review-images'
  AND auth.uid() IS NOT NULL
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Allow users to delete their own review images; admins manage all
CREATE POLICY "Users can delete own review images"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'review-images'
  AND (
    (auth.uid() IS NOT NULL AND (storage.foldername(name))[1] = auth.uid()::text)
    OR public.has_role(auth.uid(), 'admin'::app_role)
  )
);

-- Admins can view all review images (for moderation of unapproved ones)
CREATE POLICY "Admins can view all review images"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'review-images'
  AND public.has_role(auth.uid(), 'admin'::app_role)
);
