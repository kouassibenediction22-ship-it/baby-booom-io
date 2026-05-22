
CREATE POLICY "Guests can create reviews"
ON public.reviews
FOR INSERT
TO anon
WITH CHECK (user_id IS NULL AND is_approved = false);
