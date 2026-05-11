-- Table to store active attendance tokens for 10-second refreshes
CREATE TABLE IF NOT EXISTS attendance_tokens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    staff_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    token TEXT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(staff_id) -- Only one active token per staff member
);

-- RLS for attendance_tokens
ALTER TABLE attendance_tokens ENABLE ROW LEVEL SECURITY;

-- Staff can manage their own tokens
CREATE POLICY "Staff can manage own tokens" ON attendance_tokens
    FOR ALL USING (auth.uid() = staff_id);

-- Students can read tokens to validate (or we can do this via an RPC/server function)
-- For now, allow all authenticated users to read tokens for simple validation
CREATE POLICY "Everyone can read tokens" ON attendance_tokens
    FOR SELECT USING (auth.role() = 'authenticated');
