
CREATE TABLE public.messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  platform TEXT NOT NULL DEFAULT 'whatsapp' CHECK (platform IN ('messenger', 'whatsapp', 'call')),
  sender_name TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '',
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage messages" ON public.messages
  FOR ALL TO public
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Messages are public read" ON public.messages
  FOR SELECT TO public
  USING (true);

ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
