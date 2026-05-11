-- ================================================
-- FIX RLS POLICIES & DATA VISIBILITY (REFINED)
-- Handles schema discrepancies and avoids recursion
-- ================================================

-- 1. Helper Function (Security Definer to avoid recursion)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
DECLARE
    is_admin_user BOOLEAN;
BEGIN
    SELECT (role = 'ADMIN') INTO is_admin_user
    FROM public.profiles 
    WHERE id = auth.uid();
    RETURN COALESCE(is_admin_user, FALSE);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 2. Profiles Table Policies
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can see all profiles" ON profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Allow insert for authenticated users" ON profiles;
DROP POLICY IF EXISTS "Admin full access to profiles" ON profiles;

CREATE POLICY "Admin full access to profiles" ON profiles
    FOR ALL USING (public.is_admin());

CREATE POLICY "Users can view own profile" ON profiles
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON profiles
    FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Allow registration" ON profiles
    FOR INSERT WITH CHECK (auth.uid() = id);

-- 3. Notifications Table Policies (Handling user_id and recipient_id)
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own notifications" ON notifications;
DROP POLICY IF EXISTS "Admins can manage notifications" ON notifications;
DROP POLICY IF EXISTS "Users see own notifications" ON notifications;
DROP POLICY IF EXISTS "Admin manage notifications" ON notifications;

CREATE POLICY "Admin manage notifications" ON notifications
    FOR ALL USING (public.is_admin());

-- Policy for Users (covers both column names)
CREATE POLICY "Users see own notifications" ON notifications
    FOR SELECT USING (
        (user_id = auth.uid()) OR 
        (recipient_id = auth.uid())
    );

CREATE POLICY "Users update own notifications" ON notifications
    FOR UPDATE USING (
        (user_id = auth.uid()) OR 
        (recipient_id = auth.uid())
    );

-- 4. Students & Staff Tables
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admin view students" ON students;
DROP POLICY IF EXISTS "Student view own data" ON students;
DROP POLICY IF EXISTS "Admin view staff" ON staff;
DROP POLICY IF EXISTS "Staff view own data" ON staff;
DROP POLICY IF EXISTS "Students can view own data" ON students;
DROP POLICY IF EXISTS "Staff can view own data" ON staff;

CREATE POLICY "Admin view students" ON students FOR SELECT USING (public.is_admin());
CREATE POLICY "Student view own data" ON students FOR SELECT USING (profile_id = auth.uid());

CREATE POLICY "Admin view staff" ON staff FOR SELECT USING (public.is_admin());
CREATE POLICY "Staff view own data" ON staff FOR SELECT USING (profile_id = auth.uid());

-- 5. Fee Invoices
DROP POLICY IF EXISTS "Admin manage fee invoices" ON fee_invoices;
DROP POLICY IF EXISTS "Students can view own invoices" ON fee_invoices;
CREATE POLICY "Admin manage fee invoices" ON fee_invoices FOR ALL USING (public.is_admin());
CREATE POLICY "Student view own invoices" ON fee_invoices FOR SELECT USING (student_id = auth.uid());
