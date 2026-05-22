-- Add images column to reviews
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS images text[] DEFAULT '{}'::text[];

-- Create public bucket for review images
INSERT INTO storage.buckets (id, name, public)
VALUES ('review-images', 'review-images', true)
ON CONFLICT (id) DO NOTHING;

-- Public read policy
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Review images are publicly readable') THEN
    CREATE POLICY "Review images are publicly readable"
      ON storage.objects FOR SELECT
      USING (bucket_id = 'review-images');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Anyone can upload review images') THEN
    CREATE POLICY "Anyone can upload review images"
      ON storage.objects FOR INSERT
      WITH CHECK (bucket_id = 'review-images');
  END IF;
END $$;