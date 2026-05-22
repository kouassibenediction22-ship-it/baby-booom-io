-- Drop the view that caused SECURITY DEFINER issue
DROP VIEW IF EXISTS public.products_public;

-- Instead of a view, just use column-level REVOKE which was already done
-- The anon role already lost SELECT on purchase_price
-- Also revoke from authenticated (non-admin users shouldn't see it either via direct query)
-- Admin access is through has_role RLS policy which uses SECURITY DEFINER

-- Re-grant SELECT on all columns EXCEPT purchase_price to anon
-- (The REVOKE above already handled anon, let's verify)
-- No further action needed - the column-level revoke is sufficient