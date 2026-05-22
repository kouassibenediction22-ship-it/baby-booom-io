
ALTER TYPE public.order_status ADD VALUE IF NOT EXISTS 'confirmed';
ALTER TYPE public.order_status ADD VALUE IF NOT EXISTS 'reserved_partial';
ALTER TYPE public.order_status ADD VALUE IF NOT EXISTS 'reserved_paid';
ALTER TYPE public.order_status ADD VALUE IF NOT EXISTS 'postponed';

ALTER TABLE public.orders 
  ADD COLUMN IF NOT EXISTS amount_paid integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS postponed_date date,
  ADD COLUMN IF NOT EXISTS postponed_reason text,
  ADD COLUMN IF NOT EXISTS cancellation_reason text,
  ADD COLUMN IF NOT EXISTS delivery_person text;
