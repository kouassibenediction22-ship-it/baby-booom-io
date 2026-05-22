
-- Banners table
CREATE TABLE public.banners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  subtitle text NOT NULL DEFAULT '',
  badge text NOT NULL DEFAULT '',
  cta_text text NOT NULL DEFAULT 'DÉCOUVRIR',
  cta_link text NOT NULL DEFAULT '/categories',
  image_url text,
  bg_color_from text NOT NULL DEFAULT '#25D366',
  bg_color_to text NOT NULL DEFAULT '#075E54',
  sort_order integer DEFAULT 0,
  is_active boolean DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.banners ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Banners are public" ON public.banners FOR SELECT USING (true);
CREATE POLICY "Admins can manage banners" ON public.banners FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- Popups table
CREATE TABLE public.popups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  subtitle text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  image_url text,
  cta_text text NOT NULL DEFAULT 'Découvrir',
  cta_link text NOT NULL DEFAULT '/',
  bg_gradient text DEFAULT 'from-card to-wa-green-light/30',
  auto_dismiss_seconds integer DEFAULT 6,
  is_active boolean DEFAULT true,
  sort_order integer DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.popups ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Popups are public" ON public.popups FOR SELECT USING (true);
CREATE POLICY "Admins can manage popups" ON public.popups FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));
