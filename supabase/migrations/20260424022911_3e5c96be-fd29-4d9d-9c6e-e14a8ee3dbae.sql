-- Site visits tracking
CREATE TABLE IF NOT EXISTS public.site_visits (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id TEXT NOT NULL,
  user_id UUID,
  visit_date DATE NOT NULL DEFAULT CURRENT_DATE,
  path TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS site_visits_session_date_unique
  ON public.site_visits (session_id, visit_date);

CREATE INDEX IF NOT EXISTS site_visits_visit_date_idx ON public.site_visits (visit_date);
CREATE INDEX IF NOT EXISTS site_visits_user_id_idx ON public.site_visits (user_id);

ALTER TABLE public.site_visits ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can record a visit" ON public.site_visits;
CREATE POLICY "Anyone can record a visit"
  ON public.site_visits FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can view visits" ON public.site_visits;
CREATE POLICY "Admins can view visits"
  ON public.site_visits FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

-- Audience stats RPC (admin only)
CREATE OR REPLACE FUNCTION public.get_audience_stats()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_today DATE := CURRENT_DATE;
  v_month_start DATE := date_trunc('month', CURRENT_DATE)::DATE;
  v_visitors_today INT;
  v_visitors_month INT;
  v_visitors_total INT;
  v_registered_users INT;
  v_active_users_24h INT;
  v_new_users_today INT;
  v_new_users_month INT;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Accès refusé';
  END IF;

  SELECT COUNT(DISTINCT session_id) INTO v_visitors_today
    FROM public.site_visits WHERE visit_date = v_today;

  SELECT COUNT(DISTINCT session_id) INTO v_visitors_month
    FROM public.site_visits WHERE visit_date >= v_month_start;

  SELECT COUNT(DISTINCT session_id) INTO v_visitors_total
    FROM public.site_visits;

  SELECT COUNT(*) INTO v_registered_users FROM auth.users;

  SELECT COUNT(*) INTO v_active_users_24h
    FROM auth.users WHERE last_sign_in_at >= now() - interval '24 hours';

  SELECT COUNT(*) INTO v_new_users_today
    FROM auth.users WHERE created_at::date = v_today;

  SELECT COUNT(*) INTO v_new_users_month
    FROM auth.users WHERE created_at >= v_month_start;

  RETURN jsonb_build_object(
    'visitors_today', v_visitors_today,
    'visitors_month', v_visitors_month,
    'visitors_total', v_visitors_total,
    'registered_users', v_registered_users,
    'active_users_24h', v_active_users_24h,
    'new_users_today', v_new_users_today,
    'new_users_month', v_new_users_month
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_audience_stats() TO authenticated;