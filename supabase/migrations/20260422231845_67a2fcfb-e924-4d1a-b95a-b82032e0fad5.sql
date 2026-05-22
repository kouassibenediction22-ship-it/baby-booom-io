ALTER TABLE public.bundles
  ADD COLUMN IF NOT EXISTS collage_layout text NOT NULL DEFAULT 'auto';

COMMENT ON COLUMN public.bundles.collage_layout IS 'Layout key for the bundle collage visual: auto, grid-2x2, grid-3x3, hero-left, hero-top, strip-3, strip-4, single';