-- ================================================
-- Campus-ERP - Supabase Database Schema
-- Run this SQL in your Supabase SQL Editor
-- ================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ================================================
-- 1. PROFILES TABLE
-- Stores user profiles linked to Supabase Auth
-- ================================================
CREATE TABLE IF NOT EXISTS profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('ADMIN', 'STAFF', 'STUDENT')),
    phone TEXT,
    avatar TEXT,
    department TEXT,
    student_id TEXT,  -- For students: roll number
    staff_id TEXT,    -- For staff: employee ID
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view their own profile
CREATE POLICY "Users can view own profile" ON profiles
    FOR SELECT USING (auth.uid() = id);

-- Policy: Users can update their own profile
CREATE POLICY "Users can update own profile" ON profiles
    FOR UPDATE USING (auth.uid() = id);

-- Policy: Admins can view all profiles
CREATE POLICY "Admins can view all profiles" ON profiles
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() AND role = 'ADMIN'
        )
    );

-- Policy: Allow insert during registration
CREATE POLICY "Allow insert for authenticated users" ON profiles
    FOR INSERT WITH CHECK (auth.uid() = id);

-- ================================================
-- 2. AUTO-CREATE PROFILE TRIGGER
-- Automatically creates a profile when a user signs up
-- ================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    -- 1. Create Profile (Common Data)
    INSERT INTO public.profiles (id, email, name, role, phone, avatar)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'name', 'New User'),
        COALESCE(NEW.raw_user_meta_data->>'role', 'STUDENT'),
        NEW.raw_user_meta_data->>'phone',
        NEW.raw_user_meta_data->>'avatar'
    );

    -- 2. Create Specific Role Data
    IF (NEW.raw_user_meta_data->>'role' = 'STUDENT') THEN
        INSERT INTO public.students (profile_id, admission_date)
        VALUES (NEW.id, CURRENT_DATE);
    ELSIF (NEW.raw_user_meta_data->>'role' = 'STAFF') THEN
        INSERT INTO public.staff (profile_id, joining_date)
        VALUES (NEW.id, CURRENT_DATE);
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for new user signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ================================================
-- 3. INSERT DEFAULT ADMIN
-- Default admin credentials for first login
-- ================================================

-- NOTE: You need to create the admin user through Supabase Auth first
-- Then run this to ensure the profile exists:

-- First, create the admin user in Supabase Dashboard:
-- Email: admin@campus-erp.com
-- Password: Admin@123

-- Or use this SQL to insert directly (after creating auth user):
-- The admin user should be created via Supabase Dashboard > Authentication > Users > Add user

-- ================================================
-- 4. STUDENTS TABLE (Extended data)
-- ================================================
CREATE TABLE IF NOT EXISTS students (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    roll_number TEXT UNIQUE,
    batch TEXT,
    semester INTEGER,
    department TEXT,
    cgpa DECIMAL(3,2),
    arrears INTEGER DEFAULT 0,
    admission_date DATE,
    id_card_url TEXT, -- Link to Supabase Storage
    college_name TEXT DEFAULT 'Campus College of Engineering',
    college_code TEXT DEFAULT 'ENX-001',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE students ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students can view own data" ON students
    FOR SELECT USING (
        profile_id = auth.uid() OR
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('ADMIN', 'STAFF'))
    );

-- ================================================
-- 5. STAFF TABLE (Extended data)
-- ================================================
CREATE TABLE IF NOT EXISTS staff (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    employee_id TEXT UNIQUE,
    department TEXT,
    designation TEXT,
    joining_date DATE,
    salary DECIMAL(10,2),
    id_card_url TEXT, -- Link to Supabase Storage
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE staff ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can view own data" ON staff
    FOR SELECT USING (
        profile_id = auth.uid() OR
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'ADMIN')
    );

-- ================================================
-- 6. ATTENDANCE TABLE
-- ================================================
CREATE TABLE IF NOT EXISTS attendance (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('PRESENT', 'ABSENT', 'LATE')),
    check_in_time TIME,
    check_out_time TIME,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(profile_id, date)
);

ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own attendance" ON attendance
    FOR SELECT USING (
        profile_id = auth.uid() OR
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('ADMIN', 'STAFF'))
    );

-- ================================================
-- 7. FEE INVOICES TABLE
-- ================================================
CREATE TABLE IF NOT EXISTS fee_invoices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    invoice_number TEXT UNIQUE NOT NULL,
    description TEXT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    paid_amount DECIMAL(10,2) DEFAULT 0,
    due_date DATE NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('PAID', 'PENDING', 'OVERDUE', 'PARTIAL')),
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE fee_invoices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "View invoices policy" ON fee_invoices
    FOR SELECT USING (
        student_id = auth.uid() OR
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('ADMIN', 'STAFF'))
    );

CREATE POLICY "Manage invoices policy" ON fee_invoices
    FOR ALL USING (
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('ADMIN', 'STAFF'))
    );

GRANT ALL ON fee_invoices TO authenticated;

-- ================================================
-- 8. NOTIFICATIONS TABLE
-- ================================================
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    recipient_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('INFO', 'SUCCESS', 'WARNING', 'ERROR')),
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own notifications" ON notifications
    FOR SELECT USING (recipient_id = auth.uid());

CREATE POLICY "Users can update own notifications" ON notifications
    FOR UPDATE USING (recipient_id = auth.uid());

-- ================================================
-- 9. PAYROLLS TABLE
-- ================================================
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

CREATE POLICY "Staff can view own payrolls" ON payrolls
    FOR SELECT USING (
        staff_id = auth.uid() OR
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'ADMIN')
    );

-- ================================================
-- INDEXES FOR PERFORMANCE
-- ================================================
CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON notifications(recipient_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_payrolls_staff ON payrolls(staff_id);

-- ================================================
-- GRANT PERMISSIONS
-- ================================================
GRANT ALL ON notifications TO authenticated;
GRANT ALL ON payrolls TO authenticated;

-- ================================================
-- 10. MIGRATION UPDATES (Run if tables already exist)
-- ================================================
-- Run these commands if you are updating an existing database
-- to include the new college details columns.

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'students' AND column_name = 'college_name') THEN
        ALTER TABLE students ADD COLUMN college_name TEXT DEFAULT 'Campus College of Engineering';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'students' AND column_name = 'college_code') THEN
        ALTER TABLE students ADD COLUMN college_code TEXT DEFAULT 'ENX-001';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'students' AND column_name = 'department') THEN
        ALTER TABLE students ADD COLUMN department TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'students' AND column_name = 'batch') THEN
        ALTER TABLE students ADD COLUMN batch TEXT;
    END IF;
END $$;
