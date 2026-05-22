
-- Allow users to update their own orders (for modifications before delivery)
CREATE POLICY "Users can update own orders"
ON public.orders
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Allow users to update their own order items
CREATE POLICY "Users can update own order items"
ON public.order_items
FOR UPDATE
TO authenticated
USING (EXISTS (SELECT 1 FROM orders WHERE orders.id = order_items.order_id AND orders.user_id = auth.uid()));

-- Allow users to delete their own order items
CREATE POLICY "Users can delete own order items"
ON public.order_items
FOR DELETE
TO authenticated
USING (EXISTS (SELECT 1 FROM orders WHERE orders.id = order_items.order_id AND orders.user_id = auth.uid()));

-- Allow admins to manage all order items
CREATE POLICY "Admins can manage all order items"
ON public.order_items
FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));
