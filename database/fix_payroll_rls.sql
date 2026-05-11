-- ================================================
-- FIX PAYROLL RLS POLICIES
-- Permits admins to insert/update laundry records
-- ================================================

ALTER TABLE payrolls ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admin manage payrolls" ON payrolls;
DROP POLICY IF EXISTS "Staff can view own payrolls" ON payrolls;
DROP POLICY IF EXISTS "Staff view own payrolls" ON payrolls;

-- Policy: Admins have full access
CREATE POLICY "Admin manage payrolls" ON payrolls
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() AND role = 'ADMIN'
        )
    );

-- Policy: Staff can view their own payroll records
CREATE POLICY "Staff view own payrolls" ON payrolls
    FOR SELECT USING (
        staff_id = auth.uid() OR
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'ADMIN')
    );
