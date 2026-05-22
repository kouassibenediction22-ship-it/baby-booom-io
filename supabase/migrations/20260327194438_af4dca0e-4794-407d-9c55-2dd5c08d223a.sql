
ALTER TABLE public.banners
  ADD COLUMN IF NOT EXISTS zone TEXT NOT NULL DEFAULT 'header',
  ADD COLUMN IF NOT EXISTS image_url_mobile TEXT,
  ADD COLUMN IF NOT EXISTS image_url_tablet TEXT;

COMMENT ON COLUMN public.banners.zone IS 'Banner zone: header, body, footer';
COMMENT ON COLUMN public.banners.image_url_mobile IS 'Mobile-specific banner image';
COMMENT ON COLUMN public.banners.image_url_tablet IS 'Tablet-specific banner image';
