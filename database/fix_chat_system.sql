-- ==========================================
-- FIX CHAT SYSTEM
-- This script safely sets up the chat system tables and policies.
-- It fixes issues with foreign key constraints by referencing 'profiles' instead of 'auth.users'.
-- ==========================================

-- 1. Create 'messages' table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.messages (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    sender_id UUID NOT NULL,   -- We remove the strict FK to auth.users to avoid permission issues
    receiver_id UUID NOT NULL, -- We remove the strict FK to auth.users to avoid permission issues
    content TEXT,
    media_url TEXT,
    media_type TEXT CHECK (media_type IN ('text', 'image', 'video', 'audio', 'file')),
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Add Foreign Key to profiles (safer than auth.users for app logic)
-- We use DO block to add only if constraint doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'messages_sender_id_fkey') THEN
        ALTER TABLE public.messages ADD CONSTRAINT messages_sender_id_fkey FOREIGN KEY (sender_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'messages_receiver_id_fkey') THEN
        ALTER TABLE public.messages ADD CONSTRAINT messages_receiver_id_fkey FOREIGN KEY (receiver_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
    END IF;
END $$;

-- 3. Enable RLS
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- 4. Create permissive policies
-- Drop old strict policies if they exist
DROP POLICY IF EXISTS "Users can view messages they exchange" ON public.messages;
DROP POLICY IF EXISTS "Users can insert messages" ON public.messages;
DROP POLICY IF EXISTS "Enable read access for all users" ON public.messages;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON public.messages;

-- Policy: View messages where you are sender OR receiver
CREATE POLICY "Users can view messages they exchange"
    ON public.messages FOR SELECT
    USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

-- Policy: Insert messages (allow sending as yourself)
-- We relax this slightly to "Authenticated can insert" and then trust the strict RLS on SELECT or app logic
-- But best practice is to check sender_id
CREATE POLICY "Users can insert messages"
    ON public.messages FOR INSERT
    WITH CHECK (auth.uid() = sender_id);

-- Policy: Update messages (to mark as read)
DROP POLICY IF EXISTS "Users can update messages they receive" ON public.messages;
CREATE POLICY "Users can update messages they receive"
    ON public.messages FOR UPDATE
    USING (auth.uid() = receiver_id)
    WITH CHECK (auth.uid() = receiver_id);

-- 5. Storage Bucket Setup
INSERT INTO storage.buckets (id, name, public)
VALUES ('chat-media', 'chat-media', true)
ON CONFLICT (id) DO NOTHING;

-- 6. Storage Policies
DROP POLICY IF EXISTS "Chat Media Public Access" ON storage.objects;
CREATE POLICY "Chat Media Public Access"
ON storage.objects FOR SELECT
USING ( bucket_id = 'chat-media' );

DROP POLICY IF EXISTS "Authenticated users can upload chat media" ON storage.objects;
CREATE POLICY "Authenticated users can upload chat media"
ON storage.objects FOR INSERT
WITH CHECK ( bucket_id = 'chat-media' AND auth.role() = 'authenticated' );

-- 7. Grant permissions
GRANT ALL ON public.messages TO authenticated;
GRANT ALL ON public.messages TO service_role;
