
-- Drop the public SELECT policy on products table
DROP POLICY IF EXISTS "Products are public" ON public.products;

-- Create a secure view excluding purchase_price
CREATE OR REPLACE VIEW public.public_products
WITH (security_invoker = false)
AS
SELECT
  id, name, description, price, original_price, sale_price, discount_percent,
  flash_sale_price, flash_sale_ends_at, stock, stock_alert_threshold, parcel_size,
  images, category_id, subcategory_id, is_active, is_featured, has_variants,
  tags, brand_name, badge_label, unit, sort_order, created_at, updated_at
FROM public.products;

-- Grant SELECT on the view to anon and authenticated roles
GRANT SELECT ON public.public_products TO anon, authenticated;
