-- ==========================================
-- SUPER FIX FOR SUPABASE STORAGE
-- Run this in Supabase SQL Editor
-- ==========================================

-- 1. Create 'id-cards' bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('id-cards', 'id-cards', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- 2. Create 'avatars' bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- 3. DROP ALL EXISTING POLICIES for these buckets to avoid conflicts
DROP POLICY IF EXISTS "Allow authenticated uploads" ON storage.objects;
DROP POLICY IF EXISTS "Allow public viewing" ON storage.objects;
DROP POLICY IF EXISTS "Public Access id-cards" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated Insert id-cards" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated Update id-cards" ON storage.objects;
DROP POLICY IF EXISTS "Individual User Access" ON storage.objects;

-- 4. CREATE NEW PERMISSIVE POLICIES

-- Allow ANYONE to view files (Public Read)
CREATE POLICY "Public Read Access"
ON storage.objects FOR SELECT
USING ( bucket_id IN ('id-cards', 'avatars') );

-- Allow AUTHENTICATED users to upload files
CREATE POLICY "Authenticated Upload Access"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK ( bucket_id IN ('id-cards', 'avatars') );

-- Allow users to update their own files
CREATE POLICY "Owner Update Access"
ON storage.objects FOR UPDATE
TO authenticated
USING ( auth.uid() = owner );

-- Allow users to delete their own files
CREATE POLICY "Owner Delete Access"
ON storage.objects FOR DELETE
TO authenticated
USING ( auth.uid() = owner );

-- ==========================================
-- END OF SCRIPT
-- ==========================================
