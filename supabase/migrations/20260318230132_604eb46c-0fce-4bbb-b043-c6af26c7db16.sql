-- Fix has_role enumeration: revoke from anon
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM anon;

-- Fix purchase_price: also revoke from authenticated (admin access via SECURITY DEFINER in RLS)
REVOKE SELECT (purchase_price) ON public.products FROM authenticated;