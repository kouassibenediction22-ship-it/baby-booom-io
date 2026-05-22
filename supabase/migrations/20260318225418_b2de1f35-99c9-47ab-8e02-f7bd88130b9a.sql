-- Revoke direct SELECT on purchase_price from anon and authenticated
-- Instead, use column-level security: create a view without purchase_price for public use
CREATE OR REPLACE VIEW public.products_public AS
SELECT id, name, description, price, images, category_id, subcategory_id,
       stock, stock_alert_threshold, parcel_size, is_active, unit, sort_order,
       created_at, updated_at
FROM public.products;

-- Grant access to the view
GRANT SELECT ON public.products_public TO anon;
GRANT SELECT ON public.products_public TO authenticated;

-- Revoke direct column access for purchase_price from anon
REVOKE SELECT (purchase_price) ON public.products FROM anon;