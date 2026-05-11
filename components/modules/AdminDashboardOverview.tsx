import React, { useState, useEffect } from 'react';
import {
    Users, DollarSign, AlertCircle, GraduationCap, Activity,
    UserPlus, Send, FileText, Megaphone, Loader2
} from 'lucide-react';
import { supabase } from '../../services/supabaseService';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
    LineChart, Line, PieChart, Pie, Cell
} from 'recharts';

export const AdminDashboardOverview: React.FC<{ setActiveModule?: (m: string) => void }> = ({ setActiveModule }) => {
    const [stats, setStats] = useState({
        totalStudents: 0,
        totalStaff: 0,
        totalRevenue: 0,
        pendingFees: 0
    });
    const [chartData, setChartData] = useState({
        enrollmentTrend: [] as any[],
        departmentStats: [] as any[],
        feesData: [] as any[]
    });
    const [directoryTab, setDirectoryTab] = useState<'STUDENT' | 'STAFF'>('STUDENT');
    const [directoryData, setDirectoryData] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchDashboardStats();
    }, []);

    useEffect(() => {
        fetchDirectoryData();
    }, [directoryTab]);

    const fetchDirectoryData = async () => {
        try {
            let data: any[] = [];
            if (directoryTab === 'STUDENT') {
                const { data: studentData } = await supabase
                    .from('profiles')
                    .select('id, name, email, role, created_at, students(roll_number)')
                    .eq('role', 'STUDENT')
                    .order('created_at', { ascending: false })
                    .limit(10);
                data = (studentData || []).map(p => ({ ...p, display_id: p.students?.[0]?.roll_number }));
            } else {
                const { data: staffData } = await supabase
                    .from('profiles')
                    .select('id, name, email, role, created_at, staff(employee_id)')
                    .eq('role', 'STAFF')
                    .order('created_at', { ascending: false })
                    .limit(10);
                data = (staffData || []).map(p => ({ ...p, display_id: p.staff?.[0]?.employee_id }));
            }
            setDirectoryData(data);
        } catch (err) {
            console.error('Error fetching directory:', err);
        }
    };

    const fetchDashboardStats = async () => {
        try {
            const { count: studentCount } = await supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'STUDENT');
            const { count: staffCount } = await supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'STAFF');
            const { data: feeData } = await supabase.from('fee_invoices').select('amount, status, paid_amount');

            const totalRevenue = feeData?.reduce((sum, f) => sum + (f.status === 'PAID' ? f.amount : (f.paid_amount || 0)), 0) || 0;
            const pendingFees = feeData?.reduce((sum, f) => sum + (f.amount - (f.status === 'PAID' ? f.amount : (f.paid_amount || 0))), 0) || 0;

            const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            const { data: trendData } = await supabase.from('profiles').select('created_at, role').in('role', ['STUDENT', 'STAFF']);

            const studentTrendMap = new Array(12).fill(0);
            const staffTrendMap = new Array(12).fill(0);

            trendData?.forEach(p => {
                const d = new Date(p.created_at);
                if (d.getFullYear() === new Date().getFullYear()) {
                    if (p.role === 'STUDENT') studentTrendMap[d.getMonth()]++;
                    if (p.role === 'STAFF') staffTrendMap[d.getMonth()]++;
                }
            });

            const enrollmentTrend = months.map((m, i) => ({
                name: m,
                students: studentTrendMap[i],
                staff: staffTrendMap[i]
            }));

            const { data: deptData } = await supabase.from('students').select('department');
            const deptMap: Record<string, number> = {};
            deptData?.forEach(d => {
                const dept = d.department || 'Unknown';
                deptMap[dept] = (deptMap[dept] || 0) + 1;
            });
            const departmentStats = Object.keys(deptMap).map(k => ({ name: k, value: deptMap[k] }));

            const feesChartData = [
                { name: 'Collected', amount: totalRevenue },
                { name: 'Pending', amount: pendingFees }
            ];

            setStats({
                totalStudents: studentCount || 0,
                totalStaff: staffCount || 0,
                totalRevenue,
                pendingFees
            });

            setChartData({
                enrollmentTrend,
                departmentStats: departmentStats.length ? departmentStats : [{ name: 'General', value: 1 }],
                feesData: feesChartData
            });

        } catch (err) {
            console.error('Error fetching stats:', err);
        } finally {
            setLoading(false);
        }
    };

    const COLORS = ['#F97316', '#3B82F6', '#10B981', '#F43F5E', '#8B5CF6'];

    if (loading) {
        return (
            <div className="flex items-center justify-center py-20">
                <Loader2 className="animate-spin text-orange-500" size={32} />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* 1. Premium Greeting Banner */}
            <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-[1.5rem] md:rounded-[2.5rem] p-6 md:p-10 text-white shadow-2xl relative overflow-hidden group">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-orange-500/10 via-transparent to-transparent opacity-50"></div>
                <div className="relative z-10">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[10px] font-bold uppercase tracking-widest text-orange-400 mb-4 md:mb-6 backdrop-blur-md">
                        <Activity size={12} className="animate-pulse" /> Institution Health: Optimized
                    </div>
                    <h2 className="text-2xl md:text-4xl font-black mb-3 tracking-tight">
                        Smart Admin <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-orange-600">Control Panel</span>
                    </h2>
                    <p className="text-slate-400 max-w-xl text-sm md:text-lg leading-relaxed mb-6 md:mb-8">
                        Institution overview is up to date. Overall revenue has increased by <span className="text-white font-bold">12.4%</span> this quarter. All systems are operational.
                    </p>

                    {/* Quick Access Grid (Magic Buttons) */}
                    <div className="flex flex-wrap gap-2 md:gap-3">
                        <button
                            onClick={() => setActiveModule?.('admin-students')}
                            className="px-4 py-2 md:px-5 md:py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl md:rounded-2xl text-[10px] md:text-xs font-black transition-all shadow-lg shadow-orange-500/20 flex items-center gap-2 group/btn"
                        >
                            <UserPlus size={14} className="group-hover/btn:scale-110 transition-transform" /> Add Student
                        </button>
                        <button
                            onClick={() => setActiveModule?.('admin-staff')}
                            className="px-4 py-2 md:px-5 md:py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl md:rounded-2xl text-[10px] md:text-xs font-black transition-all backdrop-blur-md border border-white/10 flex items-center gap-2"
                        >
                            <Users size={14} /> Add Staff
                        </button>
                        <button
                            onClick={() => setActiveModule?.('admin-messages')}
                            className="px-4 py-2 md:px-5 md:py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl md:rounded-2xl text-[10px] md:text-xs font-black transition-all backdrop-blur-md border border-white/10 flex items-center gap-2"
                        >
                            <Megaphone size={14} /> Blast News
                        </button>
                        <button
                            onClick={() => setActiveModule?.('admin-reports')}
                            className="px-4 py-2 md:px-5 md:py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl md:rounded-2xl text-[10px] md:text-xs font-black transition-all backdrop-blur-md border border-white/10 flex items-center gap-2"
                        >
                            <FileText size={14} /> Analytics
                        </button>
                    </div>
                </div>
                <div className="absolute right-[-20px] bottom-[-40px] opacity-10 transform rotate-12 group-hover:rotate-0 transition-transform duration-700 hidden lg:block">
                    <Activity size={280} />
                </div>
            </div>

            {/* 2. Glassmorphic Metrics cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
                <StatCard icon={<GraduationCap />} label="Total Students" value={stats.totalStudents} color="blue" subtitle="Enrollment active" />
                <StatCard icon={<Users />} label="Total Staff" value={stats.totalStaff} color="purple" subtitle="Full roster" />
                <StatCard icon={<DollarSign />} label="Total Revenue" value={`₹${stats.totalRevenue.toLocaleString()}`} color="green" subtitle="Annual collection" />
                <StatCard icon={<AlertCircle />} label="Pending Fees" value={`₹${stats.pendingFees.toLocaleString()}`} color="red" subtitle="Action required" />
            </div>

            {/* 3. Analytics Charts (Modernized) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-200 hover:shadow-xl transition-all">
                    <div className="flex justify-between items-center mb-8">
                        <div>
                            <h3 className="font-black text-slate-900 tracking-tight">Enrollment Trends</h3>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Yearly Growth Pattern</p>
                        </div>
                        <div className="flex gap-4 text-[10px] font-black">
                            <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-orange-500 shadow-sm shadow-orange-500/50"></span> STUDENTS</div>
                            <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-indigo-500 shadow-sm shadow-indigo-500/50"></span> STAFF</div>
                        </div>
                    </div>
                    <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={chartData.enrollmentTrend} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                                <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} fontWeight="bold" tickLine={false} axisLine={false} />
                                <YAxis stroke="#94a3b8" fontSize={10} fontWeight="bold" tickLine={false} axisLine={false} />
                                <Tooltip
                                    contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)', padding: '16px' }}
                                />
                                <Line type="monotone" dataKey="students" stroke="#F97316" strokeWidth={4} dot={{ r: 4, fill: '#F97316', strokeWidth: 0 }} activeDot={{ r: 8, strokeWidth: 4, stroke: '#fff' }} />
                                <Line type="monotone" dataKey="staff" stroke="#6366f1" strokeWidth={4} dot={{ r: 4, fill: '#6366f1', strokeWidth: 0 }} activeDot={{ r: 8, strokeWidth: 4, stroke: '#fff' }} />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-200 hover:shadow-xl transition-all">
                    <div className="mb-8">
                        <h3 className="font-black text-slate-900 tracking-tight">Financial Status</h3>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Revenue vs Outstanding</p>
                    </div>
                    <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={chartData.feesData} barGap={0} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                                <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} fontWeight="bold" tickLine={false} axisLine={false} />
                                <YAxis stroke="#94a3b8" fontSize={10} fontWeight="bold" tickLine={false} axisLine={false} />
                                <Tooltip
                                    cursor={{ fill: 'transparent' }}
                                    contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)', padding: '16px' }}
                                />
                                <Bar dataKey="amount" radius={[12, 12, 0, 0]} barSize={60}>
                                    {chartData.feesData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={index === 0 ? '#10B981' : '#F43F5E'} fillOpacity={0.8} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* 5. Institutional Directory (Clean Grid) */}
                <div className="lg:col-span-2 bg-white rounded-[2.5rem] shadow-sm border border-slate-200 overflow-hidden">
                    <div className="p-8 border-b border-slate-100 bg-slate-50 flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div>
                            <h3 className="font-black text-slate-900 tracking-tight">Institutional Directory</h3>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Recent Enrollments</p>
                        </div>
                        <div className="flex bg-slate-200/50 p-1.5 rounded-2xl w-fit backdrop-blur-md">
                            <button
                                onClick={() => setDirectoryTab('STUDENT')}
                                className={`px-6 py-2.5 rounded-xl text-xs font-black transition-all ${directoryTab === 'STUDENT' ? 'bg-white text-orange-600 shadow-xl' : 'text-slate-500 hover:text-slate-700'}`}
                            >
                                STUDENTS
                            </button>
                            <button
                                onClick={() => setDirectoryTab('STAFF')}
                                className={`px-6 py-2.5 rounded-xl text-xs font-black transition-all ${directoryTab === 'STAFF' ? 'bg-white text-orange-600 shadow-xl' : 'text-slate-500 hover:text-slate-700'}`}
                            >
                                STAFF
                            </button>
                        </div>
                    </div>
                    <div className="divide-y divide-slate-100">
                        {directoryData.length === 0 ? (
                            <div className="p-20 text-center text-slate-400 font-bold">No {directoryTab.toLowerCase()} found in records.</div>
                        ) : (
                            directoryData.map((user: any) => (
                                <div key={user.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-colors group">
                                    <div className="flex items-center gap-4">
                                        <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${directoryTab === 'STUDENT' ? 'from-orange-400 to-orange-600' : 'from-indigo-400 to-indigo-600'} flex items-center justify-center text-white font-black text-lg shadow-lg shadow-black/10 transition-transform group-hover:scale-110`}>
                                            {user.name?.charAt(0) || '?'}
                                        </div>
                                        <div>
                                            <p className="font-black text-slate-900 text-sm flex items-center gap-2">
                                                {user.name}
                                                {user.display_id && <span className="text-[9px] font-black text-slate-400 border border-slate-200 px-1.5 py-0.5 rounded-lg bg-white uppercase tracking-tighter">{user.display_id}</span>}
                                            </p>
                                            <p className="text-[11px] font-bold text-slate-500">{user.email}</p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <span className={`text-[9px] font-black px-2.5 py-1 rounded-full uppercase tracking-widest shadow-sm ${user.role === 'ADMIN' ? 'bg-red-500 text-white' :
                                            user.role === 'STAFF' ? 'bg-indigo-500 text-white' :
                                                'bg-orange-500 text-white'
                                            }`}>{user.role}</span>
                                        <p className="text-[10px] font-bold text-slate-400 mt-2">
                                            Joined: {user.created_at ? new Date(user.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '-'}
                                        </p>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* 6. Department Stats (Pie) */}
                <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-200 hover:shadow-xl transition-all">
                    <h3 className="font-black text-slate-900 tracking-tight mb-4 text-center">Student Distribution</h3>
                    <div className="h-[250px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={chartData.departmentStats}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={70}
                                    outerRadius={90}
                                    paddingAngle={8}
                                    dataKey="value"
                                    stroke="none"
                                >
                                    {chartData.departmentStats.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip
                                    contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }}
                                />
                                <Legend
                                    verticalAlign="bottom"
                                    height={36}
                                    iconType="circle"
                                    formatter={(value) => <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest leading-none">{value}</span>}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>
        </div>
    );
};

const StatCard = ({ icon, label, value, color, subtitle }: any) => {
    const variants: any = {
        blue: { bg: 'bg-blue-50', text: 'text-blue-600', shadow: 'shadow-blue-500/10', border: 'border-blue-100', accent: 'bg-blue-500' },
        green: { bg: 'bg-green-50', text: 'text-green-600', shadow: 'shadow-green-500/10', border: 'border-green-100', accent: 'bg-green-500' },
        purple: { bg: 'bg-purple-50', text: 'text-purple-600', shadow: 'shadow-purple-500/10', border: 'border-purple-100', accent: 'bg-purple-500' },
        red: { bg: 'bg-red-50', text: 'text-red-600', shadow: 'shadow-red-500/10', border: 'border-red-100', accent: 'bg-red-500' }
    };

    const style = variants[color];

    return (
        <div className={`bg-white p-6 rounded-[2rem] shadow-sm border border-slate-200 hover:shadow-2xl hover:scale-[1.02] transition-all duration-300 group`}>
            <div className="flex justify-between items-start mb-6">
                <div className={`p-4 rounded-2xl ${style.bg} ${style.text} group-hover:${style.accent} group-hover:text-white transition-all duration-500`}>
                    {React.cloneElement(icon, { size: 28 })}
                </div>
                <div className="flex flex-col items-end">
                    <div className={`w-2 h-2 rounded-full ${style.accent} animate-pulse mb-1`}></div>
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Live</span>
                </div>
            </div>
            <h4 className="text-3xl font-black text-slate-900 tracking-tight mb-1">{value}</h4>
            <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-tighter">{label}</p>
                <div className="h-4 w-px bg-slate-100 mx-2"></div>
                <p className="text-[10px] font-black text-slate-500 truncate">{subtitle}</p>
            </div>
        </div>
    );
};
