-- Drop the permissive anon SELECT policies since guest lookups now use the secure RPC function
DROP POLICY IF EXISTS "Guest users can view own order by token" ON public.orders;
DROP POLICY IF EXISTS "Guest users can view guest order items" ON public.order_items;

-- Revoke direct anon access; the get_guest_order RPC (SECURITY DEFINER) handles guest lookups
-- Grant execute on get_guest_order to anon so guests can still call it
GRANT EXECUTE ON FUNCTION public.get_guest_order(uuid, uuid) TO anon;
GRANT EXECUTE ON FUNCTION public.get_guest_order(uuid, uuid) TO authenticated;