-- 1. Fix reviews: prevent users from self-approving reviews
DROP POLICY IF EXISTS "Users can create reviews" ON public.reviews;
CREATE POLICY "Users can create reviews"
ON public.reviews FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id AND is_approved = false);

-- 2. Fix orders: restrict user UPDATE to only safe fields (notes, customer info)
DROP POLICY IF EXISTS "Users can update own orders" ON public.orders;
CREATE POLICY "Users can update own orders"
ON public.orders FOR UPDATE TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (
  auth.uid() = user_id
  AND status = (SELECT status FROM public.orders WHERE id = orders.id)
  AND total = (SELECT total FROM public.orders WHERE id = orders.id)
  AND subtotal = (SELECT subtotal FROM public.orders WHERE id = orders.id)
  AND delivery_fee = (SELECT delivery_fee FROM public.orders WHERE id = orders.id)
  AND amount_paid = (SELECT amount_paid FROM public.orders WHERE id = orders.id)
);

-- 3. Fix order_items: remove user UPDATE access entirely
DROP POLICY IF EXISTS "Users can update own order items" ON public.order_items;