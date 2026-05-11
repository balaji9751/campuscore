-- Create daily_timetable table
CREATE TABLE IF NOT EXISTS daily_timetable (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    day_of_week TEXT NOT NULL, -- Monday, Tuesday, etc.
    start_time TEXT NOT NULL,  -- e.g. "09:00:00"
    end_time TEXT NOT NULL,    -- e.g. "10:00:00"
    subject TEXT NOT NULL,
    venue TEXT,
    staff_name TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE daily_timetable ENABLE ROW LEVEL SECURITY;

-- Create policies
DROP POLICY IF EXISTS "All users can view daily_timetable" ON daily_timetable;
CREATE POLICY "All users can view daily_timetable" ON daily_timetable FOR SELECT USING (true);

DROP POLICY IF EXISTS "Staff/Admins can manage daily_timetable" ON daily_timetable;
CREATE POLICY "Staff/Admins can manage daily_timetable" ON daily_timetable FOR ALL USING (
    EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() 
        AND role IN ('ADMIN', 'STAFF')
    )
);

-- Grant permissions
GRANT ALL ON daily_timetable TO authenticated;

-- Insert Computer Science Department Schedule (Monday to Friday)
-- 09:30 - 10:15: Class 1
-- 10:15 - 11:00: Class 2
-- 11:00 - 11:15: Morning Break (As requested)
-- 11:15 - 12:00: Class 3
-- 12:00 - 12:45: Class 4
-- 12:45 - 13:45: Lunch Break (1 Hour)
-- 13:45 - 14:30: Class 5
-- 14:30 - 15:15: Class 6
-- 15:15 - 15:30: Evening Break (15 Mins)
-- 15:30 - 16:15: Class 7

DO $$
DECLARE
    day_name TEXT;
    days TEXT[] := ARRAY['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
BEGIN
    -- Clear old data
    DELETE FROM daily_timetable;

    FOREACH day_name IN ARRAY days LOOP
        -- Morning Schedule
        INSERT INTO daily_timetable (day_of_week, start_time, end_time, subject, venue, staff_name) VALUES 
        (day_name, '09:30:00', '10:15:00', CASE 
            WHEN day_name = 'Monday' THEN 'Data Structures & Algorithms'
            WHEN day_name = 'Tuesday' THEN 'Java Programming'
            WHEN day_name = 'Wednesday' THEN 'Python for Data Science'
            WHEN day_name = 'Thursday' THEN 'Web Technologies'
            ELSE 'Database Management Systems'
        END, 'Lab A', 'Dr. Smith'),
        
        (day_name, '10:15:00', '11:00:00', CASE 
            WHEN day_name = 'Monday' THEN 'Discrete Mathematics'
            WHEN day_name = 'Tuesday' THEN 'Computer Networks'
            WHEN day_name = 'Wednesday' THEN 'Operating Systems'
            WHEN day_name = 'Thursday' THEN 'Software Engineering'
            ELSE 'Theory of Computation'
        END, 'Room 302', 'Dr. Johnson'),

        (day_name, '11:00:00', '11:15:00', 'Morning Break', 'Cafeteria', '-'),

        (day_name, '11:15:00', '12:00:00', CASE 
            WHEN day_name = 'Monday' THEN 'Computer Architecture'
            WHEN day_name = 'Tuesday' THEN 'Microprocessors'
            WHEN day_name = 'Wednesday' THEN 'Artificial Intelligence'
            WHEN day_name = 'Thursday' THEN 'Cloud Computing'
            ELSE 'Cyber Security'
        END, 'Room 304', 'Prof. Davis'),

        (day_name, '12:00:00', '12:45:00', CASE 
            WHEN day_name = 'Monday' THEN 'Object Oriented Analysis'
            WHEN day_name = 'Tuesday' THEN 'Compiler Design'
            WHEN day_name = 'Wednesday' THEN 'Machine Learning'
            WHEN day_name = 'Thursday' THEN 'IoT Systems'
            ELSE 'Distributed Systems'
        END, 'Lab B', 'Dr. Williams'),

        (day_name, '12:45:00', '13:45:00', 'Lunch Break', 'Main Hall', '-'),

        -- Afternoon Schedule
        (day_name, '13:45:00', '14:30:00', CASE 
            WHEN day_name IN ('Monday', 'Tuesday') THEN 'DBMS Lab'
            WHEN day_name IN ('Wednesday', 'Thursday') THEN 'OS Lab'
            ELSE 'Mobile App Development'
        END, 'Lab C', 'Prof. Wilson'),

        (day_name, '14:30:00', '15:15:00', CASE 
            WHEN day_name IN ('Monday', 'Tuesday') THEN 'DSA Lab'
            WHEN day_name IN ('Wednesday', 'Thursday') THEN 'AI & ML Lab'
            ELSE 'Professional Ethics'
        END, 'Lab D', 'Dr. Brown'),

        (day_name, '15:15:00', '15:30:00', 'Evening Break', 'Cafeteria', '-'),

        (day_name, '15:30:00', '16:15:00', CASE 
            WHEN day_name = 'Friday' THEN 'Seminar/Workshop'
            ELSE 'Soft Skills & Aptitude'
        END, 'Auditorium', 'Prof. Miller');
    END LOOP;
END $$;

