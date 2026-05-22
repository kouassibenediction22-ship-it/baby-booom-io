DELETE FROM public.messages WHERE platform = 'messenger';
ALTER TABLE public.messages DROP CONSTRAINT IF EXISTS messages_platform_check;
ALTER TABLE public.messages ADD CONSTRAINT messages_platform_check CHECK (platform IN ('whatsapp', 'call'));