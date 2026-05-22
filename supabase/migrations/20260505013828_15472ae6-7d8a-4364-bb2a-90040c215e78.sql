CREATE OR REPLACE FUNCTION public.claim_admin_access()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email text := lower(trim(coalesce(auth.jwt() ->> 'email', '')));
  v_user_id uuid := auth.uid();
  v_allowed boolean := false;
  v_recent_success boolean := false;
BEGIN
  IF v_user_id IS NULL THEN
    INSERT INTO public.admin_recovery_logs (email, action, success, error_message)
    VALUES ('', 'admin_claim_role_no_edge', false, 'not_authenticated');
    RETURN false;
  END IF;

  IF v_email = '' THEN
    SELECT lower(trim(email))
    INTO v_email
    FROM public.profiles
    WHERE user_id = v_user_id
    LIMIT 1;
  END IF;

  IF coalesce(v_email, '') = '' THEN
    INSERT INTO public.admin_recovery_logs (email, action, success, error_message)
    VALUES ('', 'admin_claim_role_no_edge', false, 'email_missing');
    RETURN false;
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.admin_allowed_emails
    WHERE lower(trim(email)) = v_email
      AND active = true
  ) INTO v_allowed;

  IF NOT v_allowed THEN
    INSERT INTO public.admin_recovery_logs (email, action, success, error_message)
    VALUES (v_email, 'admin_claim_role_no_edge', false, 'email_not_allowed');
    RETURN false;
  END IF;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_user_id, 'admin'::app_role)
  ON CONFLICT (user_id, role) DO NOTHING;

  SELECT EXISTS (
    SELECT 1
    FROM public.admin_recovery_logs
    WHERE email = v_email
      AND action = 'admin_claim_role_no_edge'
      AND success = true
      AND created_at > now() - interval '5 minutes'
  ) INTO v_recent_success;

  IF NOT v_recent_success THEN
    INSERT INTO public.admin_recovery_logs (email, action, success, error_message)
    VALUES (v_email, 'admin_claim_role_no_edge', true, null);
  END IF;

  RETURN true;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.claim_admin_access() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.claim_admin_access() FROM anon;
GRANT EXECUTE ON FUNCTION public.claim_admin_access() TO authenticated;