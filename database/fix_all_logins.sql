-- ==========================================
-- COMPREHENSIVE LOGIN FIX SCRIPT
-- This script diagnoses and fixes all common login issues
-- ==========================================

-- STEP 1: Check which auth users exist
SELECT 
    id, 
    email,
    raw_user_meta_data->>'role' as intended_role,
    raw_user_meta_data->>'name' as intended_name,
    created_at
FROM auth.users
ORDER BY created_at DESC;

-- STEP 2: Check which profiles exist
SELECT id, email, name, role, student_id, staff_id FROM public.profiles;

-- STEP 3: Find auth users WITHOUT profiles (the main issue)
SELECT 
    au.id, 
    au.email,
    au.raw_user_meta_data->>'role' as role,
    au.raw_user_meta_data->>'name' as name
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.id
WHERE p.id IS NULL;

-- STEP 4: AUTO-CREATE MISSING PROFILES FOR ALL AUTH USERS
-- This fixes the "Failed to load user profile" error
INSERT INTO public.profiles (id, email, name, role, phone, avatar, student_id, staff_id)
SELECT 
    au.id, 
    au.email,
    COALESCE(au.raw_user_meta_data->>'name', split_part(au.email, '@', 1)),
    COALESCE(au.raw_user_meta_data->>'role', 'STUDENT'),
    au.raw_user_meta_data->>'phone',
    COALESCE(
        au.raw_user_meta_data->>'avatar',
        'https://ui-avatars.com/api/?name=' || COALESCE(au.raw_user_meta_data->>'name', split_part(au.email, '@', 1)) || '&background=random'
    ),
    CASE WHEN COALESCE(au.raw_user_meta_data->>'role', 'STUDENT') = 'STUDENT' 
         THEN 'STU' || LPAD((ROW_NUMBER() OVER (ORDER BY au.created_at))::text, 4, '0')
         ELSE NULL 
    END,
    CASE WHEN COALESCE(au.raw_user_meta_data->>'role', 'STUDENT') = 'STAFF' 
         THEN 'STAFF' || LPAD((ROW_NUMBER() OVER (ORDER BY au.created_at))::text, 3, '0')
         ELSE NULL 
    END
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.id
WHERE p.id IS NULL
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    role = EXCLUDED.role,
    avatar = EXCLUDED.avatar;

-- STEP 5: Create corresponding student records for STUDENT profiles
INSERT INTO public.students (profile_id, roll_number, department, batch, admission_date)
SELECT 
    p.id,
    p.student_id,
    'General',
    '2024',
    CURRENT_DATE
FROM public.profiles p
LEFT JOIN public.students s ON s.profile_id = p.id
WHERE p.role = 'STUDENT' AND s.profile_id IS NULL;

-- STEP 6: Create corresponding staff records for STAFF profiles
INSERT INTO public.staff (profile_id, employee_id, department, designation, joining_date)
SELECT 
    p.id,
    p.staff_id,
    'General',
    'Faculty',
    CURRENT_DATE
FROM public.profiles p
LEFT JOIN public.staff s ON s.profile_id = p.id
WHERE p.role = 'STAFF' AND s.profile_id IS NULL;

-- STEP 7: Verify the fix
SELECT 'Auth Users' as table_name, COUNT(*) as count FROM auth.users
UNION ALL
SELECT 'Profiles', COUNT(*) FROM public.profiles
UNION ALL
SELECT 'Students', COUNT(*) FROM public.students
UNION ALL
SELECT 'Staff', COUNT(*) FROM public.staff;

-- SUCCESS MESSAGE
SELECT 'Login fix complete! All auth users now have profiles.' as status;
