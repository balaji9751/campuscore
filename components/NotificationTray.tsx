import React, { useState, useEffect } from 'react';
import { supabase } from '../services/supabaseService';
import { Bell, X, Check, Trash2, Info, AlertTriangle, CheckCircle, AlertCircle } from 'lucide-react';

interface Notification {
    id: string;
    recipient_id: string;
    type: 'INFO' | 'SUCCESS' | 'WARNING' | 'ERROR';
    title: string;
    content: string;
    is_read: boolean;
    created_at: string;
}

interface NotificationTrayProps {
    userId: string;
    isOpen: boolean;
    onClose: () => void;
}

export const NotificationTray: React.FC<NotificationTrayProps> = ({ userId, isOpen, onClose }) => {
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (isOpen) {
            fetchNotifications();
        }

        // Subscribe to real-time notifications
        const channel = supabase
            .channel('public:notifications')
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'notifications',
                    filter: `recipient_id=eq.${userId}`
                },
                (payload) => {
                    setNotifications(prev => [payload.new as Notification, ...prev]);
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [isOpen, userId]);

    const fetchNotifications = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('notifications')
                .select('*')
                .eq('recipient_id', userId)
                .order('created_at', { ascending: false })
                .limit(20);

            if (error) throw error;
            setNotifications(data || []);
        } catch (err) {
            console.error('Error fetching notifications:', err);
        } finally {
            setLoading(false);
        }
    };

    const markAsRead = async (id: string) => {
        try {
            const { error } = await supabase
                .from('notifications')
                .update({ is_read: true })
                .eq('id', id);
            if (error) throw error;
            setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
        } catch (err) {
            console.error('Error marking notification as read:', err);
        }
    };

    const deleteNotification = async (id: string) => {
        try {
            const { error } = await supabase
                .from('notifications')
                .delete()
                .eq('id', id);
            if (error) throw error;
            setNotifications(prev => prev.filter(n => n.id !== id));
        } catch (err) {
            console.error('Error deleting notification:', err);
        }
    };

    const markAllAsRead = async () => {
        try {
            const { error } = await supabase
                .from('notifications')
                .update({ is_read: true })
                .eq('recipient_id', userId)
                .eq('is_read', false);
            if (error) throw error;
            setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
        } catch (err) {
            console.error('Error marking all as read:', err);
        }
    };

    const clearAll = async () => {
        if (!confirm('Are you sure you want to clear all notifications?')) return;
        try {
            const { error } = await supabase
                .from('notifications')
                .delete()
                .eq('recipient_id', userId);
            if (error) throw error;
            setNotifications([]);
        } catch (err) {
            console.error('Error clearing notifications:', err);
        }
    };

    const getIcon = (type: string) => {
        switch (type) {
            case 'SUCCESS': return <CheckCircle size={18} className="text-green-500" />;
            case 'WARNING': return <AlertTriangle size={18} className="text-orange-500" />;
            case 'ERROR': return <AlertCircle size={18} className="text-red-500" />;
            default: return <Info size={18} className="text-blue-500" />;
        }
    };

    if (!isOpen) return null;

    return (
        <div className="absolute right-0 top-16 w-80 md:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 animate-in fade-in slide-in-from-top-4 duration-300">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                    <h3 className="font-bold text-slate-800">Notifications</h3>
                    <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Recent Updates</p>
                </div>
                <div className="flex gap-2">
                    <button onClick={markAllAsRead} className="p-2 text-slate-400 hover:text-blue-600 transition-colors" title="Mark all as read">
                        <Check size={18} />
                    </button>
                    <button onClick={clearAll} className="p-2 text-slate-400 hover:text-red-600 transition-colors" title="Clear all">
                        <Trash2 size={18} />
                    </button>
                    <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 transition-colors">
                        <X size={18} />
                    </button>
                </div>
            </div>

            <div className="max-h-[400px] overflow-y-auto">
                {loading && notifications.length === 0 ? (
                    <div className="p-8 text-center text-slate-400 text-sm">
                        <div className="animate-spin w-6 h-6 border-2 border-orange-500 border-t-transparent rounded-full mx-auto mb-2"></div>
                        Syncing updates...
                    </div>
                ) : notifications.length === 0 ? (
                    <div className="p-12 text-center">
                        <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-3">
                            <Bell className="text-slate-300" size={24} />
                        </div>
                        <p className="text-sm font-medium text-slate-500">All caught up!</p>
                        <p className="text-xs text-slate-400">No new notifications at the moment.</p>
                    </div>
                ) : (
                    <div className="divide-y divide-slate-50">
                        {notifications.map((n) => (
                            <div key={n.id} className={`p-4 hover:bg-slate-50 transition-colors flex gap-3 relative ${!n.is_read ? 'bg-orange-50/30' : ''}`}>
                                {!n.is_read && <div className="absolute left-0 top-0 bottom-0 w-1 bg-orange-500"></div>}
                                <div className="mt-1">{getIcon(n.type)}</div>
                                <div className="flex-1">
                                    <div className="flex justify-between items-start">
                                        <h4 className={`text-sm ${!n.is_read ? 'font-bold' : 'font-medium'} text-slate-800`}>{n.title}</h4>
                                        <span className="text-[10px] text-slate-400 font-medium">
                                            {new Date(n.created_at).toLocaleDateString()} {new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })}
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-600 mt-1 line-clamp-2">{n.content}</p>
                                    <div className="flex gap-4 mt-2">
                                        {!n.is_read && (
                                            <button onClick={() => markAsRead(n.id)} className="text-[10px] font-bold text-blue-600 hover:underline uppercase">Mark Read</button>
                                        )}
                                        <button onClick={() => deleteNotification(n.id)} className="text-[10px] font-bold text-slate-400 hover:text-red-600 uppercase">Delete</button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <div className="p-3 border-t border-slate-50 bg-slate-50/50 rounded-b-2xl text-center">
                <button onClick={onClose} className="text-xs font-bold text-slate-500 hover:text-slate-700">View All activity</button>
            </div>
        </div>
    );
};
