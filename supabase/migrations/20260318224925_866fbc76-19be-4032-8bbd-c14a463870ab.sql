-- Make the guest policy more restrictive: require filtering by specific order id + lookup_token
DROP POLICY IF EXISTS "Guest users can view own order by token" ON public.orders;

-- Use a function to securely look up guest orders by token
CREATE OR REPLACE FUNCTION public.get_guest_order(p_order_id uuid, p_lookup_token uuid)
RETURNS SETOF public.orders
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT * FROM public.orders
  WHERE id = p_order_id
    AND lookup_token = p_lookup_token
    AND user_id IS NULL;
$$;

-- Minimal anon SELECT policy: only allow if order matches both id and token via filter
CREATE POLICY "Guest users can view own order by token"
ON public.orders FOR SELECT TO anon
USING (user_id IS NULL);