-- Function to get distinct working days count bypassing RLS
CREATE OR REPLACE FUNCTION get_working_days()
RETURNS TABLE (date DATE) AS $$
BEGIN
    RETURN QUERY SELECT DISTINCT attendance.date FROM attendance;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Explicitly grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION get_working_days() TO authenticated;

-- Usage: supabase.rpc('get_working_days')
