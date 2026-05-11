-- Create subjects table
CREATE TABLE IF NOT EXISTS subjects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT UNIQUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;

-- Create policies
DROP POLICY IF EXISTS "All users can view subjects" ON subjects;
CREATE POLICY "All users can view subjects" ON subjects FOR SELECT USING (true);

DROP POLICY IF EXISTS "Staff/Admins can manage subjects" ON subjects;
CREATE POLICY "Staff/Admins can manage subjects" ON subjects FOR ALL USING (
    EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() 
        AND role IN ('ADMIN', 'STAFF')
    )
);

-- Grant permissions
GRANT ALL ON subjects TO authenticated;

-- Insert default subjects
INSERT INTO subjects (name) VALUES 
('Data Structures'), 
('Operating Systems'), 
('Computer Networks'), 
('DBMS'), 
('Python Programming')
ON CONFLICT (name) DO NOTHING;
