-- ================================================
-- ADMIN SCHEMA UPDATE (FIXED)
-- 1. Create Missing Tables (Notifications, Payrolls)
-- 2. Create Departments & Courses
-- ================================================

-- 1. Create Notifications Table (if missing)
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE, -- Changed from recipient_id to match code usage if needed, or keep consistent
    recipient_id UUID REFERENCES profiles(id) ON DELETE CASCADE, -- Keeping original schema name for safety
    type TEXT NOT NULL CHECK (type IN ('INFO', 'SUCCESS', 'WARNING', 'ERROR', 'ANNOUNCEMENT', 'ALERT')),
    title TEXT NOT NULL,
    message TEXT, -- Added message column to match code usage
    content TEXT, -- Keeping original schema name
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
-- Note: Code usage in AdminModules.tsx uses 'user_id', 'message'. Schema used 'recipient_id', 'content'. 
-- We'll add both columns or alias them to be safe. 
-- Let's standardise on the Code usage: user_id, message. 
-- Standardising columns:
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'notifications' AND column_name = 'user_id') THEN
        ALTER TABLE notifications ADD COLUMN user_id UUID REFERENCES profiles(id) ON DELETE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'notifications' AND column_name = 'message') THEN
        ALTER TABLE notifications ADD COLUMN message TEXT;
    END IF;
END $$;

-- Enable RLS
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own notifications" ON notifications FOR SELECT USING (user_id = auth.uid() OR recipient_id = auth.uid());


-- 2. Create Departments Table
CREATE TABLE IF NOT EXISTS departments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT UNIQUE NOT NULL, 
    code TEXT UNIQUE NOT NULL, 
    description TEXT,
    head_of_department TEXT, 
    created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Everyone can view departments" ON departments FOR SELECT USING (true);
CREATE POLICY "Admins can manage departments" ON departments USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'ADMIN'));


-- 3. Create Courses Table
CREATE TABLE IF NOT EXISTS courses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    department_id UUID REFERENCES departments(id) ON DELETE CASCADE,
    name TEXT NOT NULL, 
    code TEXT NOT NULL, 
    duration_years INTEGER DEFAULT 4,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(department_id, code)
);
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Everyone can view courses" ON courses FOR SELECT USING (true);
CREATE POLICY "Admins can manage courses" ON courses USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'ADMIN'));


-- 4. Create Academic Settings Table
CREATE TABLE IF NOT EXISTS academic_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    key TEXT UNIQUE NOT NULL, 
    value TEXT NOT NULL, 
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE academic_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Everyone can view settings" ON academic_settings FOR SELECT USING (true);
CREATE POLICY "Admins can manage settings" ON academic_settings USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'ADMIN'));


-- 5. Create Payrolls Table (For Finance Module)
CREATE TABLE IF NOT EXISTS payrolls (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    staff_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    month TEXT NOT NULL,
    basic_pay DECIMAL(10,2) NOT NULL,
    hra DECIMAL(10,2) NOT NULL,
    allowances DECIMAL(10,2) NOT NULL,
    deductions DECIMAL(10,2) NOT NULL,
    net_salary DECIMAL(10,2) GENERATED ALWAYS AS (basic_pay + hra + allowances - deductions) STORED,
    status TEXT NOT NULL CHECK (status IN ('PAID', 'PENDING')),
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE payrolls ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff can view own payrolls" ON payrolls FOR SELECT USING (staff_id = auth.uid() OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'ADMIN'));


-- 6. Insert Default Data
INSERT INTO departments (name, code, description) VALUES
('Computer Science & Engineering', 'CSE', 'Department of School of Computing'),
('Electronics & Communication', 'ECE', 'Department of Electronics'),
('Mechanical Engineering', 'MECH', 'Department of Mechanical Engineering')
ON CONFLICT (code) DO NOTHING;

INSERT INTO academic_settings (key, value) VALUES
('current_academic_year', '2024-2025'),
('admission_status', 'OPEN')
ON CONFLICT (key) DO NOTHING;
