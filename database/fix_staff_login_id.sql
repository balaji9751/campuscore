-- ================================================
-- FIX STAFF LOGIN BY ID
-- Run this in Supabase SQL Editor to enable login by Staff ID
-- ================================================

CREATE OR REPLACE FUNCTION public.get_staff_email_by_id(p_employee_id TEXT)
RETURNS TEXT AS $$
DECLARE
    v_email TEXT;
BEGIN
    -- Join staff and profiles to find the email associated with the employee_id
    SELECT p.email INTO v_email
    FROM public.staff s
    JOIN public.profiles p ON s.profile_id = p.id
    WHERE LOWER(s.employee_id) = LOWER(p_employee_id);
    
    RETURN v_email;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Grant execution to anonymous users (for login screen)
GRANT EXECUTE ON FUNCTION public.get_staff_email_by_id(TEXT) TO anon, authenticated;

-- Comment for testing:
-- SELECT public.get_staff_email_by_id('STF-001');
