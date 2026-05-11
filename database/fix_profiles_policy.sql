-- Allow Staff to view all Student profiles
DROP POLICY IF EXISTS "Staff can view all students" ON profiles;
CREATE POLICY "Staff can view all students" ON profiles
    FOR SELECT USING (
        (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'STAFF'))
        AND
        role = 'STUDENT'
    );

-- Allow Students to view all Staff profiles
DROP POLICY IF EXISTS "Students can view all staff" ON profiles;
CREATE POLICY "Students can view all staff" ON profiles
    FOR SELECT USING (
        (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'STUDENT'))
        AND
        role = 'STAFF'
    );

-- Allow Staff to view other Staff profiles (optional but good for collaboration)
DROP POLICY IF EXISTS "Staff can view other staff" ON profiles;
CREATE POLICY "Staff can view other staff" ON profiles
    FOR SELECT USING (
        (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'STAFF'))
        AND
        role = 'STAFF'
    );
