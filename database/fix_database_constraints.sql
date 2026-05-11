-- ================================================
-- FIX DATABASE CONSTRAINTS FOR UPSERT
-- Adds missing unique constraints to profile_id
-- ================================================

-- 1. Ensure profile_id is unique in staff table
-- This allows .upsert() using profile_id as the conflict target
DO $$ 
BEGIN 
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'staff_profile_id_key'
    ) THEN
        ALTER TABLE staff ADD CONSTRAINT staff_profile_id_key UNIQUE (profile_id);
    END IF;
END $$;

-- 2. Ensure profile_id is unique in students table
DO $$ 
BEGIN 
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'students_profile_id_key'
    ) THEN
        ALTER TABLE students ADD CONSTRAINT students_profile_id_key UNIQUE (profile_id);
    END IF;
END $$;
