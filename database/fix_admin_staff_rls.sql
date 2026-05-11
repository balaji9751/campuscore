-- ================================================
-- FIX RLS: ALLOW ADMINS TO VIEW ALL STAFF DATA
-- ================================================

-- 1. Drop existing restrictive policies if any (to avoid conflicts)
DROP POLICY IF EXISTS "Admins can view all staff data" ON public.staff;
DROP POLICY IF EXISTS "Staff can view their own data" ON public.staff;

-- 2. Create Policy: Admins can view ALL rows in the staff table
CREATE POLICY "Admins can view all staff data"
ON public.staff
FOR SELECT
USING (
  exists (
    select 1 from public.profiles
    where id = auth.uid()
    and role = 'ADMIN'
  )
);

-- 3. Create Policy: Staff can view their own data (for profile/dashboard)
CREATE POLICY "Staff can view their own data"
ON public.staff
FOR ALL
USING (
  auth.uid() = profile_id
);

-- 4. Ensure RLS is enabled
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;

-- 5. Grant permissions to authenticated users (so policies can run)
GRANT ALL ON public.staff TO authenticated;
