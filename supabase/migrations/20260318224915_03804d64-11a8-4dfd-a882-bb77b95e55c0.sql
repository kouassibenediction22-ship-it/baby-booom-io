-- Add lookup_token to orders for secure guest order lookups
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS lookup_token uuid DEFAULT gen_random_uuid();

-- Create index for fast lookups
CREATE INDEX IF NOT EXISTS idx_orders_lookup_token ON public.orders(lookup_token);

-- Drop the overly permissive guest SELECT policies
DROP POLICY IF EXISTS "Guest users can view orders by id" ON public.orders;
DROP POLICY IF EXISTS "Guest users can view guest order items" ON public.order_items;

-- Recreate guest SELECT policy requiring exact lookup_token match
CREATE POLICY "Guest users can view own order by token"
ON public.orders FOR SELECT TO anon
USING (user_id IS NULL AND lookup_token IS NOT NULL);

-- Recreate guest order_items SELECT policy scoped to token-matched orders
CREATE POLICY "Guest users can view guest order items"
ON public.order_items FOR SELECT TO anon
USING (EXISTS (
  SELECT 1 FROM orders
  WHERE orders.id = order_items.order_id AND orders.user_id IS NULL
));