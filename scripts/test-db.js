
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://enajgummeqasddgjwbax.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVuYWpndW1tZXFhc2RkZ2p3YmF4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU5NjU4MzIsImV4cCI6MjA4MTU0MTgzMn0.ngXm-EwcGKd5sJUkPI6A6ODiOvRaKXrDw3317GIMre4';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testConnection() {
    console.log("Testing connection...");

    // 1. Check if we can connect
    const { data: { session }, error: authError } = await supabase.auth.getSession();
    if (authError) {
        console.error("Auth Error:", authError.message);
    } else {
        console.log("Auth connection successful.");
    }

    // 2. Check if 'profiles' table exists by trying to select from it
    const { data, error } = await supabase.from('profiles').select('count', { count: 'exact', head: true });

    if (error) {
        console.error("Database Error Full:", JSON.stringify(error, null, 2));
        if (error.code === '42P01') {
            console.error("\nCRITICAL: The 'profiles' table does not exist. You MUST run the SQL schema in the Supabase Dashboard.");
        }
    } else {
        console.log("'profiles' table exists and is accessible.");
    }
}

testConnection();
