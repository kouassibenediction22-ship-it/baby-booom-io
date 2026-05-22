
-- Reservation status enum
CREATE TYPE public.reservation_status AS ENUM ('pending', 'confirmed', 'cancelled', 'fulfilled');

-- Reservations table
CREATE TABLE public.reservations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  reservation_number TEXT NOT NULL DEFAULT '',
  user_id UUID NULL,
  lookup_token UUID NULL DEFAULT gen_random_uuid(),
  customer_name TEXT NULL,
  customer_phone TEXT NULL,
  fulfillment TEXT NOT NULL DEFAULT 'pickup',
  pickup_date DATE NOT NULL,
  product_price INTEGER NOT NULL DEFAULT 0,
  deposit_amount INTEGER NOT NULL DEFAULT 0,
  remaining_amount INTEGER NOT NULL DEFAULT 0,
  total_quantity INTEGER NULL,
  cart_items JSONB NULL DEFAULT '[]'::jsonb,
  status public.reservation_status NOT NULL DEFAULT 'pending',
  notes TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;

-- Admins can do everything
CREATE POLICY "Admins manage reservations"
  ON public.reservations FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

-- Authenticated users can view their own reservations
CREATE POLICY "Users can view own reservations"
  ON public.reservations FOR SELECT
  USING (auth.uid() = user_id);

-- Authenticated users can insert their own reservations
CREATE POLICY "Users can create own reservations"
  ON public.reservations FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Guests can create reservations (no user_id)
CREATE POLICY "Guests can create reservations"
  ON public.reservations FOR INSERT
  TO anon
  WITH CHECK (user_id IS NULL);

-- Auto-generate reservation number
CREATE OR REPLACE FUNCTION public.generate_reservation_number()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.reservation_number IS NULL OR NEW.reservation_number = '' THEN
    NEW.reservation_number := 'RES-' || to_char(now(), 'YYYYMMDD') || '-' || LPAD(FLOOR(random() * 10000)::TEXT, 4, '0');
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER set_reservation_number
  BEFORE INSERT ON public.reservations
  FOR EACH ROW EXECUTE FUNCTION public.generate_reservation_number();

-- Auto-update updated_at
CREATE TRIGGER set_reservation_updated_at
  BEFORE UPDATE ON public.reservations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Auto-compute remaining_amount on insert/update
CREATE OR REPLACE FUNCTION public.compute_reservation_remaining()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  NEW.remaining_amount := GREATEST(NEW.product_price - NEW.deposit_amount, 0);
  RETURN NEW;
END;
$$;

CREATE TRIGGER compute_reservation_remaining_trigger
  BEFORE INSERT OR UPDATE ON public.reservations
  FOR EACH ROW EXECUTE FUNCTION public.compute_reservation_remaining();

-- Public lookup function for guests (by id + token)
CREATE OR REPLACE FUNCTION public.get_guest_reservation(p_reservation_id uuid, p_lookup_token uuid)
RETURNS SETOF public.reservations
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT * FROM public.reservations
  WHERE id = p_reservation_id
    AND lookup_token = p_lookup_token
    AND user_id IS NULL;
$$;
