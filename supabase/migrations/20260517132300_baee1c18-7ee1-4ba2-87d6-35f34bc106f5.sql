ALTER TABLE public.delivery_fees
ADD COLUMN IF NOT EXISTS very_large_parcel_fee integer NOT NULL DEFAULT 2500,
ADD COLUMN IF NOT EXISTS commune text,
ADD COLUMN IF NOT EXISTS administrative_region text,
ADD COLUMN IF NOT EXISTS location_type text NOT NULL DEFAULT 'quartier',
ADD COLUMN IF NOT EXISTS search_terms text,
ADD COLUMN IF NOT EXISTS show_in_admin boolean NOT NULL DEFAULT true,
ADD COLUMN IF NOT EXISTS source text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'delivery_fees_location_type_check'
      AND conrelid = 'public.delivery_fees'::regclass
  ) THEN
    ALTER TABLE public.delivery_fees
    ADD CONSTRAINT delivery_fees_location_type_check
    CHECK (location_type IN ('commune', 'quartier', 'region_administrative', 'rue'));
  END IF;
END $$;

UPDATE public.delivery_fees
SET
  very_large_parcel_fee = GREATEST(COALESCE(very_large_parcel_fee, 0), COALESCE(large_parcel_fee, 0) + 500),
  commune = COALESCE(commune, regexp_replace(zone_name, '\s*\(.*\)$', '')),
  administrative_region = COALESCE(administrative_region, city),
  search_terms = COALESCE(search_terms, lower(zone_name || ' ' || city))
WHERE source IS NULL;

CREATE INDEX IF NOT EXISTS idx_delivery_fees_lookup
ON public.delivery_fees (show_in_admin, location_type, city, commune);

CREATE INDEX IF NOT EXISTS idx_delivery_fees_search_terms
ON public.delivery_fees USING gin (to_tsvector('simple', coalesce(search_terms, '')));

DROP POLICY IF EXISTS "Users can insert order items" ON public.order_items;
DROP POLICY IF EXISTS "Guest users can insert order items" ON public.order_items;

CREATE POLICY "Anyone can insert items for newly created orders"
ON public.order_items
FOR INSERT
TO anon, authenticated
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.orders
    WHERE orders.id = order_items.order_id
      AND (
        orders.user_id IS NULL
        OR orders.user_id = auth.uid()
      )
      AND orders.created_at > now() - interval '30 minutes'
  )
);