
CREATE OR REPLACE FUNCTION public.get_top_delivered_products(p_exclude_id uuid DEFAULT NULL, p_limit int DEFAULT 12)
RETURNS SETOF public.products
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.*
  FROM public.products p
  WHERE p.is_active = true
    AND (p_exclude_id IS NULL OR p.id <> p_exclude_id)
    AND p.id IN (
      SELECT oi.product_id
      FROM public.order_items oi
      JOIN public.orders o ON o.id = oi.order_id
      WHERE o.status = 'delivered' AND oi.product_id IS NOT NULL
      GROUP BY oi.product_id
      ORDER BY SUM(oi.quantity) DESC
      LIMIT p_limit
    )
  ORDER BY p.updated_at DESC
  LIMIT p_limit;
$$;

GRANT EXECUTE ON FUNCTION public.get_top_delivered_products(uuid, int) TO anon, authenticated;
