-- ================================================
-- FIX: RLS POLICIES FOR FEE INVOICES
-- Issue: Admin was blocked from inserting/updating fees
-- ================================================

-- 1. DROP EXISTING POLICIES (to be safe and avoid conflicts)
DROP POLICY IF EXISTS "Students can view own invoices" ON fee_invoices;
DROP POLICY IF EXISTS "Admins can insert invoices" ON fee_invoices;
DROP POLICY IF EXISTS "Admins can update invoices" ON fee_invoices;
DROP POLICY IF EXISTS "Admins can delete invoices" ON fee_invoices;

-- 2. RE-CREATE VIEW POLICY (Enhanced)
CREATE POLICY "Users can view relevant invoices" ON fee_invoices
    FOR SELECT USING (
        student_id = auth.uid() OR                                          -- Student sees their own
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'ADMIN') -- Admin sees all
    );

-- 3. ADD INSERT POLICY FOR ADMINSa
CREATE POLICY "Admins can insert invoices" ON fee_invoices
    FOR INSERT WITH CHECK (
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'ADMIN')
    );

-- 4. ADD UPDATE POLICY FOR ADMINS (e.g. marking as paid)
CREATE POLICY "Admins can update invoices" ON fee_invoices
    FOR UPDATE USING (
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'ADMIN')
    );

-- 5. ADD DELETE POLICY FOR ADMINS
CREATE POLICY "Admins can delete invoices" ON fee_invoices
    FOR DELETE USING (
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'ADMIN')
    );

-- 6. Ensure RLS is enabled
ALTER TABLE fee_invoices ENABLE ROW LEVEL SECURITY;
