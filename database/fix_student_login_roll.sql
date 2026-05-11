CREATE OR REPLACE FUNCTION public.get_student_email_by_roll_no(p_roll_no TEXT)
RETURNS TEXT AS $$
DECLARE
    v_email TEXT;
BEGIN
    SELECT p.email INTO v_email
    FROM public.students s
    JOIN public.profiles p ON s.profile_id = p.id
    WHERE LOWER(s.roll_number) = LOWER(p_roll_no);
    
    RETURN v_email;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.get_student_email_by_roll_no(TEXT) TO anon, authenticated;
