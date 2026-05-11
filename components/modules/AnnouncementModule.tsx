import React, { useState, useEffect } from 'react';
import { Megaphone, Calendar, Clock, ChevronRight, Bell } from 'lucide-react';
import { supabase } from '../../services/supabaseService';

export const AnnouncementModule: React.FC<{ userId: string }> = ({ userId }) => {
    const [announcements, setAnnouncements] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchAnnouncements();
    }, [userId]);

    const fetchAnnouncements = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('notifications')
                .select('*')
                .eq('user_id', userId)
                .eq('type', 'ANNOUNCEMENT')
                .order('created_at', { ascending: false });

            if (error) throw error;
            setAnnouncements(data || []);
        } catch (err) {
            console.error('Error fetching announcements:', err);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl shadow-sm border border-slate-100 italic text-slate-400">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500 mb-4"></div>
                Loading latest news...
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header Area */}
            <div className="bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 rounded-3xl p-8 text-white relative overflow-hidden shadow-xl shadow-indigo-200">
                <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div>
                        <h2 className="text-3xl font-bold flex items-center gap-3">
                            <Megaphone className="animate-bounce" size={32} />
                            Campus Circulars
                        </h2>
                        <p className="text-indigo-100 mt-2 max-w-md">Stay updated with the latest official announcements and event notifications from the administration.</p>
                    </div>
                    <div className="bg-white/10 backdrop-blur-md px-6 py-4 rounded-2xl border border-white/20">
                        <div className="text-xs font-bold text-indigo-100 uppercase tracking-widest mb-1">Latest Update</div>
                        <div className="text-sm font-semibold truncate max-w-[200px]">
                            {announcements.length > 0 ? announcements[0].title : 'No new notices'}
                        </div>
                    </div>
                </div>
                {/* Decorative Pattern */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl"></div>
                <div className="absolute bottom-0 left-0 w-48 h-48 bg-purple-400/10 rounded-full translate-y-1/2 -translate-x-1/4 blur-2xl"></div>
            </div>

            {/* Announcements List */}
            {announcements.length === 0 ? (
                <div className="bg-white rounded-2xl p-20 text-center border-2 border-dashed border-slate-100">
                    <div className="w-16 h-16 bg-slate-50 text-slate-300 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Bell size={32} />
                    </div>
                    <h3 className="text-lg font-bold text-slate-800">No Announcements Found</h3>
                    <p className="text-slate-500 max-w-xs mx-auto mt-2">Check back later for official notices and updates from the college administration.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-4">
                    {announcements.map((announcement) => (
                        <div
                            key={announcement.id}
                            className="group bg-white rounded-2xl p-6 border border-slate-200 hover:border-orange-500 hover:shadow-xl hover:shadow-orange-500/5 transition-all duration-300"
                        >
                            <div className="flex flex-col md:flex-row gap-6">
                                <div className="md:w-48 shrink-0 flex flex-col gap-2">
                                    <div className="flex items-center gap-2 text-[10px] font-bold text-orange-600 uppercase tracking-widest bg-orange-50 px-3 py-1 rounded-full self-start">
                                        <Calendar size={12} />
                                        {new Date(announcement.created_at).toLocaleDateString()}
                                    </div>
                                    <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest px-3">
                                        <Clock size={12} />
                                        {new Date(announcement.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })}
                                    </div>
                                </div>
                                <div className="flex-1">
                                    <h3 className="text-xl font-bold text-slate-800 group-hover:text-orange-600 transition-colors mb-2">
                                        {announcement.title}
                                    </h3>
                                    <div className="text-slate-600 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-100 whitespace-pre-wrap">
                                        {announcement.message || announcement.content || 'No description provided.'}
                                    </div>
                                </div>
                                <div className="flex items-center justify-center">
                                    <div className="p-3 bg-slate-50 rounded-full text-slate-300 group-hover:text-orange-500 group-hover:bg-orange-50 transition-all">
                                        <ChevronRight size={20} />
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};
