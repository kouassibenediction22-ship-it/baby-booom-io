
-- Add sale price columns to products
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS original_price INTEGER,
  ADD COLUMN IF NOT EXISTS sale_price INTEGER,
  ADD COLUMN IF NOT EXISTS discount_percent INTEGER,
  ADD COLUMN IF NOT EXISTS has_variants BOOLEAN NOT NULL DEFAULT false;

-- Create product_variants table
CREATE TABLE public.product_variants (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  size TEXT,
  color TEXT,
  color_hex TEXT,
  gender TEXT,
  stock_quantity INTEGER NOT NULL DEFAULT 0,
  price_override INTEGER,
  sale_price_override INTEGER,
  sku TEXT,
  is_available BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- RLS
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Product variants are public" ON public.product_variants
  FOR SELECT TO public USING (true);

CREATE POLICY "Admins can manage product_variants" ON public.product_variants
  FOR ALL TO public USING (public.has_role(auth.uid(), 'admin'::app_role));
