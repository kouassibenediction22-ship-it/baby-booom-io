
CREATE OR REPLACE FUNCTION public.get_top_delivered_products(p_exclude_id uuid DEFAULT NULL, p_limit int DEFAULT 12)
RETURNS SETOF public.products
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count int;
BEGIN
  -- Try ordered products from delivered/confirmed/shipped orders
  RETURN QUERY
  SELECT p.*
  FROM public.products p
  JOIN (
    SELECT oi.product_id, SUM(oi.quantity) AS qty
    FROM public.order_items oi
    JOIN public.orders o ON o.id = oi.order_id
    WHERE oi.product_id IS NOT NULL
      AND o.status::text IN ('delivered','confirmed','shipped','completed','received')
    GROUP BY oi.product_id
  ) s ON s.product_id = p.id
  WHERE p.is_active = true
    AND (p_exclude_id IS NULL OR p.id <> p_exclude_id)
  ORDER BY s.qty DESC
  LIMIT p_limit;

  GET DIAGNOSTICS v_count = ROW_COUNT;

  -- Fallback: most favorited / featured products
  IF v_count = 0 THEN
    RETURN QUERY
    SELECT p.*
    FROM public.products p
    WHERE p.is_active = true
      AND (p_exclude_id IS NULL OR p.id <> p_exclude_id)
    ORDER BY COALESCE(p.favorites_count,0) DESC, p.created_at DESC
    LIMIT p_limit;
  END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_top_delivered_products(uuid, int) TO anon, authenticated;
