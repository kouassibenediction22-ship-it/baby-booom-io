ALTER TABLE public.bundles
ADD COLUMN IF NOT EXISTS parcel_size public.parcel_size NOT NULL DEFAULT 'small'::public.parcel_size;