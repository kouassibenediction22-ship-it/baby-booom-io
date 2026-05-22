CREATE OR REPLACE FUNCTION public.invoke_cleanup_flash_sales()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  cleanup_secret text;
BEGIN
  SELECT decrypted_secret INTO cleanup_secret
  FROM vault.decrypted_secrets
  WHERE name = 'CLEANUP_SECRET'
  LIMIT 1;

  IF cleanup_secret IS NULL THEN
    RAISE WARNING 'CLEANUP_SECRET not found in vault';
    RETURN;
  END IF;

  PERFORM extensions.http_post(
    url := 'https://apnumzcidpgjawioygqb.supabase.co/functions/v1/cleanup-flash-sales',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || cleanup_secret
    ),
    body := jsonb_build_object('time', now()::text)
  );
END;
$$;