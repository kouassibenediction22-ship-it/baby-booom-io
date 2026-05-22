REVOKE EXECUTE ON FUNCTION public.claim_admin_access() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.claim_admin_access() FROM anon;
GRANT EXECUTE ON FUNCTION public.claim_admin_access() TO authenticated;