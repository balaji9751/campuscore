-- ================================================================
-- FINAL FIX: STAFF DATA VISIBILITY
-- Run this to allow ALL logged-in users to see Staff IDs/Designations.
-- This bypasses complex checks that might be failing.
-- ================================================================

-- 1. Reset Policies
DROP POLICY IF EXISTS "Admins can view all staff data" ON public.staff;
DROP POLICY IF EXISTS "Staff can view their own data" ON public.staff;
DROP POLICY IF EXISTS "Everyone can view staff data" ON public.staff;

-- 2. Create Global Read Policy
-- This allows any logged-in user (Admin, Staff, Student) to read the staff table.
-- Necessary for User Directory, Login checks, and Admin Management.
CREATE POLICY "Everyone can view staff data"
ON public.staff
FOR SELECT
TO authenticated
USING (true);

-- 3. Ensure permissions
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.staff TO authenticated;

-- 4. Verify (Optional: Query to check)
-- SELECT * FROM public.staff LIMIT 5;
