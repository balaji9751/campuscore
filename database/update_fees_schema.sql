-- Run this SQL in your Supabase SQL Editor to fix the Fee Invoices schema and permissions

-- 1. Add paid_amount column to support partial payments
ALTER TABLE fee_invoices ADD COLUMN IF NOT EXISTS paid_amount DECIMAL(10,2) DEFAULT 0;

-- 2. Update status check constraint to include 'PARTIAL'
ALTER TABLE fee_invoices DROP CONSTRAINT IF EXISTS fee_invoices_status_check;
ALTER TABLE fee_invoices ADD CONSTRAINT fee_invoices_status_check 
    CHECK (status IN ('PAID', 'PENDING', 'OVERDUE', 'PARTIAL'));

-- 3. Update RLS Policy to allow Staff to view invoices (essential for Staff Dashboard analytics)
DROP POLICY IF EXISTS "Students can view own invoices" ON fee_invoices;

CREATE POLICY "View invoices policy" ON fee_invoices
    FOR SELECT USING (
        student_id = auth.uid() OR
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('ADMIN', 'STAFF'))
    );

-- 4. Allow Admins/Staff to insert/update invoices (if not already allowed)
-- Note: Assuming you want granular control, but if not, this simple policy allows full management for admins/staff
CREATE POLICY "Manage invoices policy" ON fee_invoices
    FOR ALL USING (
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('ADMIN', 'STAFF'))
    );
