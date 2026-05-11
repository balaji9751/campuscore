
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://enajgummeqasddgjwbax.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVuYWpndW1tZXFhc2RkZ2p3YmF4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU5NjU4MzIsImV4cCI6MjA4MTU0MTgzMn0.ngXm-EwcGKd5sJUkPI6A6ODiOvRaKXrDw3317GIMre4';

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkStudentData() {
    const email = 'balajisakthivel880@gmail.com';
    console.log(`Checking data for: ${email}`);

    // Login to get token
    const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
        email: email,
        password: '123456'
    });

    if (loginError) {
        console.error("Login failed:", loginError.message);
        return;
    }

    const userId = loginData.user.id;
    console.log("Logged in. User ID:", userId);

    // 2. Fetch Profile
    const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

    if (profileError) console.error("Profile Error:", profileError);
    else console.log("Profile Data:", profile);

    // 3. Fetch Student Data
    const { data: student, error: studentError } = await supabase
        .from('students')
        .select('*')
        .eq('profile_id', userId)
        .single();

    if (studentError) {
        console.error("Student Data Error:", studentError);
        console.log("Tip: If error is 'PGRST116', it means no student row exists.");
    } else {
        console.log("\n=== STUDENT DATA ===");
        console.log("Department:", student.department);
        console.log("Batch:", student.batch);
        console.log("ID Card URL (DB Column 'id_card_url'):", student.id_card_url);

        if (!student.id_card_url) {
            console.error("\n[!] 'id_card_url' is EMPTY or NULL. The save didn't work.");
        } else {
            console.log("\n[OK] Database has the URL.");
        }
    }
}

checkStudentData();
