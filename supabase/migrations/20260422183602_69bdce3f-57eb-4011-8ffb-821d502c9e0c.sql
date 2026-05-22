-- Add payment tracking fields to reservations
ALTER TABLE public.reservations
  ADD COLUMN IF NOT EXISTS amount_paid integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS paid_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS payment_method text;

-- Function: allow guests (or owners) to confirm a reservation by providing id + lookup_token
CREATE OR REPLACE FUNCTION public.confirm_reservation_payment(
  p_reservation_id uuid,
  p_lookup_token uuid,
  p_amount_paid integer,
  p_payment_method text DEFAULT NULL,
  p_paid_at timestamp with time zone DEFAULT now()
)
RETURNS public.reservations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.reservations;
BEGIN
  IF p_amount_paid IS NULL OR p_amount_paid <= 0 THEN
    RAISE EXCEPTION 'Montant payé invalide';
  END IF;

  SELECT * INTO v_row
  FROM public.reservations
  WHERE id = p_reservation_id
    AND lookup_token = p_lookup_token
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Réservation introuvable';
  END IF;

  IF v_row.status = 'cancelled' THEN
    RAISE EXCEPTION 'Réservation annulée';
  END IF;

  UPDATE public.reservations
  SET
    amount_paid    = COALESCE(amount_paid, 0) + p_amount_paid,
    paid_at        = COALESCE(p_paid_at, now()),
    payment_method = COALESCE(p_payment_method, payment_method),
    status         = 'confirmed',
    updated_at     = now()
  WHERE id = p_reservation_id
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$;

GRANT EXECUTE ON FUNCTION public.confirm_reservation_payment(uuid, uuid, integer, text, timestamp with time zone) TO anon, authenticated;