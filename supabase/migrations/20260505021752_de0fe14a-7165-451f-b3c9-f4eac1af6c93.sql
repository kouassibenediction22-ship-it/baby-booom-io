
CREATE TABLE public.whatsapp_conversation_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  phone TEXT NOT NULL,
  direction TEXT NOT NULL CHECK (direction IN ('inbound','outbound')),
  body TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'real' CHECK (source IN ('real','simulated')),
  meta JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_whatsapp_logs_phone_created ON public.whatsapp_conversation_logs(phone, created_at DESC);
CREATE INDEX idx_whatsapp_logs_created ON public.whatsapp_conversation_logs(created_at DESC);

ALTER TABLE public.whatsapp_conversation_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage whatsapp logs"
ON public.whatsapp_conversation_logs
FOR ALL
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

ALTER PUBLICATION supabase_realtime ADD TABLE public.whatsapp_conversation_logs;
ALTER TABLE public.whatsapp_conversation_logs REPLICA IDENTITY FULL;
