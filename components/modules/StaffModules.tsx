import React, { useState, useEffect } from 'react';
import {
    CheckSquare, Plus, Trash2, Calendar, BookOpen, User,
    Upload, FileText, Download, DollarSign, Edit, Save,
    MoreVertical, Search, FileUp, Award, Briefcase, Calculator,
    Clock, CheckCircle2, AlertCircle, X, Loader2, PlusCircle, Edit2, Settings2, Eye, MessageSquare,
    Activity, MapPin, Check
} from 'lucide-react';
import { ToDoItem, User as UserType, SalarySlip, UserRole } from '../../types';
import { supabase, sendMessage, fetchAllUserMessages, fetchUnreadMessageCounts, markAllMessagesAsRead, subscribeToMessages } from '../../services/supabaseService';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ChatInterface } from '../ChatInterface';
import { StudentRegisterModal } from './AdminStudentManager';

// --- TYPES & INTERFACES ---
interface Student {
    id: string;
    name: string;
    student_id: string;
    email: string;
    phone?: string;
    avatar?: string;
    department?: string;
    year?: string;
    attendance?: number;
    fees?: number;
}

interface StudentMark {
    student_id: string;
    subject: string;
    iit1: number;
    iit2: number;
    assign1: number;
    assign2: number;
}

interface ExamScheduleSlot {
    date: string;
    time: string;
    venue: string;
}

// Helper to send system notifications
const triggerSystemNotification = async (userId: string, title: string, message: string, type: string = 'ALERT') => {
    try {
        await supabase.from('notifications').insert({
            user_id: userId,
            title,
            message,
            type,
            is_read: false
        });
    } catch (err) {
        console.error('Error triggering notification:', err);
    }
};

// --- STAT CARD COMPONENT ---
const StaffStatCard = ({ icon, label, value, color, subtitle }: { icon: React.ReactElement, label: string, value: any, color: 'blue' | 'green' | 'purple' | 'red', subtitle: string }) => {
    const variants = {
        blue: { bg: 'bg-blue-50', text: 'text-blue-600', accent: 'bg-blue-500', border: 'border-blue-100' },
        green: { bg: 'bg-green-50', text: 'text-green-600', accent: 'bg-green-500', border: 'border-green-100' },
        purple: { bg: 'bg-purple-50', text: 'text-purple-600', accent: 'bg-purple-500', border: 'border-purple-100' },
        red: { bg: 'bg-red-50', text: 'text-red-600', accent: 'bg-red-500', border: 'border-red-100' },
    };
    const style = variants[color];
    return (
        <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-200 hover:shadow-xl hover:scale-[1.02] transition-all duration-300 group relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-transparent to-slate-50 opacity-20 group-hover:scale-150 transition-transform duration-700" />
            <div className="flex justify-between items-start mb-6">
                <div className={`p-3 rounded-2xl ${style.bg} ${style.text} transition-all duration-300`}>
                    {React.cloneElement(icon, { size: 24 })}
                </div>
                <div className={`w-2 h-2 rounded-full ${style.accent} animate-pulse`} />
            </div>
            <h4 className="text-3xl font-black text-slate-900 tracking-tight mb-1">{value}</h4>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{label}</p>
            <p className="text-[10px] text-slate-500 mt-1">{subtitle}</p>
        </div>
    );
};

// --- STAFF DASHBOARD OVERVIEW ---
export const StaffDashboardOverview: React.FC<{ user: UserType, setActiveModule?: (m: string) => void }> = ({ user, setActiveModule }) => {
    // To-Do List State (CRUD)
    const [tasks, setTasks] = useState<ToDoItem[]>([]);
    const [newTask, setNewTask] = useState('');
    const [loadingTasks, setLoadingTasks] = useState(true);

    // Schedule State
    const [isEditingSchedule, setIsEditingSchedule] = useState(false);
    const [schedule, setSchedule] = useState<any[]>([]);
    const [loadingSchedule, setLoadingSchedule] = useState(true);
    const [attendanceStats, setAttendanceStats] = useState({
        workingDays: 0,
        sessionsHandled: 0,
        presentCount: 0,
        leaveCount: 0,
        history: [] as any[]
    });

    useEffect(() => {
        if (user) {
            fetchTasks();
            fetchSchedule();
            fetchAttendanceStats();
        }
    }, [user]);

    const fetchAttendanceStats = async () => {
        try {
            // 1. Get all distinct working days in the school using secure RPC
            let uniqueDates: string[] = [];
            const { data: rpcDates, error: rpcError } = await supabase.rpc('get_working_days');

            if (!rpcError && rpcDates) {
                uniqueDates = rpcDates.map((d: any) => d.date);
            } else {
                // Fallback: Use current visible records
                const { data: allAtt } = await supabase.from('attendance').select('date');
                uniqueDates = [...new Set(allAtt?.map(a => a.date) || [])];
            }

            // 2. Count sessions this staff handled (distinct dates in attendance where they were the faculty - assuming any student entry on their classes counts)
            // For now, let's just count their OWN attendance if it exists, or school days
            const { data: ownAtt } = await supabase
                .from('attendance')
                .select('date')
                .eq('profile_id', user.id)
                .eq('status', 'PRESENT');

            const staffPresentDays = [...new Set(ownAtt?.map(a => a.date) || [])].length;

            setAttendanceStats({
                workingDays: uniqueDates.length,
                sessionsHandled: staffPresentDays,
                presentCount: staffPresentDays,
                leaveCount: Math.max(0, uniqueDates.length - staffPresentDays),
                history: uniqueDates.sort().slice(-5)
            });
        } catch (err) {
            console.error('Error fetching staff attendance stats:', err);
        }
    };

    // Automatic status update every minute
    useEffect(() => {
        const timer = setInterval(() => {
            updateScheduleStatus();
        }, 60000);
        return () => clearInterval(timer);
    }, [schedule]);

    const fetchTasks = async () => {
        try {
            const { data, error } = await supabase
                .from('todos')
                .select('*')
                .eq('profile_id', user.id)
                .order('created_at', { ascending: false });

            if (error) throw error;
            setTasks(data || []);
        } catch (err) {
            console.error('Error fetching tasks:', err);
        } finally {
            setLoadingTasks(false);
        }
    };

    const addTask = async () => {
        if (!newTask.trim()) return;
        try {
            const { data, error } = await supabase
                .from('todos')
                .insert([{
                    profile_id: user.id,
                    text: newTask,
                    completed: false,
                    priority: 'MEDIUM'
                }])
                .select();

            if (error) throw error;
            if (data) setTasks([data[0], ...tasks]);
            setNewTask('');
        } catch (err) {
            console.error('Error adding task:', err);
            alert('Failed to add task');
        }
    };

    const toggleTask = async (id: string, currentStatus: boolean) => {
        try {
            const { error } = await supabase
                .from('todos')
                .update({ completed: !currentStatus })
                .eq('id', id);

            if (error) throw error;
            setTasks(tasks.map(t => t.id === id ? { ...t, completed: !currentStatus } : t));
        } catch (err) {
            console.error('Error toggling task:', err);
        }
    };

    const deleteTask = async (id: string) => {
        try {
            const { error } = await supabase
                .from('todos')
                .delete()
                .eq('id', id);

            if (error) throw error;
            setTasks(tasks.filter(t => t.id !== id));
        } catch (err) {
            console.error('Error deleting task:', err);
        }
    };

    const fetchSchedule = async () => {
        try {
            const { data, error } = await supabase
                .from('staff_schedule')
                .select('*')
                .eq('profile_id', user.id)
                .order('time_start', { ascending: true });

            if (error) throw error;

            if (!data || data.length === 0) {
                // Initialize with some default schedule if empty
                const defaults = [
                    { profile_id: user.id, day: 'Monday', time_start: '09:00:00', time_end: '10:00:00', class_name: 'II CSE - A', subject: 'Data Structures', room: 'LH-101' },
                    { profile_id: user.id, day: 'Monday', time_start: '10:00:00', time_end: '11:00:00', class_name: 'III CSE - B', subject: 'Compiler Design', room: 'LH-203' },
                ];
                setSchedule(defaults.map(d => ({ ...d, status: getStatus(d.time_start, d.time_end) })));
            } else {
                setSchedule(data.map(d => ({ ...d, status: getStatus(d.time_start, d.time_end) })));
            }
        } catch (err) {
            console.error('Error fetching schedule:', err);
        } finally {
            setLoadingSchedule(false);
        }
    };

    const getStatus = (start: string, end: string) => {
        const now = new Date();
        const currentTime = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();

        const parseToSeconds = (timeStr: string) => {
            if (!timeStr) return 0;
            // Handle AM/PM format if it slips in
            if (timeStr.toLowerCase().includes('am') || timeStr.toLowerCase().includes('pm')) {
                const [time, modifier] = timeStr.split(' ');
                let [hours, minutes] = time.split(':').map(Number);
                if (modifier.toLowerCase() === 'pm' && hours < 12) hours += 12;
                if (modifier.toLowerCase() === 'am' && hours === 12) hours = 0;
                return hours * 3600 + (minutes || 0) * 60;
            }
            // Standard 24h format
            const [h, m, s] = timeStr.split(':').map(Number);
            return (h || 0) * 3600 + (m || 0) * 60 + (s || 0);
        };

        const startTime = parseToSeconds(start);
        const endTime = parseToSeconds(end);

        if (currentTime > endTime) return 'COMPLETED';
        if (currentTime >= startTime && currentTime <= endTime) return 'ACTIVE';
        return 'UPCOMING';
    };

    const format12Hour = (timeStr: any) => {
        if (!timeStr) return '';
        const time = String(timeStr);

        // If already in 12h format with AM/PM
        if (time.toLowerCase().includes('am') || time.toLowerCase().includes('pm')) return time;

        const parts = time.split(':');
        if (parts.length < 2) return time;

        let hours = parseInt(parts[0], 10);
        const minutes = parts[1].substring(0, 2);
        const ampm = hours >= 12 ? 'PM' : 'AM';
        hours = hours % 12 || 12;

        return `${hours}:${minutes} ${ampm}`;
    };

    const updateScheduleStatus = () => {
        setSchedule(schedule.map(slot => ({
            ...slot,
            status: getStatus(slot.time_start, slot.time_end)
        })));
    };

    const saveSchedule = async () => {
        try {
            setLoadingSchedule(true);

            // 1. Delete existing schedule for this staff
            const { error: deleteError } = await supabase
                .from('staff_schedule')
                .delete()
                .eq('profile_id', user.id);

            if (deleteError) throw deleteError;

            // 2. Prepare data for insert (clean UI status)
            const dataToInsert = schedule.map(slot => ({
                profile_id: user.id,
                day: slot.day || 'Monday', // Default if missing
                time_start: slot.time_start,
                time_end: slot.time_end,
                class_name: slot.class_name,
                subject: slot.subject,
                room: slot.room || 'LH-101' // Default if missing
            }));

            // 3. Insert new schedule
            const { error: insertError } = await supabase
                .from('staff_schedule')
                .insert(dataToInsert);

            if (insertError) throw insertError;

            setIsEditingSchedule(false);
            alert("Schedule saved successfully!");
            fetchSchedule();
        } catch (err: any) {
            console.error('Error saving schedule:', err);
            alert(`Failed to save schedule: ${err.message}`);
        } finally {
            setLoadingSchedule(false);
        }
    };

    return (
        <div className="space-y-6">
            {/* 1. Premium Staff Greeting Banner */}
            <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-[2.5rem] p-10 text-white shadow-2xl relative overflow-hidden group">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-orange-500/10 via-transparent to-transparent opacity-50"></div>
                <div className="relative z-10">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[10px] font-bold uppercase tracking-widest text-orange-400 mb-6 backdrop-blur-md">
                        <Activity size={12} className="animate-pulse" /> Faculty Status: Active & Synced
                    </div>
                    <h2 className="text-4xl font-black mb-3 tracking-tight">
                        Welcome back, <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-orange-600">Prof. {user.name.split(' ')[0]}</span>
                    </h2>
                    <p className="text-slate-400 max-w-xl text-lg leading-relaxed mb-8">
                        You have <span className="text-white font-bold">{schedule.filter(s => s.status === 'UPCOMING' || s.status === 'ACTIVE').length} sessions</span> remaining for today. Your attendance records are up to date.
                    </p>

                    {/* Magic Buttons Grid */}
                    <div className="flex flex-wrap gap-2 md:gap-3">
                        <button
                            onClick={() => setActiveModule?.('attendance')}
                            className="px-4 py-2 md:px-5 md:py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl md:rounded-2xl text-[10px] md:text-xs font-black transition-all shadow-lg shadow-orange-500/20 flex items-center gap-2 group/btn"
                        >
                            <CheckCircle2 size={14} className="group-hover/btn:scale-110 transition-transform" /> Mark Attendance
                        </button>
                        <button
                            onClick={() => setActiveModule?.('staff-academics')}
                            className="px-4 py-2 md:px-5 md:py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl md:rounded-2xl text-[10px] md:text-xs font-black transition-all backdrop-blur-md border border-white/10 flex items-center gap-2"
                        >
                            <Award size={14} /> Update Marks
                        </button>
                        <button
                            onClick={() => setActiveModule?.('staff-finance')}
                            className="px-4 py-2 md:px-5 md:py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl md:rounded-2xl text-[10px] md:text-xs font-black transition-all backdrop-blur-md border border-white/10 flex items-center gap-2"
                        >
                            <FileText size={14} /> My Reports
                        </button>
                    </div>
                </div>
                <div className="absolute right-[-20px] bottom-[-40px] opacity-10 transform rotate-12 group-hover:rotate-0 transition-transform duration-700">
                    <BookOpen size={280} />
                </div>
            </div>

            {/* 2. Glassmorphic Stat Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
                <StaffStatCard
                    icon={<Briefcase />}
                    label="Working Days"
                    value={attendanceStats.workingDays}
                    color="blue"
                    subtitle="Academic Year"
                />
                <StaffStatCard
                    icon={<CheckCircle2 />}
                    label="Present Days"
                    value={attendanceStats.presentCount}
                    color="green"
                    subtitle="Verified Records"
                />
                <StaffStatCard
                    icon={<Activity />}
                    label="Attendance"
                    value={`${attendanceStats.workingDays > 0 ? Math.round((attendanceStats.presentCount / attendanceStats.workingDays) * 100) : 0}%`}
                    color="purple"
                    subtitle="Faculty Presence"
                />
                <StaffStatCard
                    icon={<Calendar />}
                    label="Pending Tasks"
                    value={tasks.filter(t => !t.completed).length}
                    color="red"
                    subtitle="To-Do Items"
                />
            </div>

            {/* 3. Schedule + Tasks Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left - Schedule */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                        <div className="p-6 bg-gradient-to-r from-slate-900 to-slate-800 text-white flex justify-between items-center">
                            <div>
                                <h3 className="font-bold text-lg flex items-center gap-2">
                                    <Calendar className="text-orange-500" size={20} /> Today's Schedule
                                </h3>
                                <p className="text-slate-400 text-[10px] md:text-xs mt-1">
                                    {user.department} Dept • {user.employee_id || 'STF-000'} • {new Date().toLocaleDateString()}
                                </p>
                            </div>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => isEditingSchedule ? saveSchedule() : setIsEditingSchedule(true)}
                                    className="px-3 py-1 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-bold transition-colors flex items-center gap-1"
                                >
                                    {isEditingSchedule ? <><Save size={14} /> Save</> : <><Edit size={14} /> Edit</>}
                                </button>
                                {isEditingSchedule && (
                                    <button
                                        onClick={() => {
                                            setSchedule([...schedule, {
                                                profile_id: user.id,
                                                day: 'Monday',
                                                time_start: '12:00:00',
                                                time_end: '13:00:00',
                                                class_name: 'New Class',
                                                subject: 'New Subject',
                                                room: 'LH-101',
                                                status: 'UPCOMING'
                                            }]);
                                        }}
                                        className="px-3 py-1 bg-green-600 hover:bg-green-700 rounded-lg text-xs font-bold transition-colors flex items-center gap-1 text-white"
                                    >
                                        <Plus size={14} /> Add Slot
                                    </button>
                                )}
                                <div className="px-3 py-1 bg-orange-500 rounded-lg text-xs font-bold">{schedule.length} Classes</div>
                            </div>
                        </div>
                        <div className="p-4 space-y-3">
                            {loadingSchedule ? (
                                <div className="flex justify-center p-8"><span className="animate-spin mr-2">⏳</span> Loading schedule...</div>
                            ) : schedule.length === 0 ? (
                                <div className="text-center p-8 text-slate-400 text-sm">No classes scheduled for today.</div>
                            ) : schedule.map((slot, idx) => (
                                <div key={idx} className={`flex items-center gap-4 p-4 rounded-xl border transition-all ${slot.status === 'ACTIVE' ? 'border-orange-200 bg-orange-50/30' : 'border-slate-100 bg-slate-50'
                                    }`}>
                                    <div className="text-center min-w-[80px]">
                                        {isEditingSchedule ? (
                                            <div className="flex flex-col gap-1">
                                                <input
                                                    type="time"
                                                    className="text-[10px] p-0.5 border border-orange-200 rounded"
                                                    value={slot.time_start.substring(0, 5)}
                                                    onChange={(e) => {
                                                        const newSched = [...schedule];
                                                        newSched[idx].time_start = e.target.value + ":00";
                                                        setSchedule(newSched);
                                                    }}
                                                />
                                                <input
                                                    type="time"
                                                    className="text-[10px] p-0.5 border border-orange-200 rounded"
                                                    value={slot.time_end.substring(0, 5)}
                                                    onChange={(e) => {
                                                        const newSched = [...schedule];
                                                        newSched[idx].time_end = e.target.value + ":00";
                                                        setSchedule(newSched);
                                                    }}
                                                />
                                            </div>
                                        ) : (
                                            <>
                                                <p className="text-sm font-bold text-slate-800">{format12Hour(slot.time_start)}</p>
                                                <p className="text-xs text-slate-500">{format12Hour(slot.time_end)}</p>
                                            </>
                                        )}
                                    </div>
                                    <div className="w-1 h-10 bg-slate-200 rounded-full"></div>
                                    <div className="flex-1">
                                        {isEditingSchedule ? (
                                            <div className="grid grid-cols-1 gap-2">
                                                <input
                                                    className="text-sm font-bold bg-transparent border-b border-orange-200 focus:outline-none"
                                                    value={slot.subject}
                                                    placeholder="Subject"
                                                    onChange={(e) => {
                                                        const newSched = [...schedule];
                                                        newSched[idx].subject = e.target.value;
                                                        setSchedule(newSched);
                                                    }}
                                                />
                                                <div className="flex gap-2">
                                                    <input
                                                        className="text-xs text-slate-500 bg-transparent border-b border-orange-200 focus:outline-none flex-1"
                                                        value={slot.class_name}
                                                        placeholder="Class"
                                                        onChange={(e) => {
                                                            const newSched = [...schedule];
                                                            newSched[idx].class_name = e.target.value;
                                                            setSchedule(newSched);
                                                        }}
                                                    />
                                                    <input
                                                        className="text-xs text-slate-500 bg-transparent border-b border-orange-200 focus:outline-none w-20"
                                                        value={slot.room}
                                                        placeholder="Room"
                                                        onChange={(e) => {
                                                            const newSched = [...schedule];
                                                            newSched[idx].room = e.target.value;
                                                            setSchedule(newSched);
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        )
                                            : (
                                                <>
                                                    <h4 className="font-bold text-slate-900">{slot.subject}</h4>
                                                    <p className="text-xs text-slate-500">{slot.class_name} • {slot.room}</p>
                                                </>
                                            )}
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {isEditingSchedule && (
                                            <button
                                                onClick={() => {
                                                    const newSched = schedule.filter((_, i) => i !== idx);
                                                    setSchedule(newSched);
                                                }}
                                                className="p-1.5 text-slate-400 hover:text-red-500 rounded-lg hover:bg-red-50"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        )}
                                        <span className={`px-3 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 ${slot.status === 'COMPLETED' ? 'bg-green-100 text-green-700' :
                                            slot.status === 'ACTIVE' ? 'bg-orange-100 text-orange-700 animate-pulse' :
                                                'bg-slate-200 text-slate-500'
                                            }`}>
                                            {slot.status === 'COMPLETED' && <CheckCircle2 size={10} />}
                                            {slot.status === 'ACTIVE' && <Clock size={10} />}
                                            {slot.status}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Right Column: To-Do List */}
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col min-h-[400px]">
                    <div className="p-6 border-b border-slate-100">
                        <div className="flex justify-between items-start mb-6">
                            <div className="p-3 bg-orange-50 text-orange-600 rounded-xl">
                                <Briefcase size={24} />
                            </div>
                            <div className="flex flex-col items-end gap-1">
                                <span className="text-[10px] font-black bg-green-100 text-green-700 px-2 py-0.5 rounded uppercase">Working</span>
                                <span className="text-[10px] font-black bg-red-100 text-red-600 px-2 py-0.5 rounded uppercase">Leave if Idle</span>
                            </div>
                        </div>
                        <h3 className="text-3xl font-bold text-slate-900">{attendanceStats.workingDays}</h3>
                        <p className="text-sm text-slate-500 font-medium tracking-tight">Total School Working Days</p>
                        <div className="mt-6 pt-4 border-t border-slate-100">
                            <div className="grid grid-cols-2 gap-4 mb-4">
                                <div className="bg-green-50/50 p-2 rounded-lg border border-green-100">
                                    <p className="text-[10px] font-bold text-green-600 uppercase">Present</p>
                                    <p className="text-xl font-black text-green-700">{attendanceStats.presentCount}</p>
                                </div>
                                <div className="bg-red-50/50 p-2 rounded-lg border border-red-100">
                                    <p className="text-[10px] font-bold text-red-600 uppercase">Leave</p>
                                    <p className="text-xl font-black text-red-700">{attendanceStats.leaveCount}</p>
                                </div>
                            </div>
                            <div className="flex justify-between items-center mb-2">
                                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">My Annual Presence</span>
                                <span className="text-sm font-black text-orange-600">
                                    {attendanceStats.workingDays > 0 ? Math.round((attendanceStats.presentCount / attendanceStats.workingDays) * 100) : 0}%
                                </span>
                            </div>
                            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-orange-500 rounded-full transition-all duration-1000"
                                    style={{ width: `${attendanceStats.workingDays > 0 ? (attendanceStats.presentCount / attendanceStats.workingDays) * 100 : 0}%` }}
                                />
                            </div>
                            <p className="text-[9px] text-slate-400 mt-2 font-bold uppercase tracking-tighter">
                                Active for {attendanceStats.presentCount} days out of {attendanceStats.workingDays} school days
                            </p>
                        </div>
                    </div>

                    <div className="p-6 border-b border-slate-200 flex justify-between items-center">
                        <h3 className="font-bold text-slate-800 flex items-center gap-2">
                            <CheckSquare className="text-orange-500" size={20} /> Pending Tasks
                        </h3>
                        <span className="text-xs font-bold bg-slate-100 text-slate-600 px-2 py-1 rounded-full">
                            {tasks.filter(t => !t.completed).length} Pending
                        </span>
                    </div>

                    {/* Add Task */}
                    <div className="p-4 border-b border-slate-100 bg-slate-50">
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={newTask}
                                onChange={(e) => setNewTask(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && addTask()}
                                placeholder="Add new task..."
                                className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-orange-500"
                            />
                            <button
                                onClick={addTask}
                                className="p-2 bg-slate-900 text-white rounded-lg hover:bg-orange-600 transition-colors"
                            >
                                <Plus size={18} />
                            </button>
                        </div>
                    </div>

                    {/* Task List */}
                    <div className="flex-1 overflow-y-auto p-2 space-y-1">
                        {loadingTasks ? (
                            <div className="text-center p-8 text-slate-300 text-sm animate-pulse">Checking tasks...</div>
                        ) : tasks.length === 0 ? (
                            <div className="text-center p-8 text-slate-400 text-sm">No tasks added yet.</div>
                        ) : tasks.map(task => (
                            <div key={task.id} className={`group flex items-center gap-3 p-3 rounded-lg transition-all ${task.completed ? 'bg-slate-50 opacity-60' : 'hover:bg-orange-50/50'}`}>
                                <button
                                    onClick={() => toggleTask(task.id, task.completed)}
                                    className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${task.completed ? 'bg-green-500 border-green-500 text-white' : 'border-slate-300 hover:border-orange-500'
                                        }`}
                                >
                                    {task.completed && <CheckSquare size={14} />}
                                </button>
                                <span className={`flex-1 text-sm ${task.completed ? 'line-through text-slate-400' : 'text-slate-700 font-medium'}`}>
                                    {task.text}
                                </span>
                                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${task.priority === 'HIGH' ? 'bg-red-100 text-red-600' : 'bg-blue-50 text-blue-600'
                                    }`}>
                                    {task.priority}
                                </span>
                                <button
                                    onClick={() => deleteTask(task.id)}
                                    className="text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- STAFF ACADEMIC MANAGER (Student Details & Marks) ---
export const StaffAcademicManager: React.FC = () => {
    const [view, setView] = useState<'LIST' | 'MARKS' | 'TIMETABLE' | 'DOCUMENTS'>('MARKS');
    const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
    const [studentDocs, setStudentDocs] = useState<any[]>([]);
    const [loadingDocs, setLoadingDocs] = useState(false);
    const [selectedDocForPreview, setSelectedDocForPreview] = useState<any>(null);
    const [students, setStudents] = useState<Student[]>([]);
    const [marks, setMarks] = useState<Record<string, StudentMark>>({});
    const [loading, setLoading] = useState(true);
    const [subjects, setSubjects] = useState<string[]>([]);
    const [selectedSubject, setSelectedSubject] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [maxMarks, setMaxMarks] = useState({ iit1: 50, iit2: 50, assign1: 10, assign2: 10 });
    const [isConfigOpen, setIsConfigOpen] = useState(false);
    const [newSubject, setNewSubject] = useState('');
    const [sortBy, setSortBy] = useState<'name' | 'student_id'>('name');
    const [selectedExamType, setSelectedExamType] = useState('IIT 1');
    const [timetable, setTimetable] = useState<Record<string, ExamScheduleSlot>>({});
    const [isSavingTimetable, setIsSavingTimetable] = useState(false);
    const [academicDetails, setAcademicDetails] = useState({ year: 'II', dept: 'CSE', section: 'A' });
    const [showRegisterModal, setShowRegisterModal] = useState(false);

    useEffect(() => {
        fetchSubjects();
    }, []);

    const fetchSubjects = async () => {
        try {
            const { data, error } = await supabase.from('subjects').select('name').order('created_at', { ascending: true });
            if (error) throw error;
            const subNames = data.map(s => s.name);
            setSubjects(subNames);
            if (subNames.length > 0 && !selectedSubject) {
                setSelectedSubject(subNames[0]);
            } else if (subNames.length === 0) {
                setLoading(false); // Stop loading if no subjects found
            }
        } catch (err) {
            console.error('Error fetching subjects:', err);
        }
    };

    const addSubject = async (name: string) => {
        if (!name) return;
        try {
            const { error } = await supabase.from('subjects').insert({ name });
            if (error) throw error;
            fetchSubjects();
            setNewSubject('');
        } catch (err: any) {
            alert(err.message);
        }
    };

    const deleteSubject = async (name: string) => {
        if (!confirm(`Are you sure you want to delete "${name}"? This might affect marks and schedules.`)) return;
        try {
            const { error } = await supabase.from('subjects').delete().eq('name', name);
            if (error) throw error;
            fetchSubjects();
        } catch (err: any) {
            alert(err.message);
        }
    };

    const getExamStatus = (date: string) => {
        if (!date) return { label: 'Not Set', color: 'bg-slate-100 text-slate-400' };
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const examDate = new Date(date);
        examDate.setHours(0, 0, 0, 0);

        if (examDate < today) return { label: 'Completed', color: 'bg-green-100 text-green-700' };
        if (examDate.getTime() === today.getTime()) return { label: 'Active Today', color: 'bg-orange-100 text-orange-700 border border-orange-200' };
        return { label: 'Upcoming', color: 'bg-blue-100 text-blue-700' };
    };

    useEffect(() => {
        if (view === 'TIMETABLE') {
            fetchTimetable();
        }
    }, [view, selectedExamType]);

    const fetchTimetable = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('exam_schedules')
                .select('*')
                .eq('exam_type', selectedExamType);

            if (error) throw error;

            const ttMap: Record<string, { date: string, time: string, venue: string }> = {};
            data?.forEach(tt => {
                ttMap[tt.subject] = { date: tt.exam_date, time: tt.exam_time, venue: tt.venue || 'Exam Hall A' };
            });
            setTimetable(ttMap);
        } catch (err) {
            console.error('Error fetching timetable:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleTimetableChange = (subject: string, field: 'date' | 'time' | 'venue', value: string) => {
        setTimetable(prev => ({
            ...prev,
            [subject]: {
                ...(prev[subject] || { date: '', time: '', venue: 'Exam Hall A' }),
                [field]: value
            }
        }));
    };

    const saveTimetable = async () => {
        try {
            setIsSavingTimetable(true);
            const dataToUpsert = Object.entries(timetable).map(([subject, details]) => {
                const d = details as { date: string, time: string, venue: string };
                return {
                    exam_type: selectedExamType,
                    subject,
                    exam_date: d.date,
                    exam_time: d.time,
                    venue: d.venue
                };
            }).filter(item => item.exam_date && item.exam_time);

            if (dataToUpsert.length === 0) {
                alert('Please fill in at least one subject schedule.');
                return;
            }

            const { error } = await supabase
                .from('exam_schedules')
                .upsert(dataToUpsert, { onConflict: 'exam_type,subject' });

            if (error) throw error;
            alert('Exam Timetable updated successfully!');
        } catch (err: any) {
            console.error('Error saving timetable:', err);
            alert(`Failed to save timetable: ${err.message}`);
        } finally {
            setIsSavingTimetable(false);
        }
    };

    useEffect(() => {
        fetchStudentsAndMarks();
    }, [selectedSubject, view]); // Re-fetch when subject changes OR when switching views

    const fetchStudentsAndMarks = async () => {
        try {
            setLoading(true);
            // 1. Fetch Students
            const { data: studentProfiles, error: pError } = await supabase
                .from('profiles')
                .select('id, name, student_id, email, phone, avatar, department, branch, students(department, branch)')
                .eq('role', 'STUDENT');

            if (pError) throw pError;

            // 2. Fetch Marks only if subject is selected
            let marksMap: Record<string, any> = {};
            if (selectedSubject) {
                const { data: marksData, error: mError } = await supabase
                    .from('student_marks')
                    .select('*')
                    .eq('subject', selectedSubject);

                if (mError) throw mError;

                (marksData as any[])?.forEach(m => {
                    marksMap[m.student_id] = m;
                });
            }

            // 3. Fetch Data for Percentages
            const studentIds = studentProfiles?.map(p => p.id) || [];
            const { data: allAttendance } = await supabase
                .from('attendance')
                .select('profile_id, status')
                .in('profile_id', studentIds);

            const { data: rpcDates } = await supabase.rpc('get_working_days');
            const totalWorkingDays = rpcDates?.length || 0;

            const { data: allInvoices } = await supabase
                .from('fee_invoices')
                .select('student_id, amount, paid_amount, status')
                .in('student_id', studentIds);

            const formattedStudents = (studentProfiles || []).map(p => {
                const studentAttendance = allAttendance?.filter(a => a.profile_id === p.id) || [];
                const presentDays = studentAttendance.filter(a => a.status === 'PRESENT').length;
                const attPercent = totalWorkingDays > 0 ? (presentDays / totalWorkingDays) * 100 : 0;

                const studentInvoices = allInvoices?.filter(inv => inv.student_id === p.id) || [];
                const totalFees = studentInvoices.reduce((sum, inv) => sum + parseFloat(inv.amount), 0);
                const paidFees = studentInvoices.reduce((sum, inv) => sum + (inv.status === 'PAID' ? parseFloat(inv.amount) : parseFloat(inv.paid_amount || 0)), 0);
                const feePercent = totalFees > 0 ? (paidFees / totalFees) * 100 : 0;

                return {
                    id: p.id,
                    name: p.name,
                    student_id: (p.students as any)?.[0]?.roll_number || p.student_id || 'N/A',
                    email: p.email,
                    phone: p.phone,
                    avatar: p.avatar,
                    department: p.department || (p.students as any)?.[0]?.department || 'General',
                    year: p.branch || (p.students as any)?.[0]?.branch || 'Year 1',
                    attendance: Math.round(attPercent),
                    fees: Math.round(feePercent)
                };
            });
            setStudents(formattedStudents);
            setMarks(marksMap);
        } catch (err) {
            console.error('Error fetching student data:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleMarkChange = (studentId: string, field: string, value: string) => {
        const numValue = parseInt(value) || 0;
        const maxVal = maxMarks[field as keyof typeof maxMarks] || 100;
        const clampedValue = Math.min(Math.max(0, numValue), maxVal);

        setMarks(prev => ({
            ...prev,
            [studentId]: {
                ...(prev[studentId] || { student_id: studentId, subject: selectedSubject }),
                [field]: clampedValue
            }
        }));
    };

    const handleSaveMarks = async () => {
        try {
            setLoading(true);
            const marksToUpsert = Object.values(marks).map((m: any) => ({
                student_id: m.student_id,
                subject: selectedSubject,
                iit1: m.iit1 || 0,
                iit2: m.iit2 || 0,
                assign1: m.assign1 || 0,
                assign2: m.assign2 || 0
            }));

            if (marksToUpsert.length === 0) return;

            const { error } = await supabase
                .from('student_marks')
                .upsert(marksToUpsert, { onConflict: 'student_id,subject' });

            if (error) throw error;

            // Trigger notifications for all updated students
            for (const m of marksToUpsert) {
                await triggerSystemNotification(
                    m.student_id,
                    'Marks Updated',
                    `Your marks for ${selectedSubject} have been updated.`,
                    'ALERT'
                );
            }

            alert('Marks saved successfully!');
            fetchStudentsAndMarks();
        } catch (err: any) {
            console.error('Error saving marks:', err);
            alert(`Failed to save marks: ${err.message}`);
        } finally {
            setLoading(false);
        }
    };

    const filteredStudents = students
        .filter(s =>
            s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (s.student_id && s.student_id.toLowerCase().includes(searchQuery.toLowerCase()))
        )
        .sort((a, b) => {
            if (sortBy === 'name') return a.name.localeCompare(b.name);
            return (a.student_id || '').localeCompare(b.student_id || '');
        });

    const downloadPDF = () => {
        const doc = new jsPDF();
        doc.setFontSize(18);
        doc.text(`Student List: ${academicDetails.year} ${academicDetails.dept} - ${academicDetails.section}`, 14, 26);
        doc.setFontSize(11);
        doc.setTextColor(100);
        doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 34);
        doc.text(`Total Students: ${filteredStudents.length}`, 14, 40);

        const tableData = filteredStudents.map(s => [
            s.student_id || 'N/A',
            s.name,
            s.attendance + '%',
            s.fees + '%',
            s.email,
            s.phone || 'N/A'
        ]);

        autoTable(doc, {
            head: [['Roll No', 'Name', 'Attendance', 'Fees', 'Email', 'Phone']],
            body: tableData,
            startY: 50,
            theme: 'striped',
            headStyles: { fillColor: [249, 115, 22] },
        });

        doc.save(`student_list_${academicDetails.year}_${academicDetails.dept}_${academicDetails.section}_${new Date().toISOString().split('T')[0]}.pdf`);
    };

    return (
        <div className="space-y-6">
            <div className="overflow-x-auto pb-1 flex scrollbar-hide mb-6 border-b border-slate-200">
                <div className="flex min-w-max">
                    <button
                        onClick={() => setView('MARKS')}
                        className={`pb-2 px-4 text-sm font-bold transition-all border-b-2 ${view === 'MARKS' ? 'border-orange-500 text-orange-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
                    >
                        Update Marks
                    </button>
                    <button
                        onClick={() => setView('LIST')}
                        className={`pb-2 px-4 text-sm font-bold transition-all border-b-2 ${view === 'LIST' ? 'border-orange-500 text-orange-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
                    >
                        Student Details List
                    </button>
                    <button
                        onClick={() => setView('TIMETABLE')}
                        className={`pb-2 px-4 text-sm font-bold transition-all border-b-2 ${view === 'TIMETABLE' ? 'border-orange-500 text-orange-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
                    >
                        Exam Timetable
                    </button>
                    <button
                        onClick={() => setView('DOCUMENTS')}
                        className={`pb-2 px-4 text-sm font-bold transition-all border-b-2 ${view === 'DOCUMENTS' ? 'border-orange-500 text-orange-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
                    >
                        Student Documents
                    </button>
                </div>
            </div>

            {isConfigOpen && (
                <div className="bg-orange-50 border border-slate-200 rounded-xl overflow-hidden shadow-sm animate-in fade-in slide-in-from-top-2">
                    <div className="p-4 border-b border-slate-200 bg-orange-100/50 flex justify-between items-center">
                        <h3 className="font-bold text-slate-800 flex items-center gap-2">
                            <Edit size={18} className="text-orange-600" /> Academic Configuration
                        </h3>
                        <button onClick={() => setIsConfigOpen(false)} className="text-slate-400 hover:text-slate-600">
                            <X size={20} />
                        </button>
                    </div>
                    <div className="p-6 space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            {/* Max Marks Config */}
                            <div className="space-y-4">
                                <h4 className="text-sm font-bold text-slate-700 flex items-center gap-2">
                                    <Calculator size={16} className="text-orange-500" /> Assessment Max Marks
                                </h4>
                                <div className="grid grid-cols-2 gap-4">
                                    {Object.entries(maxMarks).map(([key, value]) => (
                                        <div key={key}>
                                            <label className="text-[10px] font-bold text-slate-400 block mb-1 uppercase tracking-wider">{key}</label>
                                            <input
                                                type="number"
                                                value={value}
                                                onChange={(e) => setMaxMarks(prev => ({ ...prev, [key]: parseInt(e.target.value) || 0 }))}
                                                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Subjects Config */}
                            <div className="space-y-4">
                                <h4 className="text-sm font-bold text-slate-700 flex items-center gap-2">
                                    <BookOpen size={16} className="text-orange-500" /> Manage Subjects (Add/Delete)
                                </h4>
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        placeholder="Enter subject name..."
                                        value={newSubject}
                                        onChange={(e) => setNewSubject(e.target.value)}
                                        className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
                                    />
                                    <button
                                        onClick={() => addSubject(newSubject.trim())}
                                        className="px-6 py-2 bg-slate-900 text-white rounded-lg text-sm font-bold hover:bg-orange-600 transition-all shadow-sm"
                                    >
                                        Add
                                    </button>
                                </div>
                                <div className="flex flex-wrap gap-2 pt-2">
                                    {subjects.map(sub => (
                                        <div key={sub} className="group inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-full text-xs font-medium text-slate-700 hover:border-orange-200 hover:bg-orange-50 transition-all">
                                            {sub}
                                            <button
                                                onClick={() => deleteSubject(sub)}
                                                className="text-slate-300 group-hover:text-red-500 transition-colors"
                                            >
                                                <X size={14} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Class Info Config */}
                            <div className="space-y-4">
                                <h4 className="text-sm font-bold text-slate-700 flex items-center gap-2">
                                    <Settings2 size={16} className="text-orange-500" /> Class Selection (Display Only)
                                </h4>
                                <div className="grid grid-cols-3 gap-3">
                                    <div>
                                        <label className="text-[10px] font-bold text-slate-400 block mb-1 uppercase">Year</label>
                                        <input
                                            type="text"
                                            value={academicDetails.year}
                                            onChange={(e) => setAcademicDetails({ ...academicDetails, year: e.target.value })}
                                            placeholder="e.g. II"
                                            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:border-orange-500 outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-bold text-slate-400 block mb-1 uppercase">Dept</label>
                                        <input
                                            type="text"
                                            value={academicDetails.dept}
                                            onChange={(e) => setAcademicDetails({ ...academicDetails, dept: e.target.value })}
                                            placeholder="e.g. CSE"
                                            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:border-orange-500 outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-bold text-slate-400 block mb-1 uppercase">Section</label>
                                        <input
                                            type="text"
                                            value={academicDetails.section}
                                            onChange={(e) => setAcademicDetails({ ...academicDetails, section: e.target.value })}
                                            placeholder="e.g. A"
                                            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:border-orange-500 outline-none"
                                        />
                                    </div>
                                </div>
                                <p className="text-[10px] text-slate-400 italic">
                                    * These values update the header in the Student List view.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {view === 'MARKS' ? (
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                    <div className="p-4 bg-slate-50 border-b border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="relative">
                            <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
                            <input
                                type="text"
                                placeholder="Search Student..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-orange-500"
                            />
                        </div>
                        <select
                            value={selectedSubject}
                            onChange={(e) => setSelectedSubject(e.target.value)}
                            className="w-full px-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-orange-500"
                        >
                            {subjects.length === 0 ? (
                                <option value="">No Subjects Found</option>
                            ) : subjects.map(sub => (
                                <option key={sub}>{sub}</option>
                            ))}
                        </select>
                        <div className="flex gap-2">
                            <button
                                onClick={handleSaveMarks}
                                disabled={loading}
                                className="flex-1 bg-orange-500 hover:bg-orange-600 text-white font-bold py-2 rounded-lg text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                            >
                                {loading ? <span className="animate-spin mr-2">⏳</span> : <Save size={16} />} Save Changes
                            </button>
                            <button
                                onClick={() => setIsConfigOpen(!isConfigOpen)}
                                className="px-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg transition-colors border border-slate-200"
                                title="Academic Settings"
                            >
                                <Edit size={16} />
                            </button>
                        </div>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-100 text-slate-500 text-xs uppercase font-bold">
                                <tr>
                                    <th className="p-4">Roll No</th>
                                    <th className="p-4">Student Name</th>
                                    <th className="p-4 w-28 text-center">{`IIT 1 (${maxMarks.iit1})`}</th>
                                    <th className="p-4 w-28 text-center">{`IIT 2 (${maxMarks.iit2})`}</th>
                                    <th className="p-4 w-28 text-center">{`Assign 1 (${maxMarks.assign1})`}</th>
                                    <th className="p-4 w-28 text-center">{`Assign 2 (${maxMarks.assign2})`}</th>
                                    <th className="p-4 text-center">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {loading && students.length === 0 ? (
                                    <tr><td colSpan={7} className="p-8 text-center text-slate-400">Loading student data...</td></tr>
                                ) : subjects.length === 0 ? (
                                    <tr><td colSpan={7} className="p-12 text-center text-slate-400">
                                        <div className="flex flex-col items-center gap-2">
                                            <BookOpen size={24} className="opacity-20" />
                                            <p>No subjects found. Please add subjects using the Edit icon above.</p>
                                        </div>
                                    </td></tr>
                                ) : filteredStudents.length === 0 ? (
                                    <tr><td colSpan={7} className="p-8 text-center text-slate-400">No students found.</td></tr>
                                ) : filteredStudents.map((s, i) => (
                                    <tr key={i} className="hover:bg-slate-50">
                                        <td className="p-4 font-mono text-slate-600">{s.student_id || 'N/A'}</td>
                                        <td className="p-4 font-medium text-slate-900">{s.name}</td>
                                        <td className="p-4 text-center">
                                            <input
                                                type="number"
                                                max={maxMarks.iit1}
                                                value={marks[s.id]?.iit1 || 0}
                                                onChange={(e) => handleMarkChange(s.id, 'iit1', e.target.value)}
                                                className="w-16 text-center border border-slate-200 rounded py-1 focus:border-orange-500 outline-none"
                                            />
                                        </td>
                                        <td className="p-4 text-center">
                                            <input
                                                type="number"
                                                max={maxMarks.iit2}
                                                value={marks[s.id]?.iit2 || 0}
                                                onChange={(e) => handleMarkChange(s.id, 'iit2', e.target.value)}
                                                className="w-16 text-center border border-slate-200 rounded py-1 focus:border-orange-500 outline-none"
                                            />
                                        </td>
                                        <td className="p-4 text-center">
                                            <input
                                                type="number"
                                                max={maxMarks.assign1}
                                                value={marks[s.id]?.assign1 || 0}
                                                onChange={(e) => handleMarkChange(s.id, 'assign1', e.target.value)}
                                                className="w-16 text-center border border-slate-200 rounded py-1 focus:border-orange-500 outline-none"
                                            />
                                        </td>
                                        <td className="p-4 text-center">
                                            <input
                                                type="number"
                                                max={maxMarks.assign2}
                                                value={marks[s.id]?.assign2 || 0}
                                                onChange={(e) => handleMarkChange(s.id, 'assign2', e.target.value)}
                                                className="w-16 text-center border border-slate-200 rounded py-1 focus:border-orange-500 outline-none"
                                            />
                                        </td>
                                        <td className="p-4 text-center text-slate-400 hover:text-orange-500 cursor-pointer">
                                            <Edit size={16} className="mx-auto" />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            ) : view === 'LIST' ? (
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                    <div className="p-4 border-b border-slate-200 flex flex-wrap gap-4 justify-between items-center bg-slate-50">
                        <div>
                            <h3 className="font-bold text-slate-800 flex items-center gap-2 uppercase tracking-tight">
                                <User className="text-orange-500" size={20} /> Student List: {academicDetails.year} {academicDetails.dept} - {academicDetails.section}
                            </h3>
                            <p className="text-xs text-slate-500 ml-7 font-medium">Showing {filteredStudents.length} registered students</p>
                        </div>
                        <div className="flex gap-2">
                            <select
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value as 'name' | 'student_id')}
                                className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-orange-500 bg-white"
                            >
                                <option value="name">Sort by Name</option>
                                <option value="student_id">Sort by Roll No</option>
                            </select>
                            <button
                                onClick={downloadPDF}
                                className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-4 py-1.5 rounded-lg text-xs font-bold transition-all"
                            >
                                <Download size={14} /> Download PDF
                            </button>
                            <button
                                onClick={() => setShowRegisterModal(true)}
                                className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-4 py-1.5 rounded-lg text-xs font-bold transition-all shadow-sm"
                            >
                                <Plus size={14} /> Add Student
                            </button>
                        </div>
                    </div>

                    {showRegisterModal && (
                        <StudentRegisterModal
                            onClose={() => setShowRegisterModal(false)}
                            onSuccess={() => {
                                setShowRegisterModal(false);
                                window.location.reload();
                            }}
                        />
                    )}
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-100 text-slate-500 text-xs uppercase font-bold">
                                <tr>
                                    <th className="p-4">Roll Number</th>
                                    <th className="p-4">Student Name</th>
                                    <th className="p-4">Department</th>
                                    <th className="p-4">Year</th>
                                    <th className="p-4">Attendance</th>
                                    <th className="p-4">Fees</th>
                                    <th className="p-4">Email Address</th>
                                    <th className="p-4 text-center">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {filteredStudents.map((s: any, i) => (
                                    <tr key={i} className="hover:bg-slate-50 transition-colors">
                                        <td className="p-4 font-mono text-slate-600">{s.student_id || 'N/A'}</td>
                                        <td className="p-4">
                                            <div className="flex items-center gap-3">
                                                {s.avatar ? (
                                                    <img src={s.avatar} alt="" className="w-8 h-8 rounded-full object-cover" />
                                                ) : (
                                                    <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center font-bold text-orange-600 text-xs">
                                                        {s.name.charAt(0)}
                                                    </div>
                                                )}
                                                <span className="font-medium text-slate-900">{s.name}</span>
                                            </div>
                                        </td>
                                        <td className="p-4">
                                            <div className="text-slate-700 font-bold text-xs">{s.department}</div>
                                        </td>
                                        <td className="p-4 text-xs text-slate-500">{s.year || '-'}</td>
                                        <td className="p-4">
                                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${s.attendance >= 75 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                                {s.attendance}%
                                            </span>
                                        </td>
                                        <td className="p-4">
                                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${s.fees === 100 ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                                                {s.fees}%
                                            </span>
                                        </td>
                                        <td className="p-4 text-slate-600 font-mono text-[11px]">{s.email}</td>
                                        <td className="p-4 text-center">
                                            <button className="p-1.5 text-slate-400 hover:text-slate-600 rounded-md hover:bg-slate-100">
                                                <MoreVertical size={16} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                {filteredStudents.length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="p-8 text-center text-slate-400">
                                            No students matched your search.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            ) : (
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                    <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
                        <div className="flex items-center gap-3">
                            <Calendar className="text-orange-500" size={20} />
                            <h3 className="font-bold text-slate-800">Exam Timetable Management</h3>
                        </div>
                        <div className="flex gap-3">
                            <select
                                value={selectedExamType}
                                onChange={(e) => setSelectedExamType(e.target.value)}
                                className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-orange-500 bg-white font-medium"
                            >
                                <option>IIT 1</option>
                                <option>IIT 2</option>
                                <option>Semester</option>
                                <option>Re-Exam</option>
                            </select>
                            <button
                                onClick={() => setIsConfigOpen(!isConfigOpen)}
                                className="px-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg transition-colors border border-slate-200"
                                title="Academic Settings"
                            >
                                <Edit size={16} />
                            </button>
                            <button
                                onClick={saveTimetable}
                                disabled={isSavingTimetable}
                                className="bg-slate-900 hover:bg-orange-600 text-white px-4 py-1.5 rounded-lg text-sm font-bold transition-all flex items-center gap-2"
                            >
                                {isSavingTimetable ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                                Publish Timetable
                            </button>
                        </div>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-100 text-slate-500 text-xs uppercase font-bold">
                                <tr>
                                    <th className="p-4">Subject</th>
                                    <th className="p-4">Exam Date</th>
                                    <th className="p-4">Exam Timing</th>
                                    <th className="p-4">Venue (Optional)</th>
                                    <th className="p-4 text-center">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {subjects.map((sub, i) => {
                                    const status = getExamStatus(timetable[sub]?.date);
                                    return (
                                        <tr key={i} className="hover:bg-slate-50 transition-colors">
                                            <td className="p-4 font-bold text-slate-800 text-sm">
                                                {sub}
                                            </td>
                                            <td className="p-4">
                                                <input
                                                    type="date"
                                                    value={timetable[sub]?.date || ''}
                                                    onChange={(e) => handleTimetableChange(sub, 'date', e.target.value)}
                                                    className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded focus:border-orange-500 outline-none"
                                                />
                                            </td>
                                            <td className="p-4">
                                                <input
                                                    type="text"
                                                    placeholder="e.g. 09:30 AM - 11:30 AM"
                                                    value={timetable[sub]?.time || ''}
                                                    onChange={(e) => handleTimetableChange(sub, 'time', e.target.value)}
                                                    className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded focus:border-orange-500 outline-none"
                                                />
                                            </td>
                                            <td className="p-4">
                                                <input
                                                    type="text"
                                                    placeholder="Exam Hall A"
                                                    value={timetable[sub]?.venue || ''}
                                                    onChange={(e) => handleTimetableChange(sub, 'venue', e.target.value)}
                                                    className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded focus:border-orange-500 outline-none"
                                                />
                                            </td>
                                            <td className="p-4 text-center">
                                                <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${status.color}`}>
                                                    {status.label}
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                    <div className="p-4 bg-orange-50 border-t border-orange-100 flex gap-3 text-xs text-orange-700">
                        <AlertCircle size={16} />
                        <p>Dates and timings specified here will be immediately visible to all students on their dashboards once published.</p>
                    </div>
                </div>
            )}

            {view === 'DOCUMENTS' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Student List */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                        <div className="p-4 bg-slate-50 border-b border-slate-200">
                            <h3 className="font-bold text-slate-800 flex items-center gap-2">
                                <User size={18} className="text-orange-500" /> Select Student
                            </h3>
                            <div className="mt-3 relative">
                                <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
                                <input
                                    type="text"
                                    placeholder="Search students..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:border-orange-500 outline-none"
                                />
                            </div>
                        </div>
                        <div className="max-h-[500px] overflow-y-auto">
                            {loading ? (
                                <div className="p-8 text-center text-slate-400"><Loader2 className="animate-spin mx-auto" /> Loading...</div>
                            ) : filteredStudents.length === 0 ? (
                                <div className="p-8 text-center text-slate-400 text-sm">No students found.</div>
                            ) : (
                                filteredStudents.map(student => (
                                    <div
                                        key={student.id}
                                        onClick={async () => {
                                            setSelectedStudent(student);
                                            setLoadingDocs(true);
                                            try {
                                                const { data, error } = await supabase
                                                    .from('student_documents')
                                                    .select('*')
                                                    .eq('student_id', student.id)
                                                    .order('created_at', { ascending: false });
                                                if (error) throw error;
                                                setStudentDocs(data || []);
                                            } catch (err) {
                                                console.error('Error fetching docs:', err);
                                                setStudentDocs([]);
                                            } finally {
                                                setLoadingDocs(false);
                                            }
                                        }}
                                        className={`p-3 border-b border-slate-50 cursor-pointer hover:bg-slate-50 transition-colors flex items-center gap-3 ${selectedStudent?.id === student.id ? 'bg-orange-50 border-l-4 border-l-orange-500' : ''}`}
                                    >
                                        {student.avatar ? (
                                            <img src={student.avatar} alt="" className="w-10 h-10 rounded-full object-cover shadow-sm" />
                                        ) : (
                                            <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 font-bold text-sm">
                                                {student.name?.charAt(0)}
                                            </div>
                                        )}
                                        <div className="flex-1 min-w-0">
                                            <h4 className="font-bold text-slate-800 text-sm truncate">{student.name}</h4>
                                            <p className="text-xs text-slate-500">{student.student_id || student.email}</p>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Documents View */}
                    <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                        {selectedStudent ? (
                            <>
                                <div className="p-4 bg-slate-900 text-white">
                                    <h3 className="font-bold text-lg">{selectedStudent.name}'s Documents</h3>
                                    <p className="text-sm text-slate-400">{selectedStudent.email} • {studentDocs.length} documents</p>
                                </div>
                                <div className="p-4">
                                    {loadingDocs ? (
                                        <div className="flex justify-center items-center py-12">
                                            <Loader2 className="animate-spin text-orange-500" size={32} />
                                            <span className="ml-3 text-slate-500">Loading documents...</span>
                                        </div>
                                    ) : studentDocs.length === 0 ? (
                                        <div className="text-center py-12">
                                            <FileText size={48} className="mx-auto mb-4 text-slate-300" />
                                            <p className="text-slate-500">This student hasn't uploaded any documents yet.</p>
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {studentDocs.map((doc: any) => (
                                                <div key={doc.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 hover:shadow-md transition-all">
                                                    <div className="flex items-start gap-4">
                                                        <div className="p-3 bg-white rounded-lg text-slate-600 border border-slate-200">
                                                            <FileText size={24} />
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <h4 className="font-semibold text-slate-800 text-sm truncate">{doc.name}</h4>
                                                            <p className="text-xs text-slate-500">{doc.file_type} • {doc.file_size}</p>
                                                            <span className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold ${doc.category === 'Marks' ? 'bg-green-100 text-green-700' :
                                                                doc.category === 'Certificate' ? 'bg-blue-100 text-blue-700' :
                                                                    doc.category === 'Transcript' ? 'bg-purple-100 text-purple-700' :
                                                                        'bg-slate-100 text-slate-700'
                                                                }`}>{doc.category}</span>
                                                        </div>
                                                    </div>
                                                    <div className="flex gap-2 mt-3">
                                                        <button
                                                            onClick={() => setSelectedDocForPreview(doc)}
                                                            className="flex-1 px-3 py-2 bg-slate-900 hover:bg-orange-500 text-white rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2"
                                                        >
                                                            <Eye size={14} /> Preview
                                                        </button>
                                                        <button
                                                            onClick={async () => {
                                                                try {
                                                                    const response = await fetch(doc.file_url);
                                                                    const blob = await response.blob();
                                                                    const blobUrl = window.URL.createObjectURL(blob);
                                                                    const link = document.createElement('a');
                                                                    link.href = blobUrl;
                                                                    link.download = doc.name;
                                                                    document.body.appendChild(link);
                                                                    link.click();
                                                                    document.body.removeChild(link);
                                                                    window.URL.revokeObjectURL(blobUrl);
                                                                } catch (err) {
                                                                    window.open(doc.file_url, '_blank');
                                                                }
                                                            }}
                                                            className="px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2"
                                                        >
                                                            <Download size={14} /> Download
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </>
                        ) : (
                            <div className="flex flex-col items-center justify-center h-full py-20 text-slate-400">
                                <User size={48} className="mb-4 opacity-30" />
                                <p>Select a student to view their documents</p>
                            </div>
                        )}
                    </div>

                    {/* Document Preview Modal */}
                    {selectedDocForPreview && (
                        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm p-4 animate-in fade-in" onClick={() => setSelectedDocForPreview(null)}>
                            <div className="bg-white rounded-xl w-full max-w-4xl h-[85vh] flex flex-col overflow-hidden shadow-2xl animate-in zoom-in-50" onClick={e => e.stopPropagation()}>
                                <div className="p-4 border-b flex justify-between items-center bg-slate-900 text-white shrink-0">
                                    <div>
                                        <h3 className="font-bold text-lg">{selectedDocForPreview.name}</h3>
                                        <p className="text-xs text-slate-400">{selectedDocForPreview.file_size} • {new Date(selectedDocForPreview.created_at).toLocaleDateString()}</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={async () => {
                                                try {
                                                    const response = await fetch(selectedDocForPreview.file_url);
                                                    const blob = await response.blob();
                                                    const blobUrl = window.URL.createObjectURL(blob);
                                                    const link = document.createElement('a');
                                                    link.href = blobUrl;
                                                    link.download = selectedDocForPreview.name;
                                                    document.body.appendChild(link);
                                                    link.click();
                                                    document.body.removeChild(link);
                                                    window.URL.revokeObjectURL(blobUrl);
                                                } catch (err) {
                                                    window.open(selectedDocForPreview.file_url, '_blank');
                                                }
                                            }}
                                            className="p-2 hover:bg-slate-700 rounded-full transition-colors"
                                            title="Download"
                                        >
                                            <Download size={18} />
                                        </button>
                                        <button onClick={() => setSelectedDocForPreview(null)} className="p-2 hover:bg-slate-700 rounded-full transition-colors"><X /></button>
                                    </div>
                                </div>
                                <div className="flex-1 bg-slate-100 flex items-center justify-center overflow-auto p-4">
                                    {selectedDocForPreview.file_type === 'PDF' ? (
                                        <iframe src={selectedDocForPreview.file_url} className="w-full h-full rounded-lg shadow-sm border border-slate-200" title="PDF Preview"></iframe>
                                    ) : ['JPG', 'JPEG', 'PNG', 'GIF', 'WEBP'].includes(selectedDocForPreview.file_type) ? (
                                        <img src={selectedDocForPreview.file_url} alt="Preview" className="max-w-full max-h-full object-contain rounded shadow-lg" />
                                    ) : (
                                        <div className="text-center text-slate-500">
                                            <FileText size={64} className="mx-auto mb-4 opacity-20" />
                                            <p>Preview not available for this file type.</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div >
    );
};

// --- STAFF RESOURCE MANAGER (Uploads) ---
export const StaffResourceManager: React.FC = () => {
    const categories = [
        { id: 'Question Paper', label: 'Question Papers', icon: <FileText size={20} /> },
        { id: 'Study Material', label: 'Study Materials', icon: <BookOpen size={20} /> },
    ];
    const [activeCat, setActiveCat] = useState('Question Paper');
    const [materials, setMaterials] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [newName, setNewName] = useState('');

    useEffect(() => {
        fetchMaterials();
    }, [activeCat]);

    const handleDownload = async (url: string, filename: string) => {
        try {
            const response = await fetch(url);
            const blob = await response.blob();
            const blobUrl = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = blobUrl;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(blobUrl);
        } catch (err) {
            console.error('Download failed:', err);
            window.open(url, '_blank');
        }
    };

    const fetchMaterials = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('materials')
                .select('*')
                .eq('category', activeCat)
                .order('created_at', { ascending: false });

            if (error) throw error;
            setMaterials(data || []);
        } catch (err: any) {
            console.error('Error fetching materials:', err);
            if (err.message?.includes('relation "public.materials" does not exist')) {
                // If the table doesn't exist, we can show a special state
                setMaterials([]);
            }
        } finally {
            setLoading(false);
        }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            setUploading(true);
            const fileExt = file.name.split('.').pop();
            const fileName = `${Math.random().toString(36).substring(2)}.${fileExt}`;
            const filePath = `${activeCat.replace(/\s+/g, '_')}/${fileName}`;

            // 1. Upload to Storage
            const { error: uploadError } = await supabase.storage
                .from('materials')
                .upload(filePath, file);

            if (uploadError) throw uploadError;

            // 2. Get Public URL
            const { data: { publicUrl } } = supabase.storage
                .from('materials')
                .getPublicUrl(filePath);

            // 3. Save to Database
            const { error: dbError } = await supabase
                .from('materials')
                .insert([{
                    name: file.name,
                    category: activeCat,
                    url: publicUrl,
                    file_path: filePath,
                    file_type: file.type,
                    file_size: `${(file.size / 1024 / 1024).toFixed(2)} MB`
                }]);

            if (dbError) throw dbError;

            alert('File uploaded successfully!');
            fetchMaterials();
        } catch (err: any) {
            console.error('Error uploading file:', err);
            if (err.message?.includes('Bucket not found')) {
                alert('CRITICAL: The "materials" storage bucket has not been created in Supabase yet. Please run the SQL script in "database/resources.sql" in your Supabase SQL Editor to initialize the storage system.');
            } else {
                alert(`Upload failed: ${err.message}`);
            }
        } finally {
            setUploading(false);
        }
    };

    const handleRename = async (id: string) => {
        if (!newName.trim()) return;
        try {
            const { error } = await supabase
                .from('materials')
                .update({ name: newName.trim() })
                .eq('id', id);

            if (error) throw error;
            setEditingId(null);
            fetchMaterials();
        } catch (err: any) {
            alert(`Rename failed: ${err.message}`);
        }
    };

    const handleDelete = async (material: any) => {
        if (!confirm('Are you sure you want to delete this file?')) return;

        try {
            // 1. Delete from Storage
            const { error: storageError } = await supabase.storage
                .from('materials')
                .remove([material.file_path]);

            if (storageError) throw storageError;

            // 2. Delete from Database
            const { error: dbError } = await supabase
                .from('materials')
                .delete()
                .eq('id', material.id);

            if (dbError) throw dbError;

            fetchMaterials();
        } catch (err: any) {
            alert(`Delete failed: ${err.message}`);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex gap-4">
                {categories.map(cat => (
                    <button
                        key={cat.id}
                        onClick={() => setActiveCat(cat.id)}
                        className={`px-6 py-3 rounded-xl border flex items-center gap-3 transition-all ${activeCat === cat.id
                            ? 'bg-orange-50 border-orange-200 text-orange-700 shadow-sm'
                            : 'bg-white border-slate-200 text-slate-500 hover:border-orange-200 hover:bg-orange-50/50'
                            }`}
                    >
                        <div className={activeCat === cat.id ? 'text-orange-600' : 'text-slate-400'}>{cat.icon}</div>
                        <span className="text-sm font-bold">{cat.label}</span>
                    </button>
                ))}
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-10 flex flex-col items-center justify-center text-center">
                <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 ${uploading ? 'bg-orange-100 text-orange-600' : 'bg-slate-100 text-slate-400'}`}>
                    {uploading ? <Loader2 size={32} className="animate-spin" /> : <FileUp size={32} />}
                </div>
                <h3 className="text-xl font-bold text-slate-800">
                    {uploading ? 'Uploading File...' : `Upload ${activeCat}`}
                </h3>
                <p className="text-slate-500 max-w-sm mt-2 mb-6 text-sm">
                    {uploading ? 'Please wait while your file is being secured.' : 'Upload PDFs for students to access. Supported format: PDF.'}
                </p>
                {!uploading && (
                    <label className="bg-slate-900 hover:bg-orange-600 text-white px-8 py-3 rounded-xl font-bold cursor-pointer transition-colors shadow-lg flex items-center gap-2">
                        <Upload size={18} /> Browse Files
                        <input type="file" className="hidden" accept="application/pdf" onChange={handleFileUpload} />
                    </label>
                )}
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
                    <span className="font-bold text-slate-700 text-sm">Resource List: {activeCat}</span>
                    <span className="text-xs bg-white border px-2 py-1 rounded-full text-slate-400 font-bold">{materials.length} Files</span>
                </div>
                <div className="divide-y divide-slate-100">
                    {loading ? (
                        <div className="p-12 text-center text-slate-400"><Loader2 className="animate-spin mx-auto mb-2" /> Loading resources...</div>
                    ) : materials.length === 0 ? (
                        <div className="p-12 text-center text-slate-400 italic">
                            No files uploaded yet in this category.
                            <p className="text-[10px] mt-2 text-slate-300">
                                Tip: If you see "Bucket not found" on upload, please ensure the Supabase Storage bucket is initialized.
                            </p>
                        </div>
                    ) : materials.map((mat) => (
                        <div key={mat.id} className="p-4 flex items-center justify-between hover:bg-slate-50 group transition-colors">
                            <div className="flex items-center gap-4 flex-1 mr-4">
                                <div className="p-2.5 bg-red-50 text-red-600 rounded-lg"><FileText size={20} /></div>
                                <div className="flex-1 min-w-0">
                                    {editingId === mat.id ? (
                                        <div className="flex gap-2">
                                            <input
                                                type="text"
                                                value={newName}
                                                onChange={(e) => setNewName(e.target.value)}
                                                className="flex-1 text-sm font-bold border rounded px-2 py-1 outline-none border-orange-500"
                                                autoFocus
                                            />
                                            <button onClick={() => handleRename(mat.id)} className="text-green-600 hover:text-green-700"><Save size={18} /></button>
                                            <button onClick={() => setEditingId(null)} className="text-slate-400 hover:text-slate-600"><X size={18} /></button>
                                        </div>
                                    ) : (
                                        <>
                                            <h4 className="text-sm font-bold text-slate-800 truncate">{mat.name}</h4>
                                            <p className="text-[10px] text-slate-500 mt-0.5">
                                                Uploaded on {new Date(mat.created_at).toLocaleDateString()} • {mat.file_size}
                                            </p>
                                        </>
                                    )}
                                </div>
                            </div>
                            <div className="flex items-center gap-1 opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity">
                                <a
                                    href={mat.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                    title="Preview"
                                >
                                    <Eye size={18} />
                                </a>
                                <button
                                    onClick={() => handleDownload(mat.url, mat.name)}
                                    className="p-2 text-slate-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                                    title="Download"
                                >
                                    <Download size={18} />
                                </button>
                                <button
                                    onClick={() => { setEditingId(mat.id); setNewName(mat.name); }}
                                    className="p-2 text-slate-400 hover:text-orange-500 hover:bg-orange-50 rounded-lg transition-colors"
                                    title="Rename"
                                >
                                    <Edit2 size={18} />
                                </button>
                                <button
                                    onClick={() => handleDelete(mat)}
                                    className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                    title="Delete"
                                >
                                    <Trash2 size={18} />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

const formatTo12H = (timeStr: string) => {
    if (!timeStr || timeStr === '-') return '-';
    if (timeStr.toLowerCase().includes('am') || timeStr.toLowerCase().includes('pm')) return timeStr;
    const parts = timeStr.split(':');
    if (parts.length < 2) return timeStr;
    let h = parseInt(parts[0]);
    const m = parts[1];
    const suffix = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h.toString().padStart(2, '0')}:${m} ${suffix}`;
};

// --- STAFF DAILY TIMETABLE MANAGER ---
export const StaffDailyTimetableManager: React.FC = () => {
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const [selectedDay, setSelectedDay] = useState('Monday');
    const [timetable, setTimetable] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [editingSlot, setEditingSlot] = useState<any>(null);

    useEffect(() => {
        fetchTimetable();
    }, [selectedDay]);

    const fetchTimetable = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('daily_timetable')
                .select('*')
                .eq('day_of_week', selectedDay)
                .order('start_time', { ascending: true });

            if (error) throw error;
            setTimetable(data || []);
        } catch (err) {
            console.error('Error fetching daily timetable:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleSaveSlot = async (e: React.FormEvent) => {
        e.preventDefault();
        const formData = new FormData(e.target as HTMLFormElement);
        const slot = {
            day_of_week: selectedDay,
            start_time: formData.get('start_time'),
            end_time: formData.get('end_time'),
            subject: formData.get('subject'),
            venue: formData.get('venue'),
            staff_name: formData.get('staff_name'),
        };

        try {
            setLoading(true);
            const { error } = editingSlot?.id
                ? await supabase.from('daily_timetable').update(slot).eq('id', editingSlot.id)
                : await supabase.from('daily_timetable').insert([slot]);

            if (error) throw error;
            setEditingSlot(null);
            fetchTimetable();
        } catch (err: any) {
            alert(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteSlot = async (id: string) => {
        if (!confirm('Are you sure?')) return;
        try {
            await supabase.from('daily_timetable').delete().eq('id', id);
            fetchTimetable();
        } catch (err: any) {
            alert(err.message);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap gap-2">
                {days.map(day => (
                    <button
                        key={day}
                        onClick={() => setSelectedDay(day)}
                        className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${selectedDay === day ? 'bg-slate-900 text-white shadow-md scale-105' : 'bg-white border text-slate-500 hover:bg-slate-50'}`}
                    >
                        {day}
                    </button>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-1">
                    <form onSubmit={handleSaveSlot} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4 sticky top-6">
                        <h3 className="font-bold text-slate-800 flex items-center gap-2">
                            {editingSlot ? <Edit2 size={18} /> : <PlusCircle size={18} />}
                            {editingSlot ? 'Edit Slot' : 'Add New Class'}
                        </h3>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="text-[10px] font-bold text-slate-400 uppercase">Start Time</label>
                                <input name="start_time" type="time" defaultValue={editingSlot?.start_time} required className="w-full border rounded-lg p-2 text-sm" />
                            </div>
                            <div>
                                <label className="text-[10px] font-bold text-slate-400 uppercase">End Time</label>
                                <input name="end_time" type="time" defaultValue={editingSlot?.end_time} required className="w-full border rounded-lg p-2 text-sm" />
                            </div>
                        </div>
                        <div>
                            <label className="text-[10px] font-bold text-slate-400 uppercase">Subject</label>
                            <input name="subject" type="text" defaultValue={editingSlot?.subject} placeholder="e.g. Data Structures" required className="w-full border rounded-lg p-2 text-sm" />
                        </div>
                        <div>
                            <label className="text-[10px] font-bold text-slate-400 uppercase">Venue</label>
                            <input name="venue" type="text" defaultValue={editingSlot?.venue} placeholder="e.g. Hall A" className="w-full border rounded-lg p-2 text-sm" />
                        </div>
                        <div>
                            <label className="text-[10px] font-bold text-slate-400 uppercase">Staff Name</label>
                            <input name="staff_name" type="text" defaultValue={editingSlot?.staff_name} placeholder="e.g. Dr. Smith" className="w-full border rounded-lg p-2 text-sm" />
                        </div>
                        <div className="flex gap-2 pt-2">
                            <button type="submit" disabled={loading} className="flex-1 bg-orange-500 text-white rounded-lg py-2 text-sm font-bold hover:bg-orange-600 transition-all shadow-lg shadow-orange-500/20 disabled:opacity-50">
                                {loading ? <Loader2 className="animate-spin mx-auto" size={18} /> : (editingSlot ? 'Update Slot' : 'Add Slot')}
                            </button>
                            {editingSlot && (
                                <button type="button" onClick={() => setEditingSlot(null)} className="px-4 bg-slate-100 text-slate-500 rounded-lg py-2 text-sm font-bold">
                                    Cancel
                                </button>
                            )}
                        </div>
                    </form>
                </div>

                <div className="lg:col-span-2">
                    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                        <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
                            <span className="font-bold text-slate-700">{selectedDay} Schedule</span>
                            <span className="text-[10px] bg-white border px-2 py-0.5 rounded-full text-slate-400 font-bold uppercase">{timetable.length} Slots</span>
                        </div>
                        <div className="divide-y divide-slate-100">
                            {timetable.length === 0 ? (
                                <div className="p-12 text-center text-slate-400 italic">No classes scheduled for {selectedDay}.</div>
                            ) : timetable.map((slot, i) => (
                                <div key={i} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors group">
                                    <div className="flex items-center gap-4">
                                        <div className="bg-slate-900 text-white p-2 rounded-lg text-[10px] font-bold w-20 text-center leading-tight">
                                            {formatTo12H(slot.start_time)}<br /><span className="text-[8px] opacity-40">TO</span><br />{formatTo12H(slot.end_time)}
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-slate-800 text-sm">{slot.subject}</h4>
                                            <p className="text-[10px] text-slate-500">
                                                <span className="font-medium text-slate-700">{slot.venue}</span> • {slot.staff_name}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button onClick={() => setEditingSlot(slot)} className="p-2 hover:bg-orange-50 text-slate-400 hover:text-orange-500 rounded-lg"><Edit2 size={14} /></button>
                                        <button onClick={() => handleDeleteSlot(slot.id)} className="p-2 hover:bg-red-50 text-slate-400 hover:text-red-500 rounded-lg"><Trash2 size={14} /></button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- STAFF SALARY MANAGER ---
export const StaffSalaryModule: React.FC = () => {
    const [payrolls, setPayrolls] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchPayrolls();
    }, []);

    const fetchPayrolls = async () => {
        try {
            setLoading(true);
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            const { data, error } = await supabase
                .from('payrolls')
                .select('*')
                .eq('staff_id', user.id)
                .order('created_at', { ascending: false });

            if (error) throw error;
            setPayrolls(data || []);
        } catch (err) {
            console.error('Error fetching payrolls:', err);
        } finally {
            setLoading(false);
        }
    };

    const downloadSlip = (slip: any) => {
        const doc = new jsPDF();

        // Header
        doc.setFontSize(22);
        doc.setTextColor(249, 115, 22); // Orange-500
        doc.text('CAMPUS-ERP', 105, 20, { align: 'center' });

        doc.setFontSize(16);
        doc.setTextColor(51, 65, 85); // Slate-700
        doc.text('Salary Slip', 105, 30, { align: 'center' });

        doc.setFontSize(10);
        doc.text(`Month: ${slip.month}`, 105, 38, { align: 'center' });

        // Horizontal Line
        doc.setDrawColor(226, 232, 240);
        doc.line(20, 45, 190, 45);

        // Staff Info
        doc.setFontSize(12);
        doc.text(`Staff ID: ${slip.staff_id.split('-')[0].toUpperCase()}`, 20, 55);
        doc.text(`Payment Status: ${slip.status}`, 20, 62);
        doc.text(`Date of Issue: ${new Date(slip.created_at).toLocaleDateString()}`, 130, 55);

        // Salary Details Table
        (doc as any).autoTable({
            startY: 75,
            head: [['Description', 'Amount (INR)']],
            body: [
                ['Basic Pay', `INR ${slip.basic_pay.toLocaleString()}`],
                ['HRA', `INR ${slip.hra.toLocaleString()}`],
                ['Allowances', `INR ${slip.allowances.toLocaleString()}`],
                ['Deductions', `- INR ${slip.deductions.toLocaleString()}`],
            ],
            theme: 'striped',
            headStyles: { fillColor: [249, 115, 22] },
        });

        const finalY = (doc as any).lastAutoTable.finalY + 10;

        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text(`Net Salary: INR ${slip.net_salary.toLocaleString()}`, 190, finalY, { align: 'right' });

        // Footer
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(148, 163, 184);
        doc.text('This is a computer generated document and does not require a signature.', 105, 280, { align: 'center' });

        doc.save(`Salary_Slip_${slip.month.replace(' ', '_')}.pdf`);
    };

    if (loading) return <div className="p-8 text-center text-slate-500 flex items-center justify-center gap-2 transition-colors"><Loader2 className="animate-spin text-orange-500" /> <span className="dark:text-slate-400">Loading payroll history...</span></div>;

    if (payrolls.length === 0) {
        return (
            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 p-12 text-center max-w-2xl mx-auto mt-8 transition-colors">
                <div className="w-16 h-16 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Briefcase className="text-slate-300 dark:text-slate-600" size={32} />
                </div>
                <h3 className="font-bold text-slate-800 dark:text-slate-200">No Payroll Records Found</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">Your salary history will appear here once processed by administration.</p>
            </div>
        );
    }

    const latestSalary = payrolls[0];

    return (
        <div className="space-y-6">
            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden max-w-2xl mx-auto transition-colors">
                <div className="p-6 bg-slate-900 dark:bg-slate-950 text-white flex justify-between items-center transition-colors">
                    <div>
                        <h3 className="font-bold text-lg flex items-center gap-2">
                            <Briefcase className="text-orange-500" size={20} /> Latest Salary Slip
                        </h3>
                        <p className="text-slate-400 text-xs mt-1">For the month of {latestSalary.month}</p>
                    </div>
                    <div className={`px-3 py-1 rounded font-bold text-xs uppercase tracking-wide text-white ${latestSalary.status === 'PAID' ? 'bg-green-500' : 'bg-orange-500'}`}>
                        {latestSalary.status}
                    </div>
                </div>
                <div className="p-6">
                    <div className="grid grid-cols-2 gap-y-4 gap-x-8 text-sm">
                        <div className="flex justify-between">
                            <span className="text-slate-500 dark:text-slate-400">Basic Pay</span>
                            <span className="font-bold text-slate-800 dark:text-slate-200">₹{latestSalary.basic_pay.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-500 dark:text-slate-400">HRA</span>
                            <span className="font-bold text-slate-800 dark:text-slate-200">₹{latestSalary.hra.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-500 dark:text-slate-400">Allowances</span>
                            <span className="font-bold text-slate-800 dark:text-slate-200">₹{latestSalary.allowances.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-500 dark:text-slate-400">Deductions (PF/Tax)</span>
                            <span className="font-bold text-red-600">-₹{latestSalary.deductions.toLocaleString()}</span>
                        </div>
                    </div>
                    <div className="mt-6 pt-6 border-t border-dashed border-slate-300 dark:border-slate-700 flex justify-between items-center transition-colors">
                        <span className="font-bold text-lg text-slate-900 dark:text-slate-100">Net Salary</span>
                        <span className="font-bold text-2xl text-green-600">₹{latestSalary.net_salary.toLocaleString()}</span>
                    </div>
                    <button
                        onClick={() => downloadSlip(latestSalary)}
                        className="w-full mt-6 bg-orange-50 dark:bg-orange-500/10 text-orange-600 font-bold py-2 rounded-lg border border-orange-200 dark:border-orange-500/20 hover:bg-orange-100 dark:hover:bg-orange-500/20 transition-colors flex items-center justify-center gap-2"
                    >
                        <Download size={16} /> Download Slip PDF
                    </button>
                </div>
            </div>

            {payrolls.length > 1 && (
                <div className="max-w-2xl mx-auto">
                    <h4 className="font-bold text-slate-800 dark:text-slate-200 mb-4 px-1">Previous Slips</h4>
                    <div className="space-y-3">
                        {payrolls.slice(1).map((slip) => (
                            <div key={slip.id} className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex justify-between items-center hover:shadow-md transition-all">
                                <div>
                                    <p className="font-bold text-slate-800 dark:text-slate-200 text-sm">{slip.month}</p>
                                    <p className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">{slip.status} • Net: ₹{slip.net_salary.toLocaleString()}</p>
                                </div>
                                <button
                                    onClick={() => downloadSlip(slip)}
                                    className="p-2 text-slate-400 hover:text-orange-600 transition-colors"
                                >
                                    <Download size={18} />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

// --- STAFF COMMUNICATION MODULE ---
export const StaffCommunicationModule: React.FC<{ currentUser: UserType }> = ({ currentUser }) => {
    const [view, setView] = useState<'CHATS' | 'NOTIFICATIONS'>('CHATS');
    const [students, setStudents] = useState<UserType[]>([]);
    const [selectedStudent, setSelectedStudent] = useState<UserType | null>(null);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [broadcasting, setBroadcasting] = useState(false);
    const [broadcastMessage, setBroadcastMessage] = useState('');
    const [notifications, setNotifications] = useState<any[]>([]);
    const [loadingNotifications, setLoadingNotifications] = useState(false);
    const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({});

    useEffect(() => {
        fetchStudents();
        loadUnreadCounts();

        // Subscribe to NEW messages for REAL-TIME unread badges
        const subscription = subscribeToMessages(currentUser.id, (payload) => {
            setUnreadCounts(prev => ({
                ...prev,
                [payload.new.sender_id]: (prev[payload.new.sender_id] || 0) + 1
            }));

            // If the sender is the currently selected student, mark as read immediately
            if (selectedStudent && payload.new.sender_id === selectedStudent.id) {
                markAllMessagesAsRead(currentUser.id, selectedStudent.id);
                setUnreadCounts(prev => {
                    const next = { ...prev };
                    delete next[payload.new.sender_id];
                    return next;
                });
            }
        });

        if (view === 'NOTIFICATIONS') {
            loadAllNotifications();
        }

        return () => {
            subscription.unsubscribe();
        };
    }, [view, selectedStudent?.id]);

    const loadUnreadCounts = async () => {
        try {
            const counts = await fetchUnreadMessageCounts(currentUser.id);
            setUnreadCounts(counts);
        } catch (err) {
            console.error('Error loading unread counts:', err);
        }
    };

    const handleSelectStudent = async (student: UserType) => {
        setSelectedStudent(student);
        if (unreadCounts[student.id]) {
            try {
                await markAllMessagesAsRead(currentUser.id, student.id);
                setUnreadCounts(prev => {
                    const next = { ...prev };
                    delete next[student.id];
                    return next;
                });
            } catch (err) {
                console.error('Error marking messages as read:', err);
            }
        }
    };

    const fetchStudents = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .eq('role', 'STUDENT')
                .order('name');

            if (error) throw error;
            setStudents(data || []);
        } catch (err) {
            console.error('Error fetching students:', err);
        } finally {
            setLoading(false);
        }
    };

    const loadAllNotifications = async () => {
        try {
            setLoadingNotifications(true);
            const data = await fetchAllUserMessages(currentUser.id);
            setNotifications(data || []);
        } catch (err) {
            console.error('Error fetching notifications:', err);
        } finally {
            setLoadingNotifications(false);
        }
    };

    const handleBroadcast = async () => {
        if (!broadcastMessage.trim()) return;
        if (!confirm(`Send this message to ALL ${students.length} students?`)) return;

        try {
            setBroadcasting(true);
            const promises = students.map(student =>
                sendMessage(currentUser.id, student.id, broadcastMessage)
            );
            await Promise.all(promises);
            alert('Broadcast sent successfully!');
            setBroadcastMessage('');
            if (view === 'NOTIFICATIONS') loadAllNotifications();
        } catch (err) {
            alert('Error sending broadcast');
        } finally {
            setBroadcasting(false);
        }
    };

    const filteredStudents = students.filter(s =>
        s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (s.student_id && s.student_id.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    return (
        <div className="flex flex-col h-[calc(100vh-140px)] gap-4">
            {/* Tab Header */}
            <div className="overflow-x-auto pb-2 scrollbar-hide">
                <div className="flex gap-4 border-b border-slate-200 min-w-max">
                    <button
                        onClick={() => setView('CHATS')}
                        className={`px-4 py-2 text-sm font-bold transition-all whitespace-nowrap ${view === 'CHATS' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                        Direct Chats
                    </button>
                    <button
                        onClick={() => setView('NOTIFICATIONS')}
                        className={`px-4 py-2 text-sm font-bold transition-all whitespace-nowrap ${view === 'NOTIFICATIONS' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                        All Notifications (Sent/Received)
                    </button>
                </div>
            </div>

            {view === 'CHATS' ? (
                <div className="flex flex-1 gap-4 overflow-hidden relative">
                    {/* Sidebar */}
                    <div className={`w-full md:w-1/3 bg-white rounded-xl border border-slate-200 flex flex-col overflow-hidden ${selectedStudent ? 'hidden md:flex' : 'flex'}`}>
                        <div className="p-4 border-b border-slate-100">
                            <h3 className="font-bold text-slate-800 mb-2">Students</h3>
                            <div className="relative">
                                <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
                                <input
                                    type="text"
                                    placeholder="Search students..."
                                    value={searchTerm}
                                    onChange={e => setSearchTerm(e.target.value)}
                                    className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-400"
                                />
                            </div>
                        </div>
                        <div className="flex-1 overflow-y-auto">
                            {loading ? <div className="p-4 text-center"><Loader2 className="animate-spin mx-auto" /></div> :
                                filteredStudents.map(student => (
                                    <div
                                        key={student.id}
                                        onClick={() => handleSelectStudent(student)}
                                        className={`p-3 border-b border-slate-50 cursor-pointer hover:bg-slate-50 transition-colors flex items-center justify-between gap-3 ${selectedStudent?.id === student.id ? 'bg-blue-50 border-l-4 border-l-blue-500' : ''}`}
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-500 font-bold overflow-hidden">
                                                {student.avatar ? <img src={student.avatar} className="w-full h-full object-cover" /> : student.name.charAt(0)}
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-slate-800 text-sm">{student.name}</h4>
                                                <p className="text-xs text-slate-500">{student.student_id || 'No Roll No'}</p>
                                            </div>
                                        </div>
                                        {unreadCounts[student.id] > 0 && (
                                            <span className="bg-green-500 text-white text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center">
                                                {unreadCounts[student.id] > 9 ? '9+' : unreadCounts[student.id]}
                                            </span>
                                        )}
                                    </div>
                                ))}
                        </div>

                        {/* Broadcast Section */}
                        <div className="p-4 bg-slate-50 border-t border-slate-200">
                            <p className="text-xs font-bold text-slate-500 mb-2 uppercase">Broadcast Message</p>
                            <textarea
                                value={broadcastMessage}
                                onChange={e => setBroadcastMessage(e.target.value)}
                                placeholder="Message to all students..."
                                className="w-full text-sm border rounded-lg p-2 mb-2 resize-none"
                                rows={2}
                            />
                            <button
                                onClick={handleBroadcast}
                                disabled={broadcasting}
                                className="w-full py-2 bg-slate-900 text-white rounded-lg text-xs font-bold hover:bg-slate-800 disabled:opacity-50"
                            >
                                {broadcasting ? 'Sending...' : 'Send to All'}
                            </button>
                        </div>
                    </div>

                    {/* Main Chat Area */}
                    <div className={`flex-1 ${selectedStudent ? 'flex' : 'hidden md:flex'}`}>
                        {selectedStudent ? (
                            <ChatInterface
                                currentUser={currentUser}
                                otherUser={selectedStudent}
                                height="h-full"
                                onBack={() => setSelectedStudent(null)}
                            />
                        ) : (
                            <div className="h-full bg-white rounded-xl border border-slate-200 flex items-center justify-center text-slate-400 flex-col gap-4 w-full">
                                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center">
                                    <MessageSquare size={32} />
                                </div>
                                <p>Select a student to start chatting</p>
                            </div>
                        )}
                    </div>
                </div>
            ) : (
                <div className="flex-1 bg-white rounded-xl border border-slate-200 overflow-y-auto p-4 space-y-4">
                    <h3 className="font-bold text-slate-800 border-b pb-2 flex items-center gap-2">
                        <Clock size={20} className="text-blue-500" /> Recent Communication Activity
                    </h3>

                    {loadingNotifications ? (
                        <div className="flex justify-center items-center h-40 text-slate-400">
                            <Loader2 className="animate-spin mr-2" /> Loading notifications...
                        </div>
                    ) : notifications.length === 0 ? (
                        <div className="flex justify-center items-center h-40 text-slate-400 italic">
                            No communication history found.
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {notifications.map((msg) => {
                                const isSent = msg.sender_id === currentUser.id;
                                const otherParty = isSent ? msg.receiver : msg.sender;

                                return (
                                    <div key={msg.id} className={`p-4 rounded-xl border transition-all hover:shadow-md ${isSent ? 'bg-blue-50/30 border-blue-100' : 'bg-white border-slate-100'}`}>
                                        <div className="flex justify-between items-start mb-2">
                                            <div className="flex items-center gap-2">
                                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${isSent ? 'bg-blue-600 text-white' : 'bg-green-600 text-white'}`}>
                                                    {isSent ? 'Outcome (Sent)' : 'Income (Received)'}
                                                </span>
                                                <span className="text-xs font-bold text-slate-700">
                                                    {isSent ? 'To: ' : 'From: '} {otherParty?.name || 'Unknown'}
                                                </span>
                                            </div>
                                            <span className="text-[10px] text-slate-400 font-medium">
                                                {new Date(msg.created_at).toLocaleString()}
                                            </span>
                                        </div>
                                        <p className="text-sm text-slate-600 line-clamp-2">{msg.content}</p>
                                        {msg.media_url && (
                                            <div className="mt-2 text-[10px] font-bold text-blue-500 flex items-center gap-1">
                                                <FileText size={12} /> Attachment included
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

// --- STAFF STUDENT DOCUMENTS MANAGER (Separate Section) ---
export const StaffStudentDocumentsManager: React.FC = () => {
    const [students, setStudents] = useState<Student[]>([]);
    const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
    const [documents, setDocuments] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadingDocs, setLoadingDocs] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedDocForPreview, setSelectedDocForPreview] = useState<any>(null);
    const [toastNotifications, setToastNotifications] = useState<{ id: string, studentName: string, docName: string, timestamp: Date }[]>([]);

    useEffect(() => {
        fetchStudents();
        // Subscribe to realtime document uploads
        const channel = supabase
            .channel('student-documents-realtime')
            .on('postgres_changes',
                { event: 'INSERT', schema: 'public', table: 'student_documents' },
                async (payload) => {
                    // Fetch student name for the notification
                    const { data: student } = await supabase
                        .from('profiles')
                        .select('name')
                        .eq('id', payload.new.student_id)
                        .single();

                    const newToast = {
                        id: payload.new.id,
                        studentName: student?.name || 'A student',
                        docName: payload.new.name,
                        timestamp: new Date()
                    };
                    setToastNotifications(prev => [newToast, ...prev.slice(0, 4)]);

                    // Auto-remove toast after 5 seconds
                    setTimeout(() => {
                        setToastNotifications(prev => prev.filter(t => t.id !== newToast.id));
                    }, 5000);

                    // Refresh docs if viewing that student
                    if (selectedStudent?.id === payload.new.student_id) {
                        fetchStudentDocuments(selectedStudent.id);
                    }
                }
            )
            .subscribe();

        return () => {
            channel.unsubscribe();
        };
    }, [selectedStudent]);

    const fetchStudents = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('profiles')
                .select('id, name, student_id, email')
                .eq('role', 'STUDENT')
                .order('name');

            if (error) throw error;
            setStudents(data || []);
        } catch (err) {
            console.error('Error fetching students:', err);
        } finally {
            setLoading(false);
        }
    };

    const fetchStudentDocuments = async (studentId: string) => {
        try {
            setLoadingDocs(true);
            const { data, error } = await supabase
                .from('student_documents')
                .select('*')
                .eq('student_id', studentId)
                .order('created_at', { ascending: false });

            if (error) throw error;
            setDocuments(data || []);
        } catch (err) {
            console.error('Error fetching documents:', err);
            setDocuments([]);
        } finally {
            setLoadingDocs(false);
        }
    };

    const handleDownload = async (doc: any) => {
        try {
            const response = await fetch(doc.file_url);
            const blob = await response.blob();
            const blobUrl = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = blobUrl;
            link.download = doc.name;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(blobUrl);
        } catch (err) {
            window.open(doc.file_url, '_blank');
        }
    };

    const getCategoryColor = (category: string) => {
        switch (category) {
            case 'Marks': return 'bg-green-100 text-green-700';
            case 'Certificate': return 'bg-blue-100 text-blue-700';
            case 'Transcript': return 'bg-purple-100 text-purple-700';
            default: return 'bg-slate-100 text-slate-700';
        }
    };

    const filteredStudents = students.filter(s =>
        s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (s.student_id && s.student_id.toLowerCase().includes(searchQuery.toLowerCase())) ||
        s.email.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="space-y-6">
            {/* WhatsApp-style Toast Notifications */}
            <div className="fixed top-4 right-4 z-50 space-y-2">
                {toastNotifications.map(toast => (
                    <div
                        key={toast.id}
                        className="bg-green-500 text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 animate-in slide-in-from-right duration-300 max-w-sm"
                    >
                        <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                            <Upload size={20} />
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="font-bold text-sm truncate">{toast.studentName}</p>
                            <p className="text-xs text-green-100 truncate">Uploaded: {toast.docName}</p>
                        </div>
                        <button
                            onClick={() => setToastNotifications(prev => prev.filter(t => t.id !== toast.id))}
                            className="p-1 hover:bg-white/20 rounded-full transition-colors"
                        >
                            <X size={16} />
                        </button>
                    </div>
                ))}
            </div>

            {/* Header */}
            <div className="bg-gradient-to-r from-slate-900 to-slate-800 rounded-2xl p-6 text-white">
                <h2 className="text-2xl font-bold flex items-center gap-3">
                    <FileText className="text-orange-500" size={28} />
                    Student Documents
                </h2>
                <p className="text-slate-400 mt-1">View and download documents uploaded by students</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Student List Panel */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                    <div className="p-4 bg-slate-50 border-b border-slate-200">
                        <h3 className="font-bold text-slate-800 flex items-center gap-2 mb-3">
                            <User size={18} className="text-orange-500" /> Select Student
                        </h3>
                        <div className="relative">
                            <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
                            <input
                                type="text"
                                placeholder="Search by name, ID, or email..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:border-orange-500 outline-none"
                            />
                        </div>
                    </div>
                    <div className="max-h-[600px] overflow-y-auto">
                        {loading ? (
                            <div className="p-8 text-center text-slate-400">
                                <Loader2 className="animate-spin mx-auto mb-2" size={24} />
                                <p className="text-sm">Loading students...</p>
                            </div>
                        ) : filteredStudents.length === 0 ? (
                            <div className="p-8 text-center text-slate-400 text-sm">No students found.</div>
                        ) : (
                            filteredStudents.map(student => (
                                <div
                                    key={student.id}
                                    onClick={() => {
                                        setSelectedStudent(student);
                                        fetchStudentDocuments(student.id);
                                    }}
                                    className={`p-4 border-b border-slate-100 cursor-pointer hover:bg-orange-50 transition-colors flex items-center gap-3 ${selectedStudent?.id === student.id ? 'bg-orange-50 border-l-4 border-l-orange-500' : ''}`}
                                >
                                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white font-bold text-lg">
                                        {student.name.charAt(0)}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h4 className="font-bold text-slate-800 truncate">{student.name}</h4>
                                        <p className="text-xs text-slate-500 truncate">{student.student_id || student.email}</p>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Documents Panel */}
                <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                    {selectedStudent ? (
                        <>
                            <div className="p-5 bg-gradient-to-r from-slate-900 to-slate-800 text-white">
                                <div className="flex items-center gap-4">
                                    <div className="w-14 h-14 rounded-full bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white font-bold text-2xl">
                                        {selectedStudent.name.charAt(0)}
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-xl">{selectedStudent.name}</h3>
                                        <p className="text-sm text-slate-400">{selectedStudent.email}</p>
                                    </div>
                                </div>
                                <div className="mt-4 flex items-center gap-4">
                                    <div className="px-3 py-1 bg-white/10 rounded-lg text-sm">
                                        <span className="font-bold text-orange-400">{documents.length}</span> Documents
                                    </div>
                                </div>
                            </div>
                            <div className="p-6">
                                {loadingDocs ? (
                                    <div className="flex justify-center items-center py-16">
                                        <Loader2 className="animate-spin text-orange-500" size={32} />
                                        <span className="ml-3 text-slate-500">Loading documents...</span>
                                    </div>
                                ) : documents.length === 0 ? (
                                    <div className="text-center py-16">
                                        <FileText size={56} className="mx-auto mb-4 text-slate-200" />
                                        <p className="text-slate-500 font-medium">No documents uploaded yet</p>
                                        <p className="text-sm text-slate-400 mt-1">This student hasn't uploaded any documents.</p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {documents.map((doc: any) => (
                                            <div key={doc.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 hover:shadow-md hover:border-orange-200 transition-all">
                                                <div className="flex items-start gap-4">
                                                    <div className="p-3 bg-white rounded-lg text-slate-600 border border-slate-200 shadow-sm">
                                                        <FileText size={24} />
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <h4 className="font-semibold text-slate-800 text-sm truncate" title={doc.name}>{doc.name}</h4>
                                                        <p className="text-xs text-slate-500 mt-0.5">{doc.file_type} • {doc.file_size}</p>
                                                        <p className="text-xs text-slate-400">{new Date(doc.created_at).toLocaleDateString()}</p>
                                                        <span className={`inline-block mt-2 px-2 py-0.5 rounded text-[10px] font-bold ${getCategoryColor(doc.category)}`}>
                                                            {doc.category}
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="flex gap-2 mt-4">
                                                    <button
                                                        onClick={() => setSelectedDocForPreview(doc)}
                                                        className="flex-1 px-3 py-2.5 bg-slate-900 hover:bg-orange-500 text-white rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2"
                                                    >
                                                        <Eye size={14} /> Preview
                                                    </button>
                                                    <button
                                                        onClick={() => handleDownload(doc)}
                                                        className="px-4 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2"
                                                    >
                                                        <Download size={14} /> Download
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </>
                    ) : (
                        <div className="flex flex-col items-center justify-center h-full py-24 text-slate-400">
                            <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                                <User size={40} className="text-slate-300" />
                            </div>
                            <p className="font-medium">Select a student</p>
                            <p className="text-sm">Choose from the list to view their documents</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Document Preview Modal */}
            {selectedDocForPreview && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm p-4 animate-in fade-in" onClick={() => setSelectedDocForPreview(null)}>
                    <div className="bg-white rounded-xl w-full max-w-5xl h-[90vh] flex flex-col overflow-hidden shadow-2xl animate-in zoom-in-50" onClick={e => e.stopPropagation()}>
                        <div className="p-4 border-b flex justify-between items-center bg-slate-900 text-white shrink-0">
                            <div>
                                <h3 className="font-bold text-lg">{selectedDocForPreview.name}</h3>
                                <p className="text-xs text-slate-400">
                                    {selectedDocForPreview.file_size} • {new Date(selectedDocForPreview.created_at).toLocaleDateString()} •
                                    <span className={`ml-1 px-2 py-0.5 rounded text-[10px] font-bold ${getCategoryColor(selectedDocForPreview.category)}`}>
                                        {selectedDocForPreview.category}
                                    </span>
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => handleDownload(selectedDocForPreview)}
                                    className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs font-bold transition-all flex items-center gap-2"
                                >
                                    <Download size={16} /> Download
                                </button>
                                <button onClick={() => setSelectedDocForPreview(null)} className="p-2 hover:bg-slate-700 rounded-full transition-colors">
                                    <X size={20} />
                                </button>
                            </div>
                        </div>
                        <div className="flex-1 bg-slate-100 flex items-center justify-center overflow-auto p-4">
                            {selectedDocForPreview.file_type === 'PDF' ? (
                                <iframe src={selectedDocForPreview.file_url} className="w-full h-full rounded-lg shadow-sm border border-slate-200" title="PDF Preview"></iframe>
                            ) : ['JPG', 'JPEG', 'PNG', 'GIF', 'WEBP'].includes(selectedDocForPreview.file_type) ? (
                                <img src={selectedDocForPreview.file_url} alt="Preview" className="max-w-full max-h-full object-contain rounded shadow-lg" />
                            ) : (
                                <div className="text-center text-slate-500">
                                    <FileText size={64} className="mx-auto mb-4 opacity-20" />
                                    <p>Preview not available for this file type.</p>
                                    <button onClick={() => handleDownload(selectedDocForPreview)} className="mt-4 px-6 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors flex items-center gap-2 mx-auto">
                                        <Download size={18} /> Download File
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
