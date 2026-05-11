-- ================================================
-- SYSTEM USER DIRECTORY (SQL QUERY)
-- Run this in Supabase SQL Editor to see all names
-- ================================================

SELECT 
    p.id as user_id,
    p.name,
    p.email,
    p.role,
    p.phone,
    p.department,
    p.created_at
FROM public.profiles p
ORDER BY p.role, p.name;

-- Note: In the Supabase "Authentication" tab, names are usually hidden
-- because they are stored in the "public.profiles" table, not the internal Auth table.
-- Use the "Table Editor" on "profiles" or this SQL to see names.
