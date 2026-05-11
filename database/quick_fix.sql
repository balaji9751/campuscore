-- Quick diagnostic: Check if profiles exist for auth users
-- Run this first to see the problem

SELECT 
    'Auth user WITHOUT profile' as issue,
    au.email,
    au.raw_user_meta_data->>'role' as intended_role
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.id
WHERE p.id IS NULL;

-- If the above returns rows, those users can't login.
-- Run the fix below:

-- QUICK FIX: Create profiles for missing auth users
INSERT INTO public.profiles (id, email, name, role, avatar)
SELECT 
    au.id, 
    au.email,
    COALESCE(au.raw_user_meta_data->>'name', split_part(au.email, '@', 1)),
    COALESCE(au.raw_user_meta_data->>'role', 'STUDENT'),
    'https://ui-avatars.com/api/?name=' || COALESCE(au.raw_user_meta_data->>'name', split_part(au.email, '@', 1)) || '&background=random'
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.id
WHERE p.id IS NULL;

-- Verify fix worked
SELECT COUNT(*) as "Auth Users" FROM auth.users
UNION ALL
SELECT COUNT(*) as "Profiles" FROM public.profiles;
