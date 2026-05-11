
-- ================================================
-- 9. EXAM SCHEDULES TABLE
-- ================================================
CREATE TABLE IF NOT EXISTS exam_schedules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    exam_type TEXT NOT NULL, -- e.g., 'IIT 1', 'IIT 2', 'Semester'
    subject TEXT NOT NULL,
    exam_date DATE NOT NULL,
    exam_time TEXT NOT NULL, -- e.g., '09:30 AM - 11:00 AM'
    venue TEXT DEFAULT 'Exam Hall A',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(exam_type, subject)
);

ALTER TABLE exam_schedules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "All users can view exam schedules" ON exam_schedules
    FOR SELECT USING (true);

CREATE POLICY "Staff/Admins can manage exam schedules" ON exam_schedules
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() AND role IN ('ADMIN', 'STAFF')
        )
    );

GRANT ALL ON exam_schedules TO authenticated;

