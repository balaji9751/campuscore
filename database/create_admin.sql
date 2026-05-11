-- =============================================
-- Create Admin User
-- Run this in Supabase SQL Editor
-- =============================================

-- First, create a user in Supabase Authentication:
-- Go to Dashboard → Authentication → Users → Add User
-- Email: admin@edunex.com
-- Password: admin123 (or any password you want)
-- Click "Create User"

-- After creating the auth user, copy their User UID from the Users list
-- Then run this query, replacing 'YOUR_USER_ID_HERE' with the actual UUID:

INSERT INTO profiles (id, email, name, role)
VALUES (
    'YOUR_USER_ID_HERE',  -- Replace with the UUID from Auth → Users
    'balabs@gmail.com',   -- Same email as above
    'balabs',         -- Display name
    'ADMIN'               -- Role: ADMIN, STAFF, or STUDENT
)
ON CONFLICT (id) DO UPDATE SET role = 'ADMIN';

-- =============================================
-- Quick Alternative: Promote existing user to Admin
-- =============================================
-- If you already have a user registered, just update their role:

-- UPDATE profiles 
-- SET role = 'ADMIN' 
-- WHERE email = 'your-existing-email@example.com';
