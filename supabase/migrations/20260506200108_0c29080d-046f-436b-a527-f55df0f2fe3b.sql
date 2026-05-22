
-- Categories for trousseaux (bundles) page
CREATE TABLE IF NOT EXISTS public.bundle_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.bundle_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Bundle categories are public"
  ON public.bundle_categories FOR SELECT
  USING (true);

CREATE POLICY "Admins manage bundle categories"
  ON public.bundle_categories FOR ALL
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER trg_bundle_categories_updated_at
  BEFORE UPDATE ON public.bundle_categories
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.bundles
  ADD COLUMN IF NOT EXISTS bundle_category_id uuid REFERENCES public.bundle_categories(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_bundles_bundle_category_id ON public.bundles(bundle_category_id);

-- Seed default categories (idempotent)
INSERT INTO public.bundle_categories (name, slug, sort_order) VALUES
  ('Trousseau Vêtements', 'vetements', 1),
  ('Trousseau Bain', 'bain', 2),
  ('Trousseau Repas', 'repas', 3),
  ('Trousseau Soin & Hygiène', 'soin-hygiene', 4),
  ('Trousseau Literie', 'literie', 5),
  ('Trousseau Sortie', 'sortie', 6),
  ('Trousseau Maternité', 'maternite', 7)
ON CONFLICT (slug) DO NOTHING;
