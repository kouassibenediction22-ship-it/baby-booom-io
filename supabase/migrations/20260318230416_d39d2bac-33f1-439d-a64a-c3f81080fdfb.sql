-- Remove the broad user UPDATE policy and replace with a secure RPC approach
-- The permissive policy was already dropped by the failed migration above
-- Just ensure no user UPDATE policy exists (admin policy handles admin updates)
DROP POLICY IF EXISTS "Users can update own orders" ON public.orders;
DROP POLICY IF EXISTS "Users cannot change order financials" ON public.orders;

-- Create a secure function for users to update only safe fields
CREATE OR REPLACE FUNCTION public.update_own_order_notes(p_order_id uuid, p_notes text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.orders SET notes = p_notes, updated_at = now()
  WHERE id = p_order_id AND user_id = auth.uid();
END;
$$;

GRANT EXECUTE ON FUNCTION public.update_own_order_notes(uuid, text) TO authenticated;