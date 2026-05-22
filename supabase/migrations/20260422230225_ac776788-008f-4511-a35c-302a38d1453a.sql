-- Bundles (Trousseaux composés de plusieurs produits)
CREATE TABLE public.bundles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT DEFAULT '',
  cover_image TEXT,
  price INTEGER NOT NULL DEFAULT 0,                -- Prix fixe défini par l'admin (FCFA)
  original_price INTEGER,                          -- Somme calculée des produits (référence/affichage barré)
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_customizable BOOLEAN NOT NULL DEFAULT false,  -- Si true: client peut ajouter d'autres produits avant achat
  sort_order INTEGER DEFAULT 0,
  tags TEXT[] DEFAULT '{}'::text[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_bundles_active ON public.bundles(is_active);
CREATE INDEX idx_bundles_slug ON public.bundles(slug);

-- Items composing a bundle
CREATE TABLE public.bundle_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  bundle_id UUID NOT NULL REFERENCES public.bundles(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variant_id UUID REFERENCES public.product_variants(id) ON DELETE SET NULL,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_required BOOLEAN NOT NULL DEFAULT true,        -- Si false: client peut décocher pour personnaliser
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_bundle_items_bundle ON public.bundle_items(bundle_id);
CREATE INDEX idx_bundle_items_product ON public.bundle_items(product_id);

-- RLS
ALTER TABLE public.bundles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bundle_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Bundles are public read"
  ON public.bundles FOR SELECT
  USING (is_active = true);

CREATE POLICY "Admins can manage bundles"
  ON public.bundles FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Bundle items are public read"
  ON public.bundle_items FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.bundles b
    WHERE b.id = bundle_items.bundle_id AND b.is_active = true
  ));

CREATE POLICY "Admins can manage bundle items"
  ON public.bundle_items FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Updated_at trigger on bundles
CREATE TRIGGER update_bundles_updated_at
  BEFORE UPDATE ON public.bundles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();