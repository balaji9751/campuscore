import React, { useState, useEffect } from 'react';
import { supabase, fetchAllUserMessages, fetchUnreadMessageCounts, markAllMessagesAsRead, subscribeToMessages } from '../../services/supabaseService';
import {
    TrendingUp, Trophy, FileClock, AlertCircle,
    CheckCircle, Shield, X, CreditCard, Loader2, Download,
    Upload, FileText, Eye, Trash2, BookOpen, Search, MessageSquare, Clock
} from 'lucide-react';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { ExamResult, FeeInvoice, DocumentFile, User as UserType } from '../../types';
import { ChatInterface } from '../ChatInterface';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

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

// --- EXAMS & MARKS MODULE ---
export const ExamsModule: React.FC<{ user: any }> = ({ user }) => {
    const [activeTab, setActiveTab] = useState<'RESULTS' | 'SCHEDULES'>('RESULTS');
    const [liveMarks, setLiveMarks] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [schedules, setSchedules] = useState<any[]>([]);

    useEffect(() => {
        if (user) {
            fetchLiveMarks();
            fetchSchedules();
        }
    }, [user]);

    const fetchSchedules = async () => {
        try {
            const { data, error } = await supabase
                .from('exam_schedules')
                .select('*')
                .order('exam_date', { ascending: true });
            if (!error) setSchedules(data || []);
        } catch (err) {
            console.error('Error fetching schedules:', err);
        }
    };

    const fetchLiveMarks = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('student_marks')
                .select('*')
                .eq('student_id', user.id);

            if (error) throw error;
            setLiveMarks(data || []);
        } catch (err) {
            console.error('Error fetching live marks:', err);
        } finally {
            setLoading(false);
        }
    };

    // Derived data for display
    const iit1Results = liveMarks.map(m => ({ subject: m.subject, marks: m.iit1, total: 50 }));
    const iit2Results = liveMarks.map(m => ({ subject: m.subject, marks: m.iit2, total: 50 }));
    const assign1Results = liveMarks.map(m => ({ subject: m.subject, marks: m.assign1, total: 10 }));
    const assign2Results = liveMarks.map(m => ({ subject: m.subject, marks: m.assign2, total: 10 }));
    const semesterMarks = liveMarks.map(m => ({
        subject: m.subject,
        marks: Math.round(((m.iit1 + m.iit2 + (m.assign1 || 0) + (m.assign2 || 0)) / 120) * 100),
        total: 100
    }));



    const getExamStatus = (date: string) => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const examDate = new Date(date);
        examDate.setHours(0, 0, 0, 0);

        if (examDate < today) return { label: 'Completed', color: 'text-green-600 bg-green-50' };
        if (examDate.getTime() === today.getTime()) return { label: 'Active Today', color: 'text-orange-600 bg-orange-50 animate-pulse border border-orange-100' };
        return { label: 'Upcoming', color: 'text-blue-600 bg-blue-50' };
    };

    const iit1Schedule = schedules.filter(s => s.exam_type === 'IIT 1').map(s => ({
        date: s.exam_date,
        time: s.exam_time,
        subject: s.subject,
        venue: s.venue || 'Exam Hall A',
        status: getExamStatus(s.exam_date)
    }));

    const iit2Schedule = schedules.filter(s => s.exam_type === 'IIT 2').map(s => ({
        date: s.exam_date,
        time: s.exam_time,
        subject: s.subject,
        venue: s.venue || 'Exam Hall A',
        status: getExamStatus(s.exam_date)
    }));

    const semesterSchedule = schedules.filter(s => s.exam_type === 'Semester').map(s => ({
        date: s.exam_date,
        time: s.exam_time,
        subject: s.subject,
        venue: s.venue || 'Exam Hall A',
        status: getExamStatus(s.exam_date)
    }));

    return (
        <div className="space-y-6">

            <div className="overflow-x-auto pb-1 scrollbar-hide">
                <div className="flex bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800 min-w-max shadow-sm">
                    <button
                        onClick={() => setActiveTab('RESULTS')}
                        className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'RESULTS' ? 'bg-slate-900 text-white shadow-md' : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'}`}
                    >
                        Performance & Results
                    </button>
                    <button
                        onClick={() => setActiveTab('SCHEDULES')}
                        className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'SCHEDULES' ? 'bg-orange-500 text-white shadow-md' : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'}`}
                    >
                        Exam Schedules
                    </button>
                </div>
            </div>

            {activeTab === 'RESULTS' ? (
                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
                    <div className="grid grid-cols-1 gap-6">
                        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800">
                            <h4 className="font-bold text-slate-800 dark:text-slate-200 mb-4">Semester Performance Analysis</h4>
                            <div className="h-32 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={semesterMarks}>
                                        <XAxis dataKey="subject" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                                        <Tooltip cursor={{ fill: '#f1f5f9' }} />
                                        <Bar dataKey="marks" fill="#f97316" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* IIT 1 Results */}
                        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
                            <div className="p-4 bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
                                <h3 className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2 text-sm md:text-base">
                                    <Trophy size={18} className="text-orange-500" /> Internal Assessment 1 (IIT 1)
                                </h3>
                                <span className="text-[10px] font-bold bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-2 py-1 rounded">RESULT</span>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm min-w-[300px]">
                                    <thead className="text-slate-500 dark:text-slate-400 text-xs uppercase bg-slate-50/50 dark:bg-slate-900/50">
                                        <tr>
                                            <th className="p-3 pl-4">Subject</th>
                                            <th className="p-3 text-right">Marks</th>
                                            <th className="p-3 pr-4 text-right">Total</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                        {iit1Results.length === 0 ? (
                                            <tr><td colSpan={3} className="p-8 text-center text-slate-400 font-medium italic">No results published yet.</td></tr>
                                        ) : iit1Results.map((r, i) => (
                                            <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                                                <td className="p-3 pl-4 font-medium text-slate-700 dark:text-slate-300">{r.subject}</td>
                                                <td className="p-3 text-right font-bold text-slate-900 dark:text-slate-100">{r.marks}</td>
                                                <td className="p-3 pr-4 text-right text-slate-500 dark:text-slate-400">{r.total}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* IIT 2 Results */}
                        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
                            <div className="p-4 bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
                                <h3 className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2 text-sm md:text-base">
                                    <Trophy size={18} className="text-blue-500" /> Internal Assessment 2 (IIT 2)
                                </h3>
                                <span className="text-[10px] font-bold bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-2 py-1 rounded">RESULT</span>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm min-w-[300px]">
                                    <thead className="text-slate-500 dark:text-slate-400 text-xs uppercase bg-slate-50/50 dark:bg-slate-900/50">
                                        <tr>
                                            <th className="p-3 pl-4">Subject</th>
                                            <th className="p-3 text-right">Marks</th>
                                            <th className="p-3 pr-4 text-right">Total</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                        {iit2Results.length === 0 ? (
                                            <tr><td colSpan={3} className="p-8 text-center text-slate-400 font-medium italic">No results published yet.</td></tr>
                                        ) : iit2Results.map((r, i) => (
                                            <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                                                <td className="p-3 pl-4 font-medium text-slate-700 dark:text-slate-300">{r.subject}</td>
                                                <td className="p-3 text-right font-bold text-slate-900 dark:text-slate-100">{r.marks}</td>
                                                <td className="p-3 pr-4 text-right text-slate-500 dark:text-slate-400">{r.total}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Assignment 1 Results */}
                        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
                            <div className="p-4 bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
                                <h3 className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2 text-sm md:text-base">
                                    <FileText size={18} className="text-green-500" /> Assignment 1
                                </h3>
                                <span className="text-[10px] font-bold bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-2 py-1 rounded">RESULT</span>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm min-w-[300px]">
                                    <thead className="text-slate-500 dark:text-slate-400 text-xs uppercase bg-slate-50/50 dark:bg-slate-900/50">
                                        <tr>
                                            <th className="p-3 pl-4">Subject</th>
                                            <th className="p-3 text-right">Marks</th>
                                            <th className="p-3 pr-4 text-right">Total</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                        {assign1Results.length === 0 ? (
                                            <tr><td colSpan={3} className="p-8 text-center text-slate-400 font-medium italic">No results published yet.</td></tr>
                                        ) : assign1Results.map((r, i) => (
                                            <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                                                <td className="p-3 pl-4 font-medium text-slate-700 dark:text-slate-300">{r.subject}</td>
                                                <td className="p-3 text-right font-bold text-slate-900 dark:text-slate-100">{r.marks}</td>
                                                <td className="p-3 pr-4 text-right text-slate-500 dark:text-slate-400">{r.total}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Assignment 2 Results */}
                        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
                            <div className="p-4 bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
                                <h3 className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2 text-sm md:text-base">
                                    <FileText size={18} className="text-purple-500" /> Assignment 2
                                </h3>
                                <span className="text-[10px] font-bold bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-2 py-1 rounded">RESULT</span>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm min-w-[300px]">
                                    <thead className="text-slate-500 dark:text-slate-400 text-xs uppercase bg-slate-50/50 dark:bg-slate-900/50">
                                        <tr>
                                            <th className="p-3 pl-4">Subject</th>
                                            <th className="p-3 text-right">Marks</th>
                                            <th className="p-3 pr-4 text-right">Total</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                        {assign2Results.length === 0 ? (
                                            <tr><td colSpan={3} className="p-8 text-center text-slate-400 font-medium italic">No results published yet.</td></tr>
                                        ) : assign2Results.map((r, i) => (
                                            <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                                                <td className="p-3 pl-4 font-medium text-slate-700 dark:text-slate-300">{r.subject}</td>
                                                <td className="p-3 text-right font-bold text-slate-900 dark:text-slate-100">{r.marks}</td>
                                                <td className="p-3 pr-4 text-right text-slate-500 dark:text-slate-400">{r.total}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* IIT 1 Schedule */}
                        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
                            <div className="p-5 bg-gradient-to-r from-orange-500 to-orange-600 text-white">
                                <h3 className="font-bold text-lg flex items-center gap-2">
                                    <FileClock size={20} /> IIT 1 Exam Schedule
                                </h3>
                                <p className="text-orange-100 text-xs mt-1">September 2024 Series</p>
                            </div>
                            <div className="p-4">
                                {iit1Schedule.length === 0 ? (
                                    <div className="p-8 text-center text-slate-400 italic">No schedule published yet.</div>
                                ) : iit1Schedule.map((exam, i) => (
                                    <div key={i} className="flex items-center gap-4 py-3 border-b border-slate-100 dark:border-slate-800 last:border-0">
                                        <div className="bg-orange-50 dark:bg-orange-500/10 text-orange-700 dark:text-orange-400 font-bold p-2 rounded text-center w-16 text-sm leading-tight border border-orange-100 dark:border-orange-500/20">
                                            {exam.date.split('-')[2]}<br /><span className="text-[10px] font-normal text-slate-500 dark:text-slate-400">{new Date(exam.date).toLocaleString('default', { month: 'short' }).toUpperCase()}</span>
                                        </div>
                                        <div className="flex justify-between items-center flex-1">
                                            <div>
                                                <h4 className="font-bold text-slate-800 dark:text-slate-200 text-sm">{exam.subject}</h4>
                                                <p className="text-xs text-slate-500 dark:text-slate-400">{exam.time}</p>
                                            </div>
                                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${exam.status.color}`}>
                                                {exam.status.label}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* IIT 2 Schedule */}
                        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
                            <div className="p-5 bg-gradient-to-r from-slate-800 to-slate-900 text-white">
                                <h3 className="font-bold text-lg flex items-center gap-2">
                                    <FileClock size={20} /> IIT 2 Exam Schedule
                                </h3>
                                <p className="text-slate-400 text-xs mt-1">October 2024 Series</p>
                            </div>
                            <div className="p-4">
                                {iit2Schedule.length === 0 ? (
                                    <div className="p-8 text-center text-slate-400 italic">No schedule published yet.</div>
                                ) : iit2Schedule.map((exam, i) => (
                                    <div key={i} className="flex items-center gap-4 py-3 border-b border-slate-100 dark:border-slate-800 last:border-0">
                                        <div className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold p-2 rounded text-center w-16 text-sm leading-tight border border-slate-200 dark:border-slate-700">
                                            {exam.date.split('-')[2]}<br /><span className="text-[10px] font-normal text-slate-500 dark:text-slate-400">{new Date(exam.date).toLocaleString('default', { month: 'short' }).toUpperCase()}</span>
                                        </div>
                                        <div className="flex justify-between items-center flex-1">
                                            <div>
                                                <h4 className="font-bold text-slate-800 dark:text-slate-200 text-sm">{exam.subject}</h4>
                                                <p className="text-xs text-slate-500 dark:text-slate-400">{exam.time}</p>
                                            </div>
                                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${exam.status.color}`}>
                                                {exam.status.label}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Semester Schedule */}
                        {semesterSchedule.length > 0 && (
                            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden lg:col-span-2">
                                <div className="p-5 bg-gradient-to-r from-blue-600 to-blue-700 text-white">
                                    <h3 className="font-bold text-lg flex items-center gap-2">
                                        <FileClock size={20} /> Semester Exam Schedule
                                    </h3>
                                    <p className="text-blue-100 text-xs mt-1">Final Examinations</p>
                                </div>
                                <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-x-6">
                                    {semesterSchedule.map((exam, i) => (
                                        <div key={i} className="flex items-center gap-4 py-3 border-b border-slate-100 dark:border-slate-800 last:border-0">
                                            <div className="bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400 font-bold p-2 rounded text-center w-16 text-sm leading-tight border border-blue-100 dark:border-blue-500/20">
                                                {exam.date.split('-')[2]}<br /><span className="text-[10px] font-normal text-slate-500 dark:text-slate-400">{new Date(exam.date).toLocaleString('default', { month: 'short' }).toUpperCase()}</span>
                                            </div>
                                            <div className="flex justify-between items-center flex-1">
                                                <div>
                                                    <h4 className="font-bold text-slate-800 dark:text-slate-200 text-sm">{exam.subject}</h4>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">{exam.time}</p>
                                                </div>
                                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${exam.status.color}`}>
                                                    {exam.status.label}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 p-4 rounded-xl flex items-start gap-3">
                        <AlertCircle className="text-blue-600 dark:text-blue-400 shrink-0" size={20} />
                        <div>
                            <h4 className="text-sm font-bold text-blue-800 dark:text-blue-200">Exam Instructions</h4>
                            <ul className="text-xs text-blue-700 dark:text-blue-400 mt-1 list-disc pl-4 space-y-1">
                                <li>Students must carry their ID cards and Hall Tickets.</li>
                                <li>Reporting time is 15 minutes before the exam starts.</li>
                                <li>Mobile phones and smartwatches are strictly prohibited in the exam hall.</li>
                            </ul>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

interface MockPaymentModalProps {
    invoice: FeeInvoice;
    onClose: () => void;
    onSuccess: (id: string) => void;
}

const MockPaymentModal: React.FC<MockPaymentModalProps> = ({ invoice, onClose, onSuccess }) => {
    const [processing, setProcessing] = useState(false);
    const [success, setSuccess] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setProcessing(true);
        setTimeout(() => {
            setProcessing(false);
            setSuccess(true);
            setTimeout(() => {
                onSuccess(invoice.id);
            }, 2000);
        }, 2000);
    };

    if (success) {
        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4 animate-in fade-in duration-300">
                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-md p-8 flex flex-col items-center text-center animate-in zoom-in-95">
                    <div className="w-20 h-20 bg-green-100 dark:bg-green-500/20 text-green-600 dark:text-green-400 rounded-full flex items-center justify-center mb-4">
                        <CheckCircle size={40} />
                    </div>
                    <h3 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Payment Successful!</h3>
                    <p className="text-slate-500 dark:text-slate-400 mt-2">Your payment for {invoice.description} has been processed successfully.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4 animate-in fade-in duration-300">
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col animate-in slide-in-from-bottom-10">
                <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-900/50">
                    <h3 className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                        <Shield className="text-orange-500" size={18} /> Secure Payment Gateway
                    </h3>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 p-1 rounded-full transition-colors"><X size={20} /></button>
                </div>
                <div className="p-6">
                    <div className="mb-6 bg-orange-50 dark:bg-orange-500/10 p-4 rounded-xl border border-orange-100 dark:border-orange-500/20 flex justify-between items-center">
                        <div>
                            <p className="text-[10px] text-orange-600 dark:text-orange-400 font-bold uppercase tracking-wider">Total Amount</p>
                            <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">₹{invoice.amount.toLocaleString()}</p>
                        </div>
                        <div className="text-right">
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">Invoice ID</p>
                            <p className="text-sm font-mono text-slate-700 dark:text-slate-300">{invoice.id}</p>
                        </div>
                    </div>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase flex items-center gap-1">Card Information</label>
                            <div className="relative">
                                <CreditCard className="absolute left-3 top-3 text-slate-400" size={18} />
                                <input type="text" value="4242 4242 4242 4242" readOnly className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-mono text-slate-600 dark:text-slate-300 focus:outline-none cursor-not-allowed" />
                                <div className="absolute right-3 top-2.5 flex gap-1">
                                    <div className="w-6 h-4 bg-blue-600 rounded"></div>
                                    <div className="w-6 h-4 bg-red-500 rounded"></div>
                                </div>
                            </div>
                            <p className="text-[10px] text-slate-400 dark:text-slate-500">Sample card pre-filled for local demonstration.</p>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Expiry</label>
                                <input type="text" value="12/28" readOnly className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-mono text-slate-600 dark:text-slate-300 focus:outline-none cursor-not-allowed" />
                            </div>
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">CVC</label>
                                <input type="text" value="***" readOnly className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-mono text-slate-600 dark:text-slate-300 focus:outline-none cursor-not-allowed" />
                            </div>
                        </div>
                        <button type="submit" disabled={processing} className="w-full bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-bold py-3.5 rounded-xl hover:bg-orange-600 Transition-all shadow-lg hover:shadow-orange-500/25 flex justify-center items-center gap-2 mt-4">
                            {processing ? <><Loader2 className="animate-spin" size={18} /> Processing...</> : 'Pay Securely'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

// Update interface
interface FeesModuleProps {
    invoices: FeeInvoice[];
    onPay: (id: string, amount: number) => void;
    user: any;
}

export const FeesModule: React.FC<FeesModuleProps> = ({ invoices, onPay, user }) => {
    const [loading, setLoading] = useState(false);
    const [localPaymentInvoice, setLocalPaymentInvoice] = useState<FeeInvoice | null>(null);

    // Payment Modal State
    const [showPayModal, setShowPayModal] = useState(false);
    const [selectedInvoice, setSelectedInvoice] = useState<FeeInvoice | null>(null);
    const [payAmount, setPayAmount] = useState<number>(0);
    const [couponCode, setCouponCode] = useState("");
    const [discount, setDiscount] = useState(0);

    const openPaymentModal = (invoice: FeeInvoice) => {
        setSelectedInvoice(invoice);
        setPayAmount(invoice.amount); // Default to full amount
        setCouponCode("");
        setDiscount(0);
        setShowPayModal(true);
    };

    const handleApplyCoupon = () => {
        if (couponCode.toUpperCase() === 'MERIT25') {
            const disc = selectedInvoice ? selectedInvoice.amount * 0.25 : 0;
            setDiscount(disc);
            setPayAmount(prev => Math.max(0, (selectedInvoice?.amount || 0) - disc));
            alert("Coupon Applied! 25% Discount.");
        } else if (couponCode.toUpperCase() === 'WELCOME10') {
            const disc = selectedInvoice ? selectedInvoice.amount * 0.10 : 0;
            setDiscount(disc);
            setPayAmount(prev => Math.max(0, (selectedInvoice?.amount || 0) - disc));
            alert("Coupon Applied! 10% Discount.");
        } else {
            alert("Invalid Coupon Code");
            setDiscount(0);
        }
    };

    const loadRazorpayScript = (src: string) => {
        return new Promise((resolve) => {
            if (document.querySelector(`script[src="${src}"]`)) {
                resolve(true);
                return;
            }
            const script = document.createElement('script');
            script.src = src;
            script.onload = () => resolve(true);
            script.onerror = () => resolve(false);
            document.body.appendChild(script);
        });
    };

    const handlePaymentSubmit = async () => {
        if (!selectedInvoice) return;
        setShowPayModal(false);
        await handleRazorpayPayment(selectedInvoice, payAmount);
    };

    const handleRazorpayPayment = async (invoice: FeeInvoice, actualAmount: number) => {
        setLoading(true);

        // Fetch Key
        let razorpayKey = "rzp_test_RwAfbwS8vZKXOE"; // User Key Fallback
        try {
            const { data } = await supabase.from('academic_settings').select('value').eq('key', 'razorpay_key_id').single();
            if (data?.value) razorpayKey = data.value;
        } catch (e) { console.error('Error fetching key', e); }

        // If using the OLD dummy key, skip to mock. The new user key is valid, so we allow it.
        if (!razorpayKey || razorpayKey === "rzp_test_1234567890") {
            setLoading(false);
            setLocalPaymentInvoice({ ...invoice, amount: actualAmount }); // Use actual pay amount
            return;
        }

        const res = await loadRazorpayScript('https://checkout.razorpay.com/v1/checkout.js');

        if (!res) {
            setLoading(false);
            setLocalPaymentInvoice({ ...invoice, amount: actualAmount });
            return;
        }

        const options = {
            key: razorpayKey,
            amount: Math.round(actualAmount * 100), // Ensure integer paise
            currency: "INR",
            name: "Campus College",
            description: `Payment for ${invoice.description}`,
            image: "https://ui-avatars.com/api/?name=Edu+Nex&background=f97316&color=fff",
            handler: function (response: any) {
                // Pass extra details if needed, but onPay signature might need checking
                onPay(invoice.id, actualAmount);
                setLoading(false);
                alert(`Payment Successful! Payment ID: ${response.razorpay_payment_id}`);
            },
            prefill: {
                name: user?.name,
                email: user?.email,
                contact: user?.phone || "9999999999"
            },
            theme: { color: "#f97316" },
            modal: {
                ondismiss: function () { setLoading(false); }
            }
        };

        try {
            if (!window.Razorpay) throw new Error("Razorpay SDK not found");
            const rzp1 = new window.Razorpay(options);

            rzp1.on('payment.failed', function (response: any) {
                console.error("Razorpay Payment Failed:", response.error);
                setLocalPaymentInvoice({ ...invoice, amount: actualAmount }); // Fallback with custom amount
                setLoading(false);
            });
            rzp1.open();
        } catch (error) {
            console.error("Payment initialization error:", error);
            // Fallback to local
            setLocalPaymentInvoice({ ...invoice, amount: actualAmount });
            setLoading(false);
        }
    };

    const downloadReceipt = (invoice: FeeInvoice) => {
        try {
            const doc = new jsPDF();

            // Header
            doc.setFontSize(22);
            doc.setTextColor(249, 115, 22); // Orange-500
            doc.text('CAMPUS-ERP', 105, 20, { align: 'center' });

            doc.setFontSize(16);
            doc.setTextColor(51, 65, 85); // Slate-700
            doc.text('Fee Receipt', 105, 30, { align: 'center' });

            // Horizontal Line
            doc.setDrawColor(226, 232, 240);
            doc.line(20, 40, 190, 40);

            // Receipt Info
            doc.setFontSize(12);
            doc.text(`Receipt No: ${invoice.id.toUpperCase()}`, 20, 50);
            doc.text(`Status: ${invoice.status}`, 20, 57);
            doc.text(`Date of Issue: ${new Date().toLocaleDateString()}`, 130, 50);

            // Details Table
            autoTable(doc, {
                startY: 70,
                head: [['Description', 'Due Date', 'Amount (INR)']],
                body: [
                    [invoice.description, invoice.dueDate, `INR ${invoice.amount.toLocaleString()}`],
                ],
                theme: 'striped',
                headStyles: { fillColor: [249, 115, 22] },
            });

            const finalY = (doc as any).lastAutoTable.finalY + 10;

            doc.setFontSize(14);
            doc.setFont('helvetica', 'bold');
            doc.text(`Total Paid: INR ${invoice.amount.toLocaleString()}`, 190, finalY, { align: 'right' });

            // Footer
            doc.setFontSize(10);
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(148, 163, 184);
            doc.text('Payment processed securely via Campus-ERP Gateway.', 105, 280, { align: 'center' });

            doc.save(`Receipt_${invoice.id}.pdf`);
        } catch (error) {
            console.error("Receipt generation failed:", error);
            alert("Could not generate receipt PDF. Please try again.");
        }
    };

    return (
        <div className="space-y-6">
            {/* Mock Payment Modal */}
            {localPaymentInvoice && (
                <MockPaymentModal
                    invoice={localPaymentInvoice}
                    onClose={() => setLocalPaymentInvoice(null)}
                    onSuccess={(id) => { onPay(id); setLocalPaymentInvoice(null); }}
                />
            )}

            <div className="flex flex-col md:flex-row gap-4 mb-2">
                <div className="flex-1 bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between transition-colors shadow-sm">
                    <div>
                        <p className="text-slate-500 dark:text-slate-400 text-sm">Total Course Fees</p>
                        <h2 className="text-3xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                            ₹{invoices.reduce((acc, curr) => acc + curr.amount, 0).toLocaleString()}
                        </h2>
                    </div>
                    <div className="p-3 bg-blue-50 dark:bg-blue-500/10 text-blue-600 rounded-xl">
                        <FileText size={24} />
                    </div>
                </div>

                <div className="flex-1 bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between transition-colors shadow-sm">
                    <div>
                        <p className="text-slate-500 dark:text-slate-400 text-sm">Completed Payments</p>
                        <h2 className="text-3xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                            ₹{invoices.reduce((acc, curr) => acc + (curr.status === 'PAID' ? curr.amount : (curr.paid_amount || 0)), 0).toLocaleString()}
                        </h2>
                    </div>
                    <div className="p-3 bg-green-50 dark:bg-green-500/10 text-green-600 rounded-xl">
                        <CheckCircle size={24} />
                    </div>
                </div>

                <div className="flex-1 bg-gradient-to-br from-slate-900 to-slate-800 p-6 rounded-xl text-white shadow-lg relative overflow-hidden transition-all">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/20 rounded-full blur-3xl -mr-10 -mt-10"></div>
                    <div className="flex justify-between items-start relative z-10">
                        <div>
                            <p className="text-slate-400 text-xs">Total Outstanding</p>
                            <h2 className="text-2xl font-bold mt-1">
                                ₹{invoices.reduce((acc, curr) => acc + (curr.amount - (curr.status === 'PAID' ? curr.amount : (curr.paid_amount || 0))), 0).toLocaleString()}
                            </h2>
                        </div>
                        <CreditCard className="text-orange-500" size={24} />
                    </div>
                </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden transition-colors">
                <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex justify-between items-center transition-colors">
                    <h3 className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                        <FileText className="text-indigo-500" size={18} /> Financial Invoices
                    </h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400 text-[10px] uppercase font-bold tracking-wider">
                            <tr>
                                <th className="p-4">Description</th>
                                <th className="p-4">Due Date</th>
                                <th className="p-4">Amount</th>
                                <th className="p-4">Status</th>
                                <th className="p-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                            {invoices.map((invoice) => (
                                <tr key={invoice.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group">
                                    <td className="p-4">
                                        <p className="font-semibold text-slate-800 dark:text-slate-200">{invoice.description}</p>
                                        <p className="text-[10px] text-slate-400 mt-0.5">{invoice.id}</p>
                                    </td>
                                    <td className="p-4 text-slate-600 dark:text-slate-400">{invoice.dueDate}</td>
                                    <td className="p-4 font-bold text-slate-900 dark:text-slate-100">
                                        ₹{invoice.amount.toLocaleString()}
                                        {invoice.status === 'PARTIAL' && (
                                            <p className="text-[10px] text-blue-600 font-normal mt-0.5">Paid: ₹{(invoice.paid_amount || 0).toLocaleString()}</p>
                                        )}
                                    </td>
                                    <td className="p-4">
                                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${invoice.status === 'PAID' ? 'bg-green-100 text-green-700' :
                                            invoice.status === 'OVERDUE' ? 'bg-red-100 text-red-700' :
                                                invoice.status === 'PARTIAL' ? 'bg-blue-100 text-blue-700' :
                                                    'bg-amber-100 text-amber-700'
                                            }`}>
                                            {invoice.status}
                                        </span>
                                    </td>
                                    <td className="p-4 text-right">
                                        {invoice.status === 'PAID' ? (
                                            <button
                                                onClick={() => downloadReceipt(invoice)}
                                                className="inline-flex items-center gap-2 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-lg text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-all font-sans"
                                            >
                                                <Download size={14} /> Receipt PDF
                                            </button>
                                        ) : (
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    onClick={() => openPaymentModal(invoice)}
                                                    disabled={loading}
                                                    className="inline-flex items-center gap-2 px-4 py-1.5 bg-orange-500 text-white rounded-lg text-xs font-bold shadow-md hover:bg-orange-600 hover:shadow-orange-500/30 transition-all disabled:opacity-50"
                                                >
                                                    {loading ? <Loader2 className="animate-spin" size={14} /> : <CreditCard size={14} />} Pay Now
                                                </button>
                                                <button
                                                    onClick={() => setLocalPaymentInvoice({ ...invoice, amount: invoice.amount })}
                                                    className="px-2 py-1.5 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                                                    title="Direct Mock Pay"
                                                >
                                                    Test
                                                </button>
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* PAYMENT MODAL */}
            {showPayModal && selectedInvoice && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200 dark:border-slate-800">
                        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
                            <div>
                                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Make Payment</h3>
                                <p className="text-xs text-slate-500">{selectedInvoice.description}</p>
                            </div>
                            <button onClick={() => setShowPayModal(false)} className="text-slate-400 hover:text-red-500">
                                <X size={20} />
                            </button>
                        </div>

                        <div className="p-6 space-y-6">
                            {/* Amount Section */}
                            <div>
                                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Amount to Pay (INR)</label>
                                <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                                    <input
                                        type="number"
                                        value={payAmount}
                                        onChange={(e) => setPayAmount(Number(e.target.value))}
                                        max={selectedInvoice.amount}
                                        className="w-full pl-8 pr-4 py-3 bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-xl font-bold text-lg focus:border-orange-500 outline-none transition-colors"
                                    />
                                </div>
                                <div className="flex justify-between mt-1 text-xs text-slate-500">
                                    <span>Total Due: ₹{selectedInvoice.amount}</span>
                                    <button onClick={() => setPayAmount(selectedInvoice.amount)} className="text-orange-600 font-bold hover:underline">Pay Full</button>
                                </div>
                            </div>

                            {/* Coupon Section */}
                            <div className="bg-indigo-50 dark:bg-indigo-900/20 p-4 rounded-xl border border-indigo-100 dark:border-indigo-800/50">
                                <label className="block text-xs font-bold text-indigo-900 dark:text-indigo-300 mb-2 uppercase tracking-wider flex items-center gap-1">
                                    <Trophy size={12} /> Apply Coupon
                                </label>
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        placeholder="Enter Code (e.g. MERIT25)"
                                        value={couponCode}
                                        onChange={(e) => setCouponCode(e.target.value)}
                                        className="flex-1 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-semibold uppercase focus:ring-2 focus:ring-indigo-500/20 outline-none"
                                    />
                                    <button
                                        onClick={handleApplyCoupon}
                                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition-colors"
                                    >
                                        Apply
                                    </button>
                                </div>
                                {discount > 0 && (
                                    <div className="mt-2 text-xs font-bold text-green-600 flex items-center gap-1 animate-in slide-in-from-top-1">
                                        <CheckCircle size={12} /> Coupon Applied! You save ₹{discount.toFixed(0)}
                                    </div>
                                )}
                            </div>

                            {/* Summary */}
                            <div className="pt-4 border-t border-dashed border-slate-200 dark:border-slate-700">
                                <div className="flex justify-between items-center text-sm font-medium text-slate-500 mb-1">
                                    <span>Subtotal</span>
                                    <span>₹{(payAmount + discount).toLocaleString()}</span>
                                </div>
                                {discount > 0 && (
                                    <div className="flex justify-between items-center text-sm font-medium text-green-600 mb-1">
                                        <span>Discount</span>
                                        <span>- ₹{discount.toFixed(0)}</span>
                                    </div>
                                )}
                                <div className="flex justify-between items-center text-xl font-black text-slate-900 dark:text-white mt-2">
                                    <span>Payable Now</span>
                                    <span>₹{payAmount.toLocaleString()}</span>
                                </div>
                            </div>

                            <button
                                onClick={handlePaymentSubmit}
                                className="w-full py-4 bg-orange-500 hover:bg-orange-600 active:scale-[0.98] text-white rounded-xl font-bold text-lg shadow-lg shadow-orange-500/25 transition-all flex items-center justify-center gap-2"
                            >
                                {loading ? <Loader2 className="animate-spin" /> : <CreditCard />}
                                Proceed to Pay ₹{payAmount.toLocaleString()}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {localPaymentInvoice && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-2xl p-6 shadow-2xl animate-in zoom-in-95">
                        <h3 className="text-lg font-bold mb-4">Mock Payment Gateway</h3>
                        <p className="mb-4 text-sm text-slate-500">
                            Because you are in a dev environment or using a test key, this mock window appears.
                        </p>
                        <div className="bg-slate-100 dark:bg-slate-800 p-4 rounded-xl mb-6 font-mono text-sm">
                            <div className="flex justify-between mb-2">
                                <span>Amount:</span>
                                <span>INR {localPaymentInvoice.amount}</span>
                            </div>
                            <div className="flex justify-between text-xs text-slate-400">
                                <span>Inv ID:</span>
                                <span>{localPaymentInvoice.id.slice(0, 8)}...</span>
                            </div>
                        </div>
                        <div className="flex gap-3">
                            <button
                                onClick={() => setLocalPaymentInvoice(null)}
                                className="flex-1 py-2.5 rounded-xl font-bold text-slate-600 hover:bg-slate-100"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => {
                                    onPay(localPaymentInvoice.id, localPaymentInvoice.amount);
                                    setLocalPaymentInvoice(null);
                                    alert("Mock Payment Successful!");
                                }}
                                className="flex-1 py-2.5 rounded-xl font-bold bg-green-500 text-white hover:bg-green-600 shadow-lg shadow-green-500/20"
                            >
                                Confirm Payment
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

// --- DOCUMENTS MODULE ---
interface DocumentsModuleProps {
    user: any;
}

interface StudentDocument {
    id: string;
    name: string;
    file_url: string;
    file_type: string;
    file_size: string;
    category: string;
    created_at: string;
}

export const DocumentsModule: React.FC<DocumentsModuleProps> = ({ user }) => {
    const [docs, setDocs] = useState<StudentDocument[]>([]);
    const [selectedDoc, setSelectedDoc] = useState<StudentDocument | null>(null);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [selectedCategory, setSelectedCategory] = useState<string>('Other');
    const [showCategoryModal, setShowCategoryModal] = useState(false);
    const [pendingFile, setPendingFile] = useState<File | null>(null);

    useEffect(() => {
        if (user) {
            fetchDocuments();
        }
    }, [user]);

    const fetchDocuments = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('student_documents')
                .select('*')
                .eq('student_id', user.id)
                .order('created_at', { ascending: false });

            if (error) throw error;
            setDocs(data || []);
        } catch (err) {
            console.error('Error fetching documents:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setPendingFile(e.target.files[0]);
            setShowCategoryModal(true);
        }
    };

    const handleUpload = async () => {
        if (!pendingFile || !user) return;

        try {
            setUploading(true);
            setShowCategoryModal(false);

            const fileExt = pendingFile.name.split('.').pop()?.toLowerCase() || 'file';
            const fileName = `${user.id}/${Date.now()}_${pendingFile.name}`;

            // Upload to Supabase Storage
            const { data: uploadData, error: uploadError } = await supabase.storage
                .from('student-documents')
                .upload(fileName, pendingFile, {
                    cacheControl: '3600',
                    upsert: false
                });

            if (uploadError) throw uploadError;

            // Get public URL
            const { data: urlData } = supabase.storage
                .from('student-documents')
                .getPublicUrl(fileName);

            // Insert record into database
            const { data: docData, error: docError } = await supabase
                .from('student_documents')
                .insert({
                    student_id: user.id,
                    name: pendingFile.name,
                    file_url: urlData.publicUrl,
                    file_type: fileExt.toUpperCase(),
                    file_size: `${(pendingFile.size / 1024 / 1024).toFixed(2)} MB`,
                    category: selectedCategory
                })
                .select()
                .single();

            if (docError) throw docError;

            setDocs(prev => [docData, ...prev]);
            setPendingFile(null);
            setSelectedCategory('Other');
        } catch (err: any) {
            console.error('Error uploading document:', err);
            alert(`Upload failed: ${err.message}`);
        } finally {
            setUploading(false);
        }
    };

    const handleDelete = async (doc: StudentDocument) => {
        if (!confirm(`Are you sure you want to delete "${doc.name}"?`)) return;

        try {
            // Extract file path from URL
            const urlParts = doc.file_url.split('/');
            const filePath = `${user.id}/${urlParts[urlParts.length - 1]}`;

            // Delete from storage
            await supabase.storage.from('student-documents').remove([filePath]);

            // Delete from database
            const { error } = await supabase
                .from('student_documents')
                .delete()
                .eq('id', doc.id);

            if (error) throw error;
            setDocs(docs.filter(d => d.id !== doc.id));
        } catch (err: any) {
            console.error('Error deleting document:', err);
            alert(`Delete failed: ${err.message}`);
        }
    };

    const handleDownload = async (doc: StudentDocument) => {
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
            console.error('Download failed:', err);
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

    return (
        <div className="space-y-6">
            {/* Category Selection Modal */}
            {showCategoryModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl animate-in zoom-in-50">
                        <h3 className="font-bold text-lg text-slate-800 mb-4">Select Document Category</h3>
                        <p className="text-sm text-slate-500 mb-4">
                            Uploading: <span className="font-semibold text-slate-700">{pendingFile?.name}</span>
                        </p>
                        <div className="grid grid-cols-2 gap-3 mb-6">
                            {['Marks', 'Certificate', 'Transcript', 'Other'].map(cat => (
                                <button
                                    key={cat}
                                    onClick={() => setSelectedCategory(cat)}
                                    className={`p-3 rounded-xl border-2 transition-all font-semibold text-sm ${selectedCategory === cat
                                        ? 'border-orange-500 bg-orange-50 text-orange-700'
                                        : 'border-slate-200 hover:border-slate-300 text-slate-600'
                                        }`}
                                >
                                    {cat}
                                </button>
                            ))}
                        </div>
                        <div className="flex gap-3">
                            <button
                                onClick={() => { setShowCategoryModal(false); setPendingFile(null); }}
                                className="flex-1 py-3 border border-slate-200 rounded-xl font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleUpload}
                                disabled={uploading}
                                className="flex-1 py-3 bg-orange-500 text-white rounded-xl font-semibold hover:bg-orange-600 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                            >
                                {uploading ? <><Loader2 className="animate-spin" size={18} /> Uploading...</> : 'Upload Document'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Document Viewer Modal */}
            {selectedDoc && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm p-4 animate-in fade-in duration-200" onClick={() => setSelectedDoc(null)}>
                    <div className="bg-white rounded-xl w-full max-w-4xl h-[85vh] flex flex-col overflow-hidden relative shadow-2xl animate-in zoom-in-50" onClick={e => e.stopPropagation()}>
                        <div className="p-4 border-b flex justify-between items-center bg-slate-900 text-white shrink-0">
                            <div>
                                <h3 className="font-bold text-lg">{selectedDoc.name}</h3>
                                <p className="text-xs text-slate-400">{selectedDoc.file_size} • {new Date(selectedDoc.created_at).toLocaleDateString()} • <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${getCategoryColor(selectedDoc.category)}`}>{selectedDoc.category}</span></p>
                            </div>
                            <div className="flex items-center gap-2">
                                <button onClick={() => handleDownload(selectedDoc)} className="p-2 hover:bg-slate-700 rounded-full transition-colors" title="Download">
                                    <Download size={18} />
                                </button>
                                <button onClick={() => setSelectedDoc(null)} className="p-2 hover:bg-slate-700 rounded-full transition-colors"><X /></button>
                            </div>
                        </div>
                        <div className="flex-1 bg-slate-100 flex items-center justify-center overflow-auto p-4 relative">
                            {selectedDoc.file_type === 'PDF' ? (
                                <iframe src={selectedDoc.file_url} className="w-full h-full rounded-lg shadow-sm border border-slate-200" title="PDF Preview"></iframe>
                            ) : ['JPG', 'JPEG', 'PNG', 'GIF', 'WEBP'].includes(selectedDoc.file_type) ? (
                                <img src={selectedDoc.file_url} alt="Preview" className="max-w-full max-h-full object-contain rounded shadow-lg" />
                            ) : (
                                <div className="text-center text-slate-500">
                                    <FileText size={64} className="mx-auto mb-4 opacity-20" />
                                    <p>Preview not available for this file type.</p>
                                    <button onClick={() => handleDownload(selectedDoc)} className="mt-4 px-6 py-2 bg-orange-500 text-white rounded-lg font-semibold hover:bg-orange-600 transition-colors flex items-center gap-2 mx-auto">
                                        <Download size={18} /> Download File
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Upload Area */}
            <div className="border-2 border-dashed border-orange-200 rounded-xl bg-orange-50/50 p-10 text-center hover:bg-orange-50 transition-colors group cursor-pointer relative">
                <input
                    type="file"
                    id="file-upload"
                    className="hidden"
                    onChange={handleFileSelect}
                    accept="image/*,application/pdf"
                />
                <label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center gap-3 w-full h-full absolute inset-0 justify-center z-10"></label>
                <div className="p-4 bg-orange-100 rounded-full text-orange-600 inline-block mb-3 group-hover:scale-110 transition-transform">
                    <Upload size={32} />
                </div>
                <div>
                    <p className="font-semibold text-slate-800 text-lg">Click to upload documents</p>
                    <p className="text-slate-500 text-sm mt-1">PDF, JPG, PNG up to 10MB</p>
                </div>
            </div>

            {/* Documents List */}
            {loading ? (
                <div className="flex justify-center items-center py-12">
                    <Loader2 className="animate-spin text-orange-500" size={32} />
                    <span className="ml-3 text-slate-500">Loading documents...</span>
                </div>
            ) : docs.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-xl border border-slate-200">
                    <FileText size={48} className="mx-auto mb-4 text-slate-300" />
                    <p className="text-slate-500">No documents uploaded yet.</p>
                    <p className="text-sm text-slate-400 mt-1">Upload your first document above!</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {docs.map((doc) => (
                        <div key={doc.id} className="bg-white p-4 rounded-xl border border-slate-200 flex items-center justify-between shadow-sm hover:shadow-md transition-all hover:border-orange-200">
                            <div className="flex items-center gap-4 flex-1 min-w-0 cursor-pointer" onClick={() => setSelectedDoc(doc)}>
                                <div className="p-3 bg-slate-100 rounded-lg text-slate-600">
                                    <FileText size={24} />
                                </div>
                                <div>
                                    <h4 className="font-semibold text-slate-800 text-sm truncate max-w-[200px] hover:text-orange-600 transition-colors">{doc.name}</h4>
                                    <p className="text-xs text-slate-500">{doc.file_type} • {doc.file_size} • {new Date(doc.created_at).toLocaleDateString()}</p>
                                    <span className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold ${getCategoryColor(doc.category)}`}>{doc.category}</span>
                                </div>
                            </div>
                            <div className="flex items-center gap-1">
                                <button
                                    onClick={() => setSelectedDoc(doc)}
                                    className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-full transition-colors"
                                    title="View Document"
                                >
                                    <Eye size={18} />
                                </button>
                                <button
                                    onClick={() => handleDownload(doc)}
                                    className="p-2 text-slate-400 hover:text-green-600 hover:bg-green-50 rounded-full transition-colors"
                                    title="Download Document"
                                >
                                    <Download size={18} />
                                </button>
                                <button
                                    onClick={() => handleDelete(doc)}
                                    className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                                    title="Delete Document"
                                >
                                    <Trash2 size={18} />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

// --- MATERIALS MODULE ---
export const MaterialsModule: React.FC = () => {
    const [materials, setMaterials] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedCat, setSelectedCat] = useState<'Question Paper' | 'Study Material'>('Question Paper');

    useEffect(() => {
        fetchMaterials();
    }, [selectedCat]);

    const fetchMaterials = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('materials')
                .select('*')
                .eq('category', selectedCat)
                .order('created_at', { ascending: false });

            if (error) throw error;
            setMaterials(data || []);
        } finally {
            setLoading(false);
        }
    };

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
            window.open(url, '_blank'); // Fallback to opening in new tab
        }
    };

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* View Toggle */}
            <div className="overflow-x-auto pb-2 scrollbar-hide">
                <div className="flex bg-white p-1 rounded-xl border border-slate-200 w-fit shadow-sm">
                    <button
                        onClick={() => setSelectedCat('Question Paper')}
                        className={`px-6 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 whitespace-nowrap ${selectedCat === 'Question Paper' ? 'bg-slate-900 text-white shadow-md' : 'text-slate-500 hover:text-slate-800'}`}
                    >
                        <FileText size={16} /> Question Papers
                    </button>
                    <button
                        onClick={() => setSelectedCat('Study Material')}
                        className={`px-6 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 whitespace-nowrap ${selectedCat === 'Study Material' ? 'bg-orange-500 text-white shadow-md' : 'text-slate-500 hover:text-slate-800'}`}
                    >
                        <BookOpen size={16} /> Study Materials
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {loading ? (
                    <div className="col-span-full py-20 flex flex-col items-center justify-center gap-4 bg-white rounded-3xl border-2 border-dashed border-slate-200">
                        <Loader2 className="animate-spin text-orange-500" size={40} />
                        <p className="text-slate-400 font-medium italic">Fetching materials list...</p>
                    </div>
                ) : materials.length === 0 ? (
                    <div className="col-span-full py-20 flex flex-col items-center justify-center gap-4 bg-white rounded-3xl border-2 border-dashed border-slate-200">
                        <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-300">
                            <BookOpen size={32} />
                        </div>
                        <p className="text-slate-400 font-medium italic">No {selectedCat.toLowerCase()}s available yet.</p>
                    </div>
                ) : (
                    materials.map((mat) => (
                        <div key={mat.id} className="group bg-white rounded-3xl border border-slate-200 p-6 hover:shadow-2xl hover:border-orange-200 transition-all duration-300 relative overflow-hidden flex flex-col">
                            {/* Decorative background element */}
                            <div className="absolute top-0 right-0 w-24 h-24 bg-orange-50 rounded-bl-full -mr-12 -mt-12 group-hover:bg-orange-100 transition-colors"></div>

                            <div className="relative z-10 flex items-start justify-between mb-4">
                                <div className={`p-4 rounded-2xl ${selectedCat === 'Question Paper' ? 'bg-red-50 text-red-600' : 'bg-orange-50 text-orange-600'} group-hover:scale-110 transition-transform duration-300`}>
                                    <FileText size={28} />
                                </div>
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-slate-50 px-3 py-1 rounded-full">
                                    {mat.file_type?.split('/')[1]?.toUpperCase() || 'PDF'}
                                </span>
                            </div>

                            <div className="mb-6 flex-1">
                                <h4 className="font-bold text-slate-800 text-lg leading-tight group-hover:text-orange-600 transition-colors line-clamp-2">
                                    {mat.name}
                                </h4>
                                <div className="flex items-center gap-4 mt-3">
                                    <p className="text-xs text-slate-400 flex items-center gap-1.5 font-medium">
                                        <FileClock size={14} className="text-slate-300" />
                                        {new Date(mat.created_at).toLocaleDateString()}
                                    </p>
                                    <p className="text-xs text-slate-400 flex items-center gap-1.5 font-medium">
                                        <div className="w-1 h-1 bg-slate-200 rounded-full"></div>
                                        {mat.file_size}
                                    </p>
                                </div>
                            </div>

                            <div className="flex gap-3 pt-4 border-t border-slate-50">
                                <button
                                    onClick={() => handleDownload(mat.url, mat.name)}
                                    className="flex-1 bg-slate-900 group-hover:bg-orange-500 text-white text-sm font-bold py-3 rounded-2xl flex items-center justify-center gap-2 transition-all shadow-lg hover:shadow-orange-500/20 active:scale-95"
                                >
                                    <Download size={16} /> Download
                                </button>
                                <a
                                    href={mat.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-4 bg-slate-50 text-slate-500 hover:bg-slate-100 hover:text-slate-900 rounded-2xl flex items-center justify-center transition-all"
                                    title="View PDF"
                                >
                                    <Eye size={18} />
                                </a>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Hint Box */}
            <div className="bg-orange-50/50 border border-orange-100 p-6 rounded-3xl flex items-start gap-4">
                <div className="p-2 bg-orange-100 rounded-xl text-orange-600">
                    <AlertCircle size={20} />
                </div>
                <div>
                    <h5 className="text-sm font-bold text-orange-800">Academic Resources Note</h5>
                    <p className="text-xs text-orange-700/80 leading-relaxed mt-1">
                        These materials are uploaded directly by your department staff. Please ensure you download the correct version for your batch and regulations. For any missing materials, contact your subject coordinator.
                    </p>
                </div>
            </div>
        </div>
    );
};

// --- STUDENT COMMUNICATION MODULE ---
export const StudentCommunicationModule: React.FC<{ user: any }> = ({ user }) => {
    const [view, setView] = useState<'CHATS' | 'NOTIFICATIONS'>('CHATS');
    const [staffList, setStaffList] = useState<any[]>([]);
    const [selectedStaff, setSelectedStaff] = useState<any | null>(null);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [notifications, setNotifications] = useState<any[]>([]);
    const [loadingNotifications, setLoadingNotifications] = useState(false);
    const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({});

    useEffect(() => {
        fetchStaff();
        loadUnreadCounts();

        // Subscribe to NEW messages for REAL-TIME unread badges
        const subscription = subscribeToMessages(user.id, (payload) => {
            setUnreadCounts(prev => ({
                ...prev,
                [payload.new.sender_id]: (prev[payload.new.sender_id] || 0) + 1
            }));

            // If the sender is the currently selected staff, mark as read immediately
            if (selectedStaff && payload.new.sender_id === selectedStaff.id) {
                markAllMessagesAsRead(user.id, selectedStaff.id);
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
    }, [view, selectedStaff?.id]);

    const loadUnreadCounts = async () => {
        try {
            const counts = await fetchUnreadMessageCounts(user.id);
            setUnreadCounts(counts);
        } catch (err) {
            console.error('Error loading unread counts:', err);
        }
    };

    const handleSelectStaff = async (staff: any) => {
        setSelectedStaff(staff);
        if (unreadCounts[staff.id]) {
            try {
                await markAllMessagesAsRead(user.id, staff.id);
                setUnreadCounts(prev => {
                    const next = { ...prev };
                    delete next[staff.id];
                    return next;
                });
            } catch (err) {
                console.error('Error marking messages as read:', err);
            }
        }
    };

    const fetchStaff = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .eq('role', 'STAFF')
                .order('name');

            if (error) throw error;
            setStaffList(data || []);
        } catch (err) {
            console.error('Error fetching staff:', err);
        } finally {
            setLoading(false);
        }
    };

    const loadAllNotifications = async () => {
        try {
            setLoadingNotifications(true);
            const data = await fetchAllUserMessages(user.id);
            setNotifications(data || []);
        } catch (err) {
            console.error('Error fetching notifications:', err);
        } finally {
            setLoadingNotifications(false);
        }
    };

    const filteredStaff = staffList.filter(s =>
        s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (s.department && s.department.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    return (
        <div className="flex flex-col h-[calc(100vh-140px)] gap-4">
            {/* Tab Header */}
            <div className="flex gap-4 border-b border-slate-200 pb-2">
                <button
                    onClick={() => setView('CHATS')}
                    className={`px-4 py-2 text-sm font-bold transition-all ${view === 'CHATS' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-slate-500 hover:text-slate-700'}`}
                >
                    Faculty Chats
                </button>
                <button
                    onClick={() => setView('NOTIFICATIONS')}
                    className={`px-4 py-2 text-sm font-bold transition-all ${view === 'NOTIFICATIONS' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-slate-500 hover:text-slate-700'}`}
                >
                    Communication History
                </button>
            </div>

            {view === 'CHATS' ? (
                <div className="flex flex-1 gap-4 overflow-hidden">
                    {/* Sidebar / Contact List */}
                    <div className={`w-full md:w-1/3 bg-white rounded-xl border border-slate-200 flex flex-col overflow-hidden ${selectedStaff ? 'hidden md:flex' : 'flex'}`}>
                        <div className="p-4 border-b border-slate-100">
                            <h3 className="font-bold text-slate-800 mb-2">Staff Members</h3>
                            <div className="relative">
                                <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
                                <input
                                    type="text"
                                    placeholder="Search staff..."
                                    value={searchTerm}
                                    onChange={e => setSearchTerm(e.target.value)}
                                    className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-400"
                                />
                            </div>
                        </div>
                        <div className="flex-1 overflow-y-auto">
                            {loading ? <div className="p-4 text-center"><Loader2 className="animate-spin mx-auto" /></div> :
                                filteredStaff.map(staff => (
                                    <div
                                        key={staff.id}
                                        onClick={() => handleSelectStaff(staff)}
                                        className={`p-3 border-b border-slate-50 cursor-pointer hover:bg-slate-50 transition-colors flex items-center justify-between gap-3 ${selectedStaff?.id === staff.id ? 'bg-blue-50 border-l-4 border-l-blue-500' : ''}`}
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-500 font-bold overflow-hidden">
                                                {staff.avatar ? <img src={staff.avatar} className="w-full h-full object-cover" /> : staff.name.charAt(0)}
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-slate-800 text-sm truncate max-w-[120px]">{staff.name}</h4>
                                                <p className="text-xs text-slate-500">{staff.department || 'Staff'}</p>
                                            </div>
                                        </div>
                                        {unreadCounts[staff.id] > 0 && (
                                            <span className="bg-green-500 text-white text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center">
                                                {unreadCounts[staff.id] > 9 ? '9+' : unreadCounts[staff.id]}
                                            </span>
                                        )}
                                    </div>
                                ))}
                        </div>
                    </div>

                    {/* Main Chat Area */}
                    <div className={`flex-1 ${selectedStaff ? 'flex' : 'hidden md:flex'}`}>
                        {selectedStaff ? (
                            <ChatInterface
                                currentUser={user}
                                otherUser={selectedStaff}
                                height="h-full"
                                onBack={() => setSelectedStaff(null)}
                            />
                        ) : (
                            <div className="h-full w-full bg-white rounded-xl border border-slate-200 flex items-center justify-center text-slate-400 flex-col gap-4">
                                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center">
                                    <MessageSquare size={32} />
                                </div>
                                <p>Select a staff member to ask doubts or discuss</p>
                            </div>
                        )}
                    </div>
                </div>
            ) : (
                <div className="flex-1 bg-white rounded-xl border border-slate-200 overflow-y-auto p-4 space-y-4">
                    <h3 className="font-bold text-slate-800 border-b pb-2 flex items-center gap-2">
                        <Clock size={20} className="text-blue-500" /> Recent Message Notifications
                    </h3>

                    {loadingNotifications ? (
                        <div className="flex justify-center items-center h-40 text-slate-400">
                            <Loader2 className="animate-spin mr-2" /> Loading conversations...
                        </div>
                    ) : notifications.length === 0 ? (
                        <div className="flex justify-center items-center h-40 text-slate-400 italic">
                            No messages found in your history.
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {notifications.map((msg) => {
                                const isSent = msg.sender_id === user.id;
                                const otherParty = isSent ? msg.receiver : msg.sender;

                                return (
                                    <div key={msg.id} className={`p-4 rounded-xl border transition-all hover:shadow-md ${isSent ? 'bg-blue-50/30 border-blue-100' : 'bg-white border-slate-100'}`}>
                                        <div className="flex justify-between items-start mb-2">
                                            <div className="flex items-center gap-2">
                                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${isSent ? 'bg-blue-600 text-white' : 'bg-green-600 text-white'}`}>
                                                    {isSent ? 'Sent' : 'Received'}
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
                                                <FileText size={12} /> Media attached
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