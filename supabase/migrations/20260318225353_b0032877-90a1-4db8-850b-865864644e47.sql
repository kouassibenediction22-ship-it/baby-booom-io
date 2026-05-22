-- Create a secure RPC to fetch order items for a guest order (verified by lookup_token)
CREATE OR REPLACE FUNCTION public.get_guest_order_items(p_order_id uuid, p_lookup_token uuid)
RETURNS SETOF public.order_items
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT oi.* FROM public.order_items oi
  INNER JOIN public.orders o ON o.id = oi.order_id
  WHERE o.id = p_order_id
    AND o.lookup_token = p_lookup_token
    AND o.user_id IS NULL;
$$;

GRANT EXECUTE ON FUNCTION public.get_guest_order_items(uuid, uuid) TO anon;
GRANT EXECUTE ON FUNCTION public.get_guest_order_items(uuid, uuid) TO authenticated;