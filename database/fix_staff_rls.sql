-- ================================================
-- FIX STAFF & STUDENT RLS POLICIES FOR ADMINS
-- Allows admins to insert and update records
-- ================================================

-- 1. Staff Table Policies
DROP POLICY IF EXISTS "Admin view staff" ON staff;
DROP POLICY IF EXISTS "Admin manage staff" ON staff;

CREATE POLICY "Admin manage staff" ON staff
    FOR ALL USING (public.is_admin());

-- 2. Students Table Policies
DROP POLICY IF EXISTS "Admin view students" ON students;
DROP POLICY IF EXISTS "Admin manage students" ON students;

CREATE POLICY "Admin manage students" ON students
    FOR ALL USING (public.is_admin());

-- Note: Ensure is_admin() helper function exists (from fix_rls_final.sql)
-- CREATE OR REPLACE FUNCTION public.is_admin()
-- RETURNS BOOLEAN AS $$
-- BEGIN
--     RETURN EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'ADMIN');
-- END;
-- $$ LANGUAGE plpgsql SECURITY DEFINER;
