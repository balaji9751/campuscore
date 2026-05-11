/**
 * Supabase Service Configuration
 * This file handles the connection to Supabase and provides helper functions
 * for authentication and database operations.
 */

import { createClient, SupabaseClient, Session, User as SupabaseUser } from '@supabase/supabase-js';

// Supabase configuration
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://enajgummeqasddgjwbax.supabase.co';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVuYWpndW1tZXFhc2RkZ2p3YmF4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU5NjU4MzIsImV4cCI6MjA4MTU0MTgzMn0.ngXm-EwcGKd5sJUkPI6A6ODiOvRaKXrDw3317GIMre4';

// Validate configuration
if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    console.warn(
        '⚠️ Supabase configuration missing. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env.local file.'
    );
}

// Create Supabase client instance
export const supabase: SupabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
    },
});

// =====================
// AUTHENTICATION HELPERS
// =====================

/**
 * Sign up a new user with email and password
 */
export const signUp = async (email: string, password: string, metadata?: Record<string, any>) => {
    const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
            data: metadata,
        },
    });

    if (error) throw error;
    return data;
};

/**
 * Sign in with email and password
 */
export const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
    });

    if (error) throw error;
    return data;
};

/**
 * Sign out the current user
 */
export const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
};

/**
 * Get the current session
 */
export const getSession = async (): Promise<Session | null> => {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    return data.session;
};

/**
 * Get the current user
 */
export const getCurrentUser = async (): Promise<SupabaseUser | null> => {
    const { data, error } = await supabase.auth.getUser();
    if (error) throw error;
    return data.user;
};

/**
 * Reset password for a user
 */
export const resetPassword = async (email: string) => {
    const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
    });

    if (error) throw error;
    return data;
};

/**
 * Update user password
 */
export const updatePassword = async (newPassword: string) => {
    const { data, error } = await supabase.auth.updateUser({
        password: newPassword,
    });

    if (error) throw error;
    return data;
};

// =====================
// DATABASE HELPERS
// =====================

/**
 * Fetch all records from a table
 */
export const fetchAll = async <T>(tableName: string): Promise<T[]> => {
    const { data, error } = await supabase.from(tableName).select('*');

    if (error) throw error;
    return data as T[];
};

/**
 * Fetch a single record by ID
 */
export const fetchById = async <T>(tableName: string, id: string): Promise<T | null> => {
    const { data, error } = await supabase.from(tableName).select('*').eq('id', id).single();

    if (error) throw error;
    return data as T;
};

/**
 * Insert a new record
 */
export const insertRecord = async <T>(tableName: string, record: Partial<T>): Promise<T> => {
    const { data, error } = await supabase.from(tableName).insert(record).select().single();

    if (error) throw error;
    return data as T;
};

/**
 * Update a record by ID
 */
export const updateRecord = async <T>(tableName: string, id: string, updates: Partial<T>): Promise<T> => {
    const { data, error } = await supabase.from(tableName).update(updates).eq('id', id).select().single();

    if (error) throw error;
    return data as T;
};

/**
 * Delete a record by ID
 */
export const deleteRecord = async (tableName: string, id: string): Promise<void> => {
    const { error } = await supabase.from(tableName).delete().eq('id', id);

    if (error) throw error;
};

/**
 * Custom query with filters
 */
export const queryWithFilters = async <T>(
    tableName: string,
    filters: { column: string; value: any; operator?: string }[]
): Promise<T[]> => {
    let query = supabase.from(tableName).select('*');

    filters.forEach(({ column, value, operator = 'eq' }) => {
        query = (query as any)[operator](column, value);
    });

    const { data, error } = await query;

    if (error) throw error;
    return data as T[];
};

// =====================
// STORAGE HELPERS
// =====================

/**
 * Upload a file to Supabase Storage
 */
export const uploadFile = async (bucket: string, path: string, file: File) => {
    const { data, error } = await supabase.storage.from(bucket).upload(path, file, {
        cacheControl: '3600',
        upsert: false,
    });

    if (error) throw error;
    return data;
};

/**
 * Get public URL for a file
 */
export const getPublicUrl = (bucket: string, path: string): string => {
    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    return data.publicUrl;
};

/**
 * Delete a file from storage
 */
export const deleteFile = async (bucket: string, paths: string[]) => {
    const { error } = await supabase.storage.from(bucket).remove(paths);
    if (error) throw error;
};

// =====================
// REALTIME HELPERS
// =====================

/**
 * Subscribe to realtime changes on a table
 */
export const subscribeToTable = (
    tableName: string,
    callback: (payload: any) => void
) => {
    return supabase
        .channel(`public:${tableName}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: tableName }, callback)
        .subscribe();
};

/**
 * Unsubscribe from a channel
 */
export const unsubscribe = (channel: ReturnType<typeof supabase.channel>) => {
    supabase.removeChannel(channel);
};


// =====================
// CHAT HELPERS
// =====================

/**
 * Send a chat message
 */
export const sendMessage = async (
    senderId: string,
    receiverId: string,
    content: string,
    mediaUrl?: string,
    mediaType: 'text' | 'image' | 'video' | 'audio' | 'file' = 'text'
) => {
    const { data, error } = await supabase
        .from('messages')
        .insert([{
            sender_id: senderId,
            receiver_id: receiverId,
            content,
            media_url: mediaUrl,
            media_type: mediaType
        }])
        .select()
        .single();

    if (error) throw error;
    return data;
};

/**
 * Fetch messages between two users
 */
export const fetchMessages = async (userId1: string, userId2: string) => {
    const { data, error } = await supabase
        .from('messages')
        .select('*')
        .or(`and(sender_id.eq.${userId1},receiver_id.eq.${userId2}),and(sender_id.eq.${userId2},receiver_id.eq.${userId1})`)
        .order('created_at', { ascending: true });

    if (error) throw error;
    return data;
};

/**
 * Fetch all messages for a user (both sent and received)
 */
export const fetchAllUserMessages = async (userId: string) => {
    const { data, error } = await supabase
        .from('messages')
        .select(`
            *,
            sender:sender_id(name, avatar),
            receiver:receiver_id(name, avatar)
        `)
        .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
        .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
};

/**
 * Fetch unread message counts grouped by sender
 */
export const fetchUnreadMessageCounts = async (userId: string) => {
    const { data, error } = await supabase
        .from('messages')
        .select('sender_id')
        .eq('receiver_id', userId)
        .eq('is_read', false);

    if (error) throw error;

    const counts: Record<string, number> = {};
    data?.forEach(msg => {
        counts[msg.sender_id] = (counts[msg.sender_id] || 0) + 1;
    });
    return counts;
};

/**
 * Mark all messages from a specific sender to the current user as read
 */
export const markAllMessagesAsRead = async (receiverId: string, senderId: string) => {
    const { error } = await supabase
        .from('messages')
        .update({ is_read: true })
        .eq('receiver_id', receiverId)
        .eq('sender_id', senderId)
        .eq('is_read', false);

    if (error) throw error;
};

/**
 * Subscribe to new messages for the current user
 */
export const subscribeToMessages = (
    currentUserId: string,
    callback: (payload: any) => void
) => {
    return supabase
        .channel('public:messages')
        .on(
            'postgres_changes',
            {
                event: 'INSERT',
                schema: 'public',
                table: 'messages',
                filter: `receiver_id=eq.${currentUserId}`
            },
            callback
        )
        .subscribe();
};

/**
 * Upload chat media
 */
export const uploadChatMedia = async (file: File) => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Math.random().toString(36).substring(2)}.${fileExt}`;
    const filePath = `${fileName}`; // Just put in root of bucket for simplicity

    const { data, error } = await supabase.storage
        .from('chat-media')
        .upload(filePath, file);

    if (error) throw error;

    // transform path to public url
    const { data: { publicUrl } } = supabase.storage
        .from('chat-media')
        .getPublicUrl(filePath);

    return publicUrl;
};


// Export types for convenience
export type { Session, SupabaseUser };
