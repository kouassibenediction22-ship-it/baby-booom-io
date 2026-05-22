-- Allow guest (anonymous) users to insert orders with null user_id
CREATE POLICY "Guest users can create orders"
ON public.orders FOR INSERT
TO anon
WITH CHECK (user_id IS NULL);

-- Allow guest users to insert order items for orders with null user_id
CREATE POLICY "Guest users can insert order items"
ON public.order_items FOR INSERT
TO anon
WITH CHECK (EXISTS (
  SELECT 1 FROM orders WHERE orders.id = order_items.order_id AND orders.user_id IS NULL
));

-- Allow guest users to read their own orders by id (used with localStorage tracking)
CREATE POLICY "Guest users can view orders by id"
ON public.orders FOR SELECT
TO anon
USING (user_id IS NULL);

-- Allow guest users to view order items for guest orders
CREATE POLICY "Guest users can view guest order items"
ON public.order_items FOR SELECT
TO anon
USING (EXISTS (
  SELECT 1 FROM orders WHERE orders.id = order_items.order_id AND orders.user_id IS NULL
));