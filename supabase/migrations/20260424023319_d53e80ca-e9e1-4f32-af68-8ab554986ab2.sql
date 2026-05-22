-- Update get_audience_stats to support period filter (7d, 30d, month)
CREATE OR REPLACE FUNCTION public.get_audience_stats(p_period text DEFAULT 'month')
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_today DATE := CURRENT_DATE;
  v_period_start DATE;
  v_period_label text;
  v_visitors_today INT;
  v_visitors_period INT;
  v_visitors_total INT;
  v_registered_users INT;
  v_active_users_24h INT;
  v_new_users_today INT;
  v_new_users_period INT;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Accès refusé';
  END IF;

  -- Resolve period range
  IF p_period = '7d' THEN
    v_period_start := v_today - interval '6 days';
    v_period_label := '7 jours';
  ELSIF p_period = '30d' THEN
    v_period_start := v_today - interval '29 days';
    v_period_label := '30 jours';
  ELSE
    v_period_start := date_trunc('month', v_today)::DATE;
    v_period_label := 'Ce mois';
  END IF;

  SELECT COUNT(DISTINCT session_id) INTO v_visitors_today
    FROM public.site_visits WHERE visit_date = v_today;

  SELECT COUNT(DISTINCT session_id) INTO v_visitors_period
    FROM public.site_visits WHERE visit_date >= v_period_start;

  SELECT COUNT(DISTINCT session_id) INTO v_visitors_total
    FROM public.site_visits;

  SELECT COUNT(*) INTO v_registered_users FROM auth.users;

  SELECT COUNT(*) INTO v_active_users_24h
    FROM auth.users WHERE last_sign_in_at >= now() - interval '24 hours';

  SELECT COUNT(*) INTO v_new_users_today
    FROM auth.users WHERE created_at::date = v_today;

  SELECT COUNT(*) INTO v_new_users_period
    FROM auth.users WHERE created_at >= v_period_start;

  RETURN jsonb_build_object(
    'period', p_period,
    'period_label', v_period_label,
    'period_start', v_period_start,
    'visitors_today', v_visitors_today,
    'visitors_period', v_visitors_period,
    'visitors_month', v_visitors_period, -- backward compat
    'visitors_total', v_visitors_total,
    'registered_users', v_registered_users,
    'active_users_24h', v_active_users_24h,
    'new_users_today', v_new_users_today,
    'new_users_period', v_new_users_period,
    'new_users_month', v_new_users_period -- backward compat
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_audience_stats(text) TO authenticated;