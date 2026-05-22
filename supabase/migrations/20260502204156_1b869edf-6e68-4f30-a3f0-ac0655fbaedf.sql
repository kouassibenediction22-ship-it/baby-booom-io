-- 1) Drop the public_products view and purchase_price column
DROP VIEW IF EXISTS public.public_products CASCADE;
ALTER TABLE public.products DROP COLUMN IF EXISTS purchase_price;

-- 2) Lock down review-images bucket: make private, drop permissive policies
DROP POLICY IF EXISTS "Anyone can upload review images" ON storage.objects;
DROP POLICY IF EXISTS "Review images are publicly accessible" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload review images" ON storage.objects;

UPDATE storage.buckets
SET public = false,
    file_size_limit = 0,
    allowed_mime_types = ARRAY[]::text[]
WHERE id = 'review-images';

-- 3) Default reviews.images to empty array (uploads disabled)
ALTER TABLE public.reviews ALTER COLUMN images SET DEFAULT '{}'::text[];