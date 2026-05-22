CREATE TABLE public.admin_recovery_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  action text NOT NULL,
  success boolean NOT NULL DEFAULT false,
  error_message text,
  ip_address text,
  user_agent text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_recovery_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view recovery logs"
ON public.admin_recovery_logs
FOR SELECT
USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE INDEX idx_admin_recovery_logs_created_at ON public.admin_recovery_logs (created_at DESC);
CREATE INDEX idx_admin_recovery_logs_email ON public.admin_recovery_logs (email);