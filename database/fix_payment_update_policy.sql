-- Allow Students to update their own invoices (necessary for marking as PAID)
CREATE POLICY "Students can update own invoices" ON fee_invoices
    FOR UPDATE USING (
        student_id = auth.uid()
    );

-- Allow Admins to update any invoice
CREATE POLICY "Admins can update all invoices" ON fee_invoices
    FOR UPDATE USING (
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'ADMIN')
    );

-- Verify policies
SELECT * FROM pg_policies WHERE tablename = 'fee_invoices';
