-- Instructions:
-- 1. Run this script in your Supabase SQL Editor.
-- 2. It will find the user 'balaji@gmail.com' and update their role to 'ADMIN'.

UPDATE public.profiles
SET role = 'ADMIN'
WHERE email = 'balaji@gmail.com';

-- Verification:
SELECT * FROM public.profiles WHERE role = 'ADMIN';
