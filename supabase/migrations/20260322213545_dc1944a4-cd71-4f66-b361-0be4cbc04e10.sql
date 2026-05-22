-- Add tagging columns to products
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS tags text[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS flash_sale_price integer,
  ADD COLUMN IF NOT EXISTS flash_sale_ends_at timestamptz,
  ADD COLUMN IF NOT EXISTS brand_name text,
  ADD COLUMN IF NOT EXISTS badge_label text,
  ADD COLUMN IF NOT EXISTS is_featured boolean DEFAULT false;

-- Create product_sections table
CREATE TABLE IF NOT EXISTS public.product_sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  label text NOT NULL,
  icon text DEFAULT '',
  color_hex text DEFAULT '#000000',
  is_active boolean DEFAULT true,
  display_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- RLS
ALTER TABLE public.product_sections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage product_sections"
  ON public.product_sections FOR ALL
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Product sections are public"
  ON public.product_sections FOR SELECT
  USING (true);

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.product_sections;