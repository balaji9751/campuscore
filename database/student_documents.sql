-- ================================================
-- Student Documents Table - FIXED RLS Policies
-- Run this SQL in your Supabase SQL Editor
-- ================================================

-- Drop existing policies if they exist (to avoid conflicts)
DROP POLICY IF EXISTS "Students can view own documents" ON student_documents;
DROP POLICY IF EXISTS "Students can insert own documents" ON student_documents;
DROP POLICY IF EXISTS "Students can delete own documents" ON student_documents;
DROP POLICY IF EXISTS "Staff can view all documents" ON student_documents;
DROP POLICY IF EXISTS "Admins have full access" ON student_documents;

-- Create student_documents table if not exists
CREATE TABLE IF NOT EXISTS student_documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    file_url TEXT NOT NULL,
    file_type TEXT NOT NULL,
    file_size TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Other' CHECK (category IN ('Marks', 'Certificate', 'Transcript', 'Other')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE student_documents ENABLE ROW LEVEL SECURITY;

-- FIXED: Combined policy for students - SELECT, INSERT, DELETE
CREATE POLICY "Students full access own documents" ON student_documents
    FOR ALL
    USING (student_id = auth.uid())
    WITH CHECK (student_id = auth.uid());

-- FIXED: Staff and Admins can view all documents
CREATE POLICY "Staff can view all student documents" ON student_documents
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() AND role IN ('STAFF', 'ADMIN')
        )
    );

-- Create indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_student_documents_student ON student_documents(student_id);
CREATE INDEX IF NOT EXISTS idx_student_documents_category ON student_documents(category);

-- Grant permissions to authenticated users
GRANT ALL ON student_documents TO authenticated;

-- ================================================
-- Storage Bucket RLS Fix
-- Run this AFTER creating the bucket in Supabase
-- ================================================

-- Allow authenticated users to upload to student-documents bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('student-documents', 'student-documents', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for the bucket
DROP POLICY IF EXISTS "Students can upload own documents" ON storage.objects;
DROP POLICY IF EXISTS "Students can view own documents" ON storage.objects;
DROP POLICY IF EXISTS "Students can delete own documents" ON storage.objects;
DROP POLICY IF EXISTS "Public read access" ON storage.objects;

-- Allow authenticated users to upload files
CREATE POLICY "Authenticated users can upload"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'student-documents');

-- Allow public read access (for previews)
CREATE POLICY "Public read access for student docs"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'student-documents');

-- Allow users to delete their own files
CREATE POLICY "Users can delete own files"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'student-documents' AND (storage.foldername(name))[1] = auth.uid()::text);
