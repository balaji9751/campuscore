import emailjs from '@emailjs/browser';

// Configuration
// You can move these to .env later: VITE_EMAILJS_SERVICE_ID, VITE_EMAILJS_TEMPLATE_ID, VITE_EMAILJS_PUBLIC_KEY
const SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID || 'mock_service_id';
const TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID || 'mock_template_id';
const PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY || 'mock_public_key';
const ADMIN_EMAIL = import.meta.env.VITE_ADMIN_EMAIL || 'balajisakthivel880@gmail.com';

interface EmailParams {
    to_name: string;
    to_email: string;
    staff_id: string;
    password: string;
    login_url: string;
}

/**
 * Send staff login credentials via Email
 */
export const sendStaffCredentials = async (
    email: string,
    name: string,
    staffId: string,
    password: string
): Promise<boolean> => {
    console.log(`[EmailService] Preparing to send credentials to ${email}...`);

    // Validates if we have real keys or should start in mock mode
    const isMockMode = SERVICE_ID === 'mock_service_id';

    if (isMockMode) {
        console.log(`
        ----------------------------------------------------
        [MOCK EMAIL SENT]
        To: ${name} <${email}>
        Subject: Welcome to Campus ERP
        
        Hello ${name},
        
        Your account has been created.
        User ID (Staff ID): ${staffId}
        Password: ${password}
        
        Login here: ${window.location.origin}
        ----------------------------------------------------
        `);
        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 1000));
        return true;
    }

    try {
        const templateParams = {
            to_name: name,
            to_email: email,
            name: name, // Added to match dashboard
            email: email, // Added to match dashboard
            subject: 'Welcome to Campus ERP - Your Login Credentials',
            message: `Your account has been created. Use the credentials below to login.
            
            User ID: ${staffId}
            Password: ${password}`,
            staff_id: staffId,
            password: password,
            login_url: window.location.origin,
            reply_to: ADMIN_EMAIL,
            admin_cc: ADMIN_EMAIL
        };

        const response = await emailjs.send(SERVICE_ID, TEMPLATE_ID, templateParams, PUBLIC_KEY);

        if (response.status === 200) {
            console.log('[EmailService] Email sent successfully!', response);
            return true;
        } else {
            console.warn('[EmailService] Unexpected response status:', response);
            return false;
        }
    } catch (error) {
        console.error('[EmailService] Failed to send email:', error);
        return false;
    }
};

/**
 * Send notification about updated Staff ID
 */
export const sendStaffIdUpdate = async (
    email: string,
    name: string,
    newStaffId: string
): Promise<boolean> => {
    console.log(`[EmailService] Sending ID update to ${email}...`);

    const isMockMode = SERVICE_ID === 'mock_service_id';

    if (isMockMode) {
        console.log(`
        ----------------------------------------------------
        [MOCK EMAIL SENT - ID UPDATE]
        To: ${name} <${email}>
        Subject: Your Staff ID has been updated
        
        Hello ${name},
        
        Your Staff ID has been updated by the administrator.
        
        New Staff ID: ${newStaffId}
        Password: (Use your existing password)
        
        Login here: ${window.location.origin}
        ----------------------------------------------------
        `);
        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 1000));
        return true;
    }

    try {
        const templateParams = {
            to_name: name,
            to_email: email,
            staff_id: newStaffId,
            password: "(Use your existing password)",
            login_url: window.location.origin,
            reply_to: ADMIN_EMAIL,
            admin_cc: ADMIN_EMAIL,
            message: `Your Staff ID has been updated to: ${newStaffId}. Please use this new ID to login with your existing password.`
        };

        const response = await emailjs.send(SERVICE_ID, TEMPLATE_ID, templateParams, PUBLIC_KEY);

        if (response.status === 200) {
            console.log('[EmailService] ID Update email sent successfully!', response);
            return true;
        } else {
            console.warn('[EmailService] Unexpected response status:', response);
            return false;
        }
    } catch (error) {
        console.error('[EmailService] Failed to send ID update email:', error);
        return false;
    }
};
/**
 * Send student login credentials via Email
 */
export const sendStudentCredentials = async (
    email: string,
    name: string,
    rollNumber: string,
    password: string
): Promise<boolean> => {
    console.log(`[EmailService] Preparing to send student credentials to ${email}...`);

    const isMockMode = SERVICE_ID === 'mock_service_id';

    if (isMockMode) {
        console.log(`
        ----------------------------------------------------
        [MOCK EMAIL SENT - STUDENT]
        To: ${name} <${email}>
        Subject: Welcome to Campus ERP - Student Portal
        
        Hello ${name},
        
        Your student account has been created.
        
        User ID (Roll Number): ${rollNumber}
        Password: ${password}
        
        Login here: ${window.location.origin}
        ----------------------------------------------------
        `);
        await new Promise(resolve => setTimeout(resolve, 1000));
        return true;
    }

    try {
        const templateParams = {
            to_name: name,
            to_email: email,
            name: name, // Added to match dashboard
            email: email, // Added to match dashboard
            subject: 'Welcome to Campus ERP - Your Student Login Credentials',
            message: `Your student account has been successfully created.
            
            User ID: ${rollNumber}
            Password: ${password}`,
            staff_id: rollNumber, // Using staff_id key for consistency with template
            password: password,
            login_url: window.location.origin,
            reply_to: ADMIN_EMAIL,
            admin_cc: ADMIN_EMAIL
        };

        const response = await emailjs.send(SERVICE_ID, TEMPLATE_ID, templateParams, PUBLIC_KEY);

        if (response.status === 200) {
            console.log('[EmailService] Student email sent successfully!', response);
            return true;
        }
    } catch (error) {
        console.error('[EmailService] Failed to send student email:', error);
        return false;
    }
};

/**
 * Send notification about updated password
 */
export const sendPasswordUpdate = async (
    email: string,
    name: string,
    newPassword: string
): Promise<boolean> => {
    console.log(`[EmailService] Sending password update notification to ${email}...`);

    const isMockMode = SERVICE_ID === 'mock_service_id';

    if (isMockMode) {
        console.log(`
        ----------------------------------------------------
        [MOCK EMAIL SENT - PASSWORD UPDATE]
        To: ${name} <${email}>
        Subject: Your Password has been updated
        
        Hello ${name},
        
        Your account password has been updated by the administrator.
        
        New Password: ${newPassword}
        
        Login here: ${window.location.origin}
        ----------------------------------------------------
        `);
        await new Promise(resolve => setTimeout(resolve, 1000));
        return true;
    }

    try {
        const templateParams = {
            to_name: name,
            to_email: email,
            subject: 'Security Alert - Your Password has been updated',
            message: `Your account password has been updated. Please use the new password below to login.`,
            staff_id: '(Password Update)',
            password: newPassword,
            login_url: window.location.origin,
            reply_to: ADMIN_EMAIL,
            admin_cc: ADMIN_EMAIL
        };

        const response = await emailjs.send(SERVICE_ID, TEMPLATE_ID, templateParams, PUBLIC_KEY);

        if (response.status === 200) {
            console.log('[EmailService] Password Update email sent successfully!', response);
            return true;
        } else {
            console.warn('[EmailService] Unexpected response status:', response);
            return false;
        }
    } catch (error) {
        console.error('[EmailService] Failed to send password update email:', error);
        return false;
    }
};

/**
 * Send notification to Admin about a new enrollment interest/lead
 */
export const sendLeadNotification = async (
    leadData: { name: string; email: string; phone: string; course: string; message?: string }
): Promise<boolean> => {
    console.log(`[EmailService] Sending lead notification to Admin...`);

    const isMockMode = SERVICE_ID === 'mock_service_id';

    if (isMockMode) {
        console.log(`
        ----------------------------------------------------
        [MOCK EMAIL SENT - NEW LEAD]
        To: Admin <${ADMIN_EMAIL}>
        Subject: New Enrollment Interest: ${leadData.name}
        
        Details:
        Name: ${leadData.name}
        Email: ${leadData.email}
        Phone: ${leadData.phone}
        Course: ${leadData.course}
        Message: ${leadData.message || 'No additional message'}
        ----------------------------------------------------
        `);
        return true;
    }

    try {
        const templateParams = {
            to_name: 'Administrator',
            to_email: ADMIN_EMAIL,
            name: leadData.name, // Added to match dashboard
            email: leadData.email, // Added to match dashboard
            subject: `New Lead: ${leadData.name} - ${leadData.course}`,
            message: `A new interest form has been submitted via the website.
            
            Name: ${leadData.name}
            Email: ${leadData.email}
            Phone: ${leadData.phone}
            Course: ${leadData.course}
            Message: ${leadData.message || 'N/A'}`,
            staff_id: '(Lead Notification)',
            password: 'N/A',
            login_url: window.location.origin,
            reply_to: leadData.email,
            admin_cc: ADMIN_EMAIL
        };

        const response = await emailjs.send(SERVICE_ID, TEMPLATE_ID, templateParams, PUBLIC_KEY);
        return response.status === 200;
    } catch (error) {
        console.error('[EmailService] Failed to send lead notification:', error);
        return false;
    }
};
