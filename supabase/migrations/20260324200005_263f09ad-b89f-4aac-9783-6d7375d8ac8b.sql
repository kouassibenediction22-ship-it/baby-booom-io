
-- Fix: Change view to security_invoker = true
DROP VIEW IF EXISTS public.public_products;

-- Re-add a restricted public SELECT policy on products (needed for the view with security_invoker)
CREATE POLICY "Products are public read"
ON public.products
FOR SELECT
TO anon, authenticated
USING (is_active = true);

-- Recreate view with security_invoker = true (uses caller's permissions)
CREATE OR REPLACE VIEW public.public_products
WITH (security_invoker = true)
AS
SELECT
  id, name, description, price, original_price, sale_price, discount_percent,
  flash_sale_price, flash_sale_ends_at, stock, stock_alert_threshold, parcel_size,
  images, category_id, subcategory_id, is_active, is_featured, has_variants,
  tags, brand_name, badge_label, unit, sort_order, created_at, updated_at
FROM public.products;

GRANT SELECT ON public.public_products TO anon, authenticated;
