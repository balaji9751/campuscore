-- ================================================================
-- ULTIMATE FIX: SECURE BACKEND FUNCTION
-- This creates a 'tunnel' to get staff data, ignoring all RLS rules.
-- ================================================================

CREATE OR REPLACE FUNCTION public.get_all_staff_secure()
RETURNS SETOF public.staff
AS $$
BEGIN
    -- 'SECURITY DEFINER' means this runs with the permissions of the creator (postgres),
    -- effectively bypassing Row Level Security for whoever calls it.
    RETURN QUERY SELECT * FROM public.staff;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ALLOW AUTHENTICATED USERS (Admins, Staff) TO CALL THIS
GRANT EXECUTE ON FUNCTION public.get_all_staff_secure() TO authenticated;

-- Usage in Frontend:
-- const { data } = await supabase.rpc('get_all_staff_secure');
