
-- Fix: restrict activity_logs insert to authenticated users only (triggers use SECURITY DEFINER so they bypass RLS)
DROP POLICY IF EXISTS "System can insert activity_logs" ON public.activity_logs;
