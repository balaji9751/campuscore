-- ==========================================
-- MATERIALS MANAGEMENT SCHEMA
-- Run this in Supabase SQL Editor
-- ==========================================

-- 1. Create Materials Table
CREATE TABLE IF NOT EXISTS materials (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('Question Paper', 'Study Material')),
    url TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_type TEXT,
    file_size TEXT,
    uploaded_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE materials ENABLE ROW LEVEL SECURITY;

-- Policies for Materials Table
CREATE POLICY "All authenticated users can view materials"
ON materials FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Staff can manage materials"
ON materials FOR ALL
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM profiles
        WHERE id = auth.uid() AND role IN ('STAFF', 'ADMIN')
    )
);

-- 2. Create 'materials' bucket in Storage
INSERT INTO storage.buckets (id, name, public)
VALUES ('materials', 'materials', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Storage Policies for 'materials' bucket
DROP POLICY IF EXISTS "Public Read materials" ON storage.objects;
DROP POLICY IF EXISTS "Staff Upload materials" ON storage.objects;
DROP POLICY IF EXISTS "Owner Update materials" ON storage.objects;
DROP POLICY IF EXISTS "Owner Delete materials" ON storage.objects;

-- Allow public read access to materials
CREATE POLICY "Public Read materials"
ON storage.objects FOR SELECT
USING ( bucket_id = 'materials' );

-- Allow staff to upload materials
CREATE POLICY "Staff Upload materials"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
    bucket_id = 'materials' AND
    EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role IN ('STAFF', 'ADMIN')
    )
);

-- Allow staff to update their own materials
CREATE POLICY "Owner Update materials"
ON storage.objects FOR UPDATE
TO authenticated
USING ( bucket_id = 'materials' AND auth.uid() = owner );

-- Allow staff to delete their own materials
CREATE POLICY "Owner Delete materials"
ON storage.objects FOR DELETE
TO authenticated
USING ( bucket_id = 'materials' AND auth.uid() = owner );

-- ==========================================
-- END OF SCRIPT
-- ==========================================
