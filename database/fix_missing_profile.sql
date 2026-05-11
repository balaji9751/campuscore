-- Fix for "Failed to load user profile" error
-- This script creates a profile for existing auth users that don't have one

-- Step 1: Get the user ID from auth.users
-- Replace 'balajisakthivel8800@gmail.com' with your actual email
SELECT id, email FROM auth.users WHERE email = 'balajisakthivel8800@gmail.com';

-- Step 2: Insert profile manually (REPLACE the id below with the one from Step 1)
-- Example id: 'abc123-def456-ghi789'
INSERT INTO public.profiles (id, email, name, role, phone, avatar, student_id, staff_id)
VALUES (
    'YOUR_USER_ID_FROM_STEP_1_HERE',  -- Replace with actual UUID
    'balajisakthivel8800@gmail.com',
    'Balaji Sakthivel M',
    'STAFF',
    NULL,
    'https://ui-avatars.com/api/?name=Balaji%20Sakthivel%20M&background=random',
    NULL,
    'STAFF001'  -- Optional: assign a staff ID
)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    role = EXCLUDED.role;

-- Step 3: Insert corresponding staff record
INSERT INTO public.staff (profile_id, employee_id, department, designation, joining_date)
VALUES (
    'YOUR_USER_ID_FROM_STEP_1_HERE',  -- Same UUID
    'STAFF001',
    'Computer Science',
    'Assistant Professor',
    CURRENT_DATE
)
ON CONFLICT (profile_id) DO NOTHING;

-- ALTERNATIVE: Auto-fix for ALL auth users missing profiles
-- Uncomment the block below to create profiles for all auth users without profiles
/*
INSERT INTO public.profiles (id, email, name, role)
SELECT 
    au.id, 
    au.email, 
    COALESCE(au.raw_user_meta_data->>'name', 'User'),
    COALESCE(au.raw_user_meta_data->>'role', 'STUDENT')
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.id
WHERE p.id IS NULL;
*/
