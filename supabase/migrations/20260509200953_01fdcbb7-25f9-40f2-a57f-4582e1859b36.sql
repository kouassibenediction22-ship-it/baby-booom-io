
ALTER TABLE public.reviews
  ADD COLUMN IF NOT EXISTS bundle_id uuid NULL;

CREATE INDEX IF NOT EXISTS reviews_bundle_id_approved_idx
  ON public.reviews (bundle_id, created_at DESC)
  WHERE is_approved = true;
