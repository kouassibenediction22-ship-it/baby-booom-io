CREATE TABLE IF NOT EXISTS public.admin_allowed_emails (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  active boolean NOT NULL DEFAULT true,
  note text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_allowed_emails ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can view allowed admin emails" ON public.admin_allowed_emails;
CREATE POLICY "Admins can view allowed admin emails"
ON public.admin_allowed_emails
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "Admins can manage allowed admin emails" ON public.admin_allowed_emails;
CREATE POLICY "Admins can manage allowed admin emails"
ON public.admin_allowed_emails
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

INSERT INTO public.admin_allowed_emails (email, note)
VALUES ('kouassibenediction22@gmail.com', 'Email administrateur autorisé pour récupération sans Edge Function')
ON CONFLICT (email) DO UPDATE SET active = true;

CREATE OR REPLACE FUNCTION public.claim_admin_access()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  v_user_id uuid := auth.uid();
  v_allowed boolean := false;
BEGIN
  IF v_user_id IS NULL OR v_email = '' THEN
    INSERT INTO public.admin_recovery_logs (email, action, success, error_message)
    VALUES (coalesce(v_email, ''), 'admin_claim_role_no_edge', false, 'not_authenticated');
    RETURN false;
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.admin_allowed_emails
    WHERE lower(email) = v_email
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

  INSERT INTO public.admin_recovery_logs (email, action, success, error_message)
  VALUES (v_email, 'admin_claim_role_no_edge', true, null);

  RETURN true;
END;
$$;

GRANT EXECUTE ON FUNCTION public.claim_admin_access() TO authenticated;