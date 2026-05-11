-- ================================================
-- ULTIMATE RLS FIX FOR ADMIN MANAGEMENT
-- Drops all conflicting policies and sets explicit access
-- ================================================

-- 1. Ensure the helper function is robust
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'ADMIN'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 2. Fix STAFF Table
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;

-- Drop every possible policy name that might exist from previous attempts
DROP POLICY IF EXISTS "Admin view staff" ON public.staff;
DROP POLICY IF EXISTS "Admin manage staff" ON public.staff;
DROP POLICY IF EXISTS "Staff view own data" ON public.staff;
DROP POLICY IF EXISTS "Staff can view own data" ON public.staff;
DROP POLICY IF EXISTS "Admin full access" ON public.staff;

-- Create one clean, explicit policy for Admin
CREATE POLICY "Admin full access to staff"
ON public.staff
FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- Create a policy for staff to see their own data
CREATE POLICY "Staff view own staff record"
ON public.staff
FOR SELECT
TO authenticated
USING (profile_id = auth.uid());

-- 3. Fix STUDENTS Table
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admin view students" ON public.students;
DROP POLICY IF EXISTS "Student view own data" ON public.students;
DROP POLICY IF EXISTS "Students can view own data" ON public.students;
DROP POLICY IF EXISTS "Admin full access" ON public.students;

-- Create one clean, explicit policy for Admin
CREATE POLICY "Admin full access to students"
ON public.students
FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- Create a policy for students to see their own data
CREATE POLICY "Student view own record"
ON public.students
FOR SELECT
TO authenticated
USING (profile_id = auth.uid());

-- 4. Ensure Permissions are granted to the authenticated role
GRANT ALL ON public.staff TO authenticated;
GRANT ALL ON public.students TO authenticated;
GRANT ALL ON public.profiles TO authenticated;

-- 5. Bonus: Fix PROFILES just in case Admin can't update them
DROP POLICY IF EXISTS "Admin full access to profiles" ON public.profiles;
CREATE POLICY "Admin full access to profiles"
ON public.profiles
FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());
