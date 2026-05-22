ALTER TABLE public.product_variants
ADD COLUMN IF NOT EXISTS age TEXT;

COMMENT ON COLUMN public.product_variants.age IS 'Age option for product variants, stored separately from gender/sex.';

CREATE INDEX IF NOT EXISTS idx_product_variants_product_age
ON public.product_variants(product_id, age);

CREATE INDEX IF NOT EXISTS idx_product_variants_lookup
ON public.product_variants(product_id, image_url, size, age, gender, color);