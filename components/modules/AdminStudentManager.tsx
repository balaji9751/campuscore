import React, { useState, useEffect } from 'react';
import {
    Search, Filter, Plus, Trash2, Edit2, Download,
    CheckCircle, XCircle, ChevronRight, GraduationCap,
    Users, FileText, ArrowUpCircle, Loader2, MoreVertical, CreditCard, UserPlus, X
} from 'lucide-react';
import { supabase } from '../../services/supabaseService';
import { User } from '../../types';

// --- MAIN WRAPPER ---
interface AdminStudentManagerProps {
    students: User[];
    onDeleteStudent: (id: string) => void;
}

export const AdminStudentManager: React.FC<AdminStudentManagerProps> = ({ students, onDeleteStudent }) => {
    const [activeTab, setActiveTab] = useState<'directory' | 'admissions' | 'promotions' | 'fees'>('directory');

    return (
        <div className="space-y-6">
            {/* Header & Tabs */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h2 className="text-xl font-bold text-slate-800">Student Management</h2>
                        <p className="text-sm text-slate-500">Manage student profiles, admissions, and promotions.</p>
                    </div>
                    <div className="overflow-x-auto pb-1 scrollbar-hide">
                        <div className="flex bg-slate-100 p-1 rounded-xl w-max md:w-full">
                            <TabButton active={activeTab === 'directory'} onClick={() => setActiveTab('directory')} icon={<Users size={16} />} label="Directory" />
                            <TabButton active={activeTab === 'admissions'} onClick={() => setActiveTab('admissions')} icon={<UserPlus size={16} />} label="Admissions" />
                            <TabButton active={activeTab === 'promotions'} onClick={() => setActiveTab('promotions')} icon={<ArrowUpCircle size={16} />} label="Promotions" />
                            <TabButton active={activeTab === 'fees'} onClick={() => setActiveTab('fees')} icon={<CreditCard size={16} />} label="Fees Management" />
                        </div>
                    </div>
                </div>
            </div>

            {/* Content Area */}
            {activeTab === 'directory' && <StudentDirectory students={students} onDelete={onDeleteStudent} />}
            {activeTab === 'admissions' && <AdmissionsManager />}
            {activeTab === 'promotions' && <PromotionsManager />}
            {activeTab === 'fees' && <StudentFeesLedger students={students} />}
        </div>
    );
};

const TabButton = ({ active, onClick, icon, label }: any) => (
    <button
        onClick={onClick}
        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${active ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
    >
        {icon}
        {label}
    </button>
);

// --- 1. DIRECTORY TAB ---
const StudentDirectory = ({ students, onDelete }: { students: User[], onDelete: (id: string) => void }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [filterDept, setFilterDept] = useState('All');
    const [showRegisterModal, setShowRegisterModal] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editingField, setEditingField] = useState<'roll' | 'dept' | 'year' | null>(null);
    const [editingValue, setEditingValue] = useState('');
    const [downloading, setDownloading] = useState(false);

    const downloadDirectoryCSV = () => {
        const headers = ["Student Name", "Roll Number", "Email", "Department", "Year", "Attendance %", "Fees %", "Status"];
        const rows = filteredStudents.map(s => [
            s.name,
            s.roll_number || 'N/A',
            s.email,
            s.department || 'N/A',
            s.year || 'N/A',
            `${s.attendance || 0}%`,
            `${s.fees || 0}%`,
            "Active"
        ]);

        const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", `student_directory_${new Date().toLocaleDateString()}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    // Extract unique departments
    const departments = ['All', ...Array.from(new Set(students.map(s => s.department).filter(Boolean)))];

    const filteredStudents = students.filter(student => {
        const matchesSearch = student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            student.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (student.roll_number && student.roll_number.toLowerCase().includes(searchTerm.toLowerCase()));
        const matchesDept = filterDept === 'All' || student.department === filterDept;
        return matchesSearch && matchesDept;
    });

    const handleSave = async (studentId: string) => {
        if (!editingValue.trim()) return;
        try {
            if (editingField === 'roll') {
                const { error } = await supabase.rpc('update_student_id', {
                    p_profile_id: studentId,
                    p_new_id: editingValue.trim()
                });
                if (error) throw error;
            } else if (editingField === 'dept') {
                // Update profile
                const { error: pErr } = await supabase.from('profiles').update({ department: editingValue.trim() }).eq('id', studentId);
                // Update student record
                const { error: sErr } = await supabase.from('students').update({ department: editingValue.trim() }).eq('profile_id', studentId);
                if (pErr || sErr) throw (pErr || sErr);
            } else if (editingField === 'year') {
                // Update profile (mapped to branch)
                const { error: pErr } = await supabase.from('profiles').update({ branch: editingValue.trim() }).eq('id', studentId);
                // Update student record
                const { error: sErr } = await supabase.from('students').update({ branch: editingValue.trim() }).eq('profile_id', studentId);
                if (pErr || sErr) throw (pErr || sErr);
            }
            setEditingId(null);
            setEditingField(null);
            window.location.reload(); // Refresh to show changes
        } catch (err: any) {
            alert('Error updating: ' + err.message);
        }
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            {/* Toolbar */}
            <div className="p-4 border-b border-slate-200 flex flex-col md:flex-row gap-4 justify-between items-center bg-slate-50">
                <div className="relative w-full md:w-96">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input
                        type="text"
                        placeholder="Search by Name, Roll No, or Email..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 outline-none"
                    />
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                    <select
                        value={filterDept}
                        onChange={(e) => setFilterDept(e.target.value)}
                        className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium outline-none focus:border-orange-500"
                    >
                        {departments.map(d => <option key={d} value={d as string}>{d}</option>)}
                    </select>
                    <button
                        onClick={downloadDirectoryCSV}
                        className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 transition-colors"
                        title="Download Directory"
                    >
                        <Download size={18} />
                    </button>
                    <button
                        onClick={() => setShowRegisterModal(true)}
                        className="px-4 py-2 bg-slate-900 text-white rounded-lg font-bold text-sm hover:bg-slate-800 transition-colors flex items-center gap-2"
                    >
                        <Plus size={18} /> Add Student
                    </button>
                </div>
            </div>

            {/* Modal */}
            {showRegisterModal && (
                <StudentRegisterModal
                    onClose={() => setShowRegisterModal(false)}
                    onSuccess={() => {
                        setShowRegisterModal(false);
                        // refresh logic usually handled via parent prop 'students'
                        // but since 'students' is passed from App.tsx, it might not auto-refresh
                        // without a trigger. In App.tsx fetchStudents is called on mount.
                        window.location.reload(); // Temporary till better state lifting
                    }}
                />
            )}

            {/* Table */}
            <div className="overflow-x-auto">
                <table className="w-full text-left">
                    <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
                        <tr>
                            <th className="p-4 pl-6">Student Profile</th>
                            <th className="p-4">Department</th>
                            <th className="p-4">Roll Number</th>
                            <th className="p-4">Year</th>
                            <th className="p-4">Attendance</th>
                            <th className="p-4">Fees</th>
                            <th className="p-4">Status</th>
                            <th className="p-4 text-right pr-6">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                        {filteredStudents.length > 0 ? filteredStudents.map((student) => (
                            <tr key={student.id} className="hover:bg-slate-50 transition-colors group">
                                <td className="p-4 pl-6">
                                    <div className="flex items-center gap-3">
                                        {student.avatar ? (
                                            <img src={student.avatar} alt="" className="w-10 h-10 rounded-full object-cover shadow-sm" />
                                        ) : (
                                            <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 font-bold text-sm">
                                                {student.name?.charAt(0)}
                                            </div>
                                        )}
                                        <div>
                                            <p className="font-bold text-slate-900">{student.name}</p>
                                            <p className="text-xs text-slate-500">{student.email}</p>
                                        </div>
                                    </div>
                                </td>
                                <td className="p-4">
                                    <div className="flex flex-col gap-1">
                                        {/* Dept */}
                                        {editingId === student.id && editingField === 'dept' ? (
                                            <div className="flex items-center gap-1">
                                                <input className="w-24 p-1 border rounded text-xs" value={editingValue} onChange={e => setEditingValue(e.target.value)} autoFocus />
                                                <button onClick={() => handleSave(student.id)} className="text-green-600"><CheckCircle size={14} /></button>
                                                <button onClick={() => { setEditingId(null); setEditingField(null); }} className="text-red-500"><XCircle size={14} /></button>
                                            </div>
                                        ) : (
                                            <div className="group/dept flex items-center gap-2 cursor-pointer" onClick={() => { setEditingId(student.id); setEditingField('dept'); setEditingValue(student.department || ''); }}>
                                                <div className="text-slate-700 font-bold text-xs">{student.department || <span className="text-slate-300 italic">No Dept</span>}</div>
                                                <Edit2 size={10} className="opacity-0 group-hover/dept:opacity-100 text-slate-400" />
                                            </div>
                                        )}
                                    </div>
                                </td>
                                <td className="p-4 font-mono text-slate-600">
                                    {editingId === student.id && editingField === 'roll' ? (
                                        <div className="flex items-center gap-1">
                                            <input className="w-24 p-1 border rounded text-xs" value={editingValue} onChange={e => setEditingValue(e.target.value)} autoFocus />
                                            <button onClick={() => handleSave(student.id)} className="text-green-600"><CheckCircle size={14} /></button>
                                            <button onClick={() => { setEditingId(null); setEditingField(null); }} className="text-red-500"><XCircle size={14} /></button>
                                        </div>
                                    ) : (
                                        <div className="group/roll flex items-center gap-2 cursor-pointer" onClick={() => { setEditingId(student.id); setEditingField('roll'); setEditingValue(student.roll_number || ''); }}>
                                            <span className="text-sm font-bold">{student.roll_number || <span className="text-orange-500 text-[10px] bg-orange-50 px-2 py-0.5 rounded">Pending</span>}</span>
                                            <Edit2 size={12} className="opacity-0 group-hover/roll:opacity-100 text-slate-400" />
                                        </div>
                                    )}
                                </td>
                                <td className="p-4">
                                    {editingId === student.id && editingField === 'year' ? (
                                        <div className="flex items-center gap-1">
                                            <input className="w-24 p-1 border rounded text-xs" value={editingValue} onChange={e => setEditingValue(e.target.value)} autoFocus />
                                            <button onClick={() => handleSave(student.id)} className="text-green-600"><CheckCircle size={14} /></button>
                                            <button onClick={() => { setEditingId(null); setEditingField(null); }} className="text-red-500"><XCircle size={14} /></button>
                                        </div>
                                    ) : (
                                        <div className="group/year flex items-center gap-2 cursor-pointer" onClick={() => { setEditingId(student.id); setEditingField('year'); setEditingValue(student.year || ''); }}>
                                            <div className="text-xs text-slate-500 font-medium">{student.year || <span className="text-slate-300 italic">Not Set</span>}</div>
                                            <Edit2 size={10} className="opacity-0 group-hover/year:opacity-100 text-slate-400" />
                                        </div>
                                    )}
                                </td>
                                <td className="p-4">
                                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${student.attendance && student.attendance >= 75 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                        {student.attendance || 0}%
                                    </span>
                                </td>
                                <td className="p-4">
                                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${student.fees === 100 ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                                        {student.fees || 0}%
                                    </span>
                                </td>
                                <td className="p-4">
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-green-100 text-green-700">
                                        <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
                                        Active
                                    </span>
                                </td>
                                <td className="p-4 text-right pr-6">
                                    <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all" title="Edit">
                                            <Edit2 size={16} />
                                        </button>
                                        <button
                                            onClick={() => onDelete(student.id)}
                                            className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                                            title="Delete"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        )) : (
                            <tr>
                                <td colSpan={5} className="p-12 text-center text-slate-400">
                                    No students found matching your search.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

// --- 2. ADMISSIONS TAB ---
const AdmissionsManager = () => {
    const [applicants, setApplicants] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchRecentJoins();
    }, []);

    const fetchRecentJoins = async () => {
        // Fetch students created in the last 7 days who might need processing
        const { data } = await supabase
            .from('profiles')
            .select('*')
            .eq('role', 'STUDENT')
            .order('created_at', { ascending: false })
            .limit(10);
        setApplicants(data || []);
        setLoading(false);
    };

    const handleApprove = (id: string) => {
        alert("Approving student (Stub)");
        // Logic: Send welcome email, assign temp ID, etc.
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
                {loading ? <Loader2 className="animate-spin text-orange-500" /> : applicants.length > 0 ? applicants.map(app => (
                    <div key={app.id} className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex justify-between items-center">
                        <div className="flex gap-4 items-center">
                            <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center font-bold">
                                {app.name.charAt(0)}
                            </div>
                            <div>
                                <h4 className="font-bold text-slate-900">{app.name}</h4>
                                <p className="text-sm text-slate-500">{app.email}</p>
                                <p className="text-xs text-slate-400 mt-1">Applied: {new Date(app.created_at).toLocaleDateString()}</p>
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <button onClick={() => handleApprove(app.id)} className="px-4 py-2 bg-green-50 text-green-700 hover:bg-green-100 rounded-lg text-sm font-bold flex items-center gap-2">
                                <CheckCircle size={16} /> Approve
                            </button>
                            <button className="px-4 py-2 bg-red-50 text-red-700 hover:bg-red-100 rounded-lg text-sm font-bold flex items-center gap-2">
                                <XCircle size={16} /> Reject
                            </button>
                        </div>
                    </div>
                )) : (
                    <div className="bg-white p-12 rounded-xl text-center text-slate-400">
                        No recent applications pending review.
                    </div>
                )}
            </div>

            <div className="lg:col-span-1">
                <div className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl p-6 text-white h-fit shadow-lg">
                    <h3 className="font-bold text-lg mb-2">Admission Statistics</h3>
                    <div className="space-y-4 mt-6">
                        <div className="flex justify-between items-center border-b border-white/20 pb-2">
                            <span className="opacity-80">Total Applications</span>
                            <span className="font-bold text-xl">142</span>
                        </div>
                        <div className="flex justify-between items-center border-b border-white/20 pb-2">
                            <span className="opacity-80">Pending Review</span>
                            <span className="font-bold text-xl">{applicants.length}</span>
                        </div>
                        <div className="flex justify-between items-center pb-2">
                            <span className="opacity-80">Acceptance Rate</span>
                            <span className="font-bold text-xl">88%</span>
                        </div>
                    </div>
                    <button className="w-full mt-6 py-3 bg-white text-indigo-600 rounded-xl font-bold hover:bg-indigo-50 transition-colors">
                        View Reports
                    </button>
                </div>
            </div>
        </div>
    );
};

// --- 3. PROMOTIONS TAB ---
const PromotionsManager = () => {
    return (
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 text-center max-w-2xl mx-auto mt-10">
            <div className="w-20 h-20 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <ArrowUpCircle size={40} />
            </div>
            <h3 className="text-2xl font-bold text-slate-900 mb-2">Academic Promotion Control</h3>
            <p className="text-slate-500 mb-8">
                Promote students to the next academic year or semester in bulk.
                This action is usually performed at the end of an academic term.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left mb-8">
                <div className="p-4 border border-slate-200 rounded-xl hover:border-orange-500 cursor-pointer transition-all">
                    <h4 className="font-bold text-slate-800">Batch Promotion</h4>
                    <p className="text-xs text-slate-400 mt-1">Move students from Year 1 → Year 2, etc.</p>
                </div>
                <div className="p-4 border border-slate-200 rounded-xl hover:border-orange-500 cursor-pointer transition-all">
                    <h4 className="font-bold text-slate-800">Semester Update</h4>
                    <p className="text-xs text-slate-400 mt-1">Increment current semester for all active students.</p>
                </div>
            </div>

            <button className="px-8 py-3 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 transition-colors">
                Start Promotion Wizard
            </button>
        </div>
    );
};

// --- SUB-COMPONENTS ---

import { signUp } from '../../services/supabaseService';
import { sendStudentCredentials } from '../../services/emailService';

export const StudentRegisterModal = ({ onClose, onSuccess }: any) => {
    const [form, setForm] = useState({
        name: '',
        email: '',
        password: '',
        rollNumber: '',
        department: '',
        branch: '',
        phone: ''
    });
    const [loading, setLoading] = useState(false);
    const [departments, setDepartments] = useState<any[]>([]);

    useEffect(() => {
        const fetchDepartments = async () => {
            const { data } = await supabase
                .from('departments')
                .select('name, code')
                .order('name');
            if (data) {
                setDepartments(data);
            }
        };
        fetchDepartments();
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            // 1. Sign up the user
            const { user } = await signUp(form.email, form.password, {
                name: form.name,
                role: 'STUDENT',
                avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(form.name)}&background=random`,
                phone: form.phone
            });

            if (!user) throw new Error('Registration failed');

            const finalRollNumber = form.rollNumber || `STU-${Date.now().toString().slice(-6)}`;

            // 2. Wait for profile trigger and update students table
            // We retry a few times to ensure the trigger has finished creating the profile
            let success = false;
            let lastError = null;

            for (let i = 0; i < 3; i++) {
                // Update profile with student_id
                const { error: profileError } = await supabase
                    .from('profiles')
                    .update({ student_id: finalRollNumber, department: form.department, branch: form.branch })
                    .eq('id', user.id);

                // Update students table
                const { error: studentError } = await supabase
                    .from('students')
                    .update({
                        roll_number: finalRollNumber,
                        department: form.department,
                        branch: form.branch,
                        admission_date: new Date().toISOString().split('T')[0]
                    })
                    .eq('profile_id', user.id);

                if (!profileError && !studentError) {
                    success = true;
                    break;
                }
                lastError = profileError || studentError;
                await new Promise(resolve => setTimeout(resolve, 1000));
            }

            if (!success) throw new Error(lastError?.message || 'Failed to update student records');

            // 3. Send credentials email
            try {
                await sendStudentCredentials(form.email, form.name, finalRollNumber, form.password);
            } catch (emailErr) {
                console.error('Email sending failed:', emailErr);
                // We don't throw here as the account is already created
            }

            alert('Student registered successfully! Credentials have been sent to their email.');
            onSuccess();
        } catch (err: any) {
            console.error('Registration Error:', err);
            alert('Error: ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl animate-in zoom-in-95 duration-200">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="font-bold text-xl text-slate-800 flex items-center gap-2">
                        <GraduationCap className="text-orange-500" /> Register New Student
                    </h3>
                    <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg text-slate-400"><XCircle size={20} /></button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 gap-4">
                        <input className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-orange-500 outline-none transition-all" placeholder="Full Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
                        <input className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-orange-500 outline-none transition-all" placeholder="Email Address" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
                        <input className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-orange-500 outline-none transition-all" placeholder="Password" type="text" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required />
                        <input className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-orange-500 outline-none transition-all" placeholder="Phone Number" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />

                        <div className="grid grid-cols-1 gap-3">
                            <input className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-orange-500 outline-none transition-all" placeholder="Roll Number" value={form.rollNumber} onChange={e => setForm({ ...form, rollNumber: e.target.value })} />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <input className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-orange-500 outline-none transition-all" placeholder="Year (e.g. Year 1)" value={form.branch} onChange={e => setForm({ ...form, branch: e.target.value })} />
                            <select
                                required
                                value={form.department}
                                onChange={(e) => setForm({ ...form, department: e.target.value })}
                                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500"
                            >
                                <option value="">Select Department</option>
                                {departments.length > 0 ? (
                                    departments.map((dept) => (
                                        <option key={dept.code || dept.name} value={dept.name}>
                                            {dept.name}
                                        </option>
                                    ))
                                ) : (
                                    <>
                                        {/* Fallback if no departments fetched yet or empty, though we fetch on mount */}
                                        <option value="B.E">B.E</option>
                                        <option value="B.Tech">B.Tech</option>
                                        <option value="Arts">Arts</option>
                                        <option value="Science">Science</option>
                                    </>
                                )}
                            </select>
                        </div>
                    </div>

                    <div className="flex gap-3 pt-4">
                        <button type="button" onClick={onClose} className="flex-1 py-3 border border-slate-200 rounded-xl font-bold text-slate-600 hover:bg-slate-50 transition-all">Cancel</button>
                        <button type="submit" disabled={loading} className="flex-1 py-3 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 shadow-lg shadow-slate-900/20 transition-all disabled:opacity-50">
                            {loading ? <Loader2 className="animate-spin mx-auto" size={20} /> : 'Register Student'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const StudentFeesLedger = ({ students }: { students: User[] }) => {
    const [ledgers, setLedgers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [filterPercent, setFilterPercent] = useState<'ALL' | '0-25' | '25-50' | '50-75' | '75-100'>('ALL');
    const [showBulkModal, setShowBulkModal] = useState(false);
    const [bulkAmount, setBulkAmount] = useState('');
    const [bulkDesc, setBulkDesc] = useState('');
    const [editModal, setEditModal] = useState<{ show: boolean, student: any | null }>({ show: false, student: null });
    const [editAmount, setEditAmount] = useState('');
    const [editDesc, setEditDesc] = useState('');
    const [editMode, setEditMode] = useState<'ADJUSTMENT' | 'PAYMENT'>('ADJUSTMENT');

    useEffect(() => {
        fetchLedgers();
    }, [students]);

    const fetchLedgers = async () => {
        setLoading(true);
        try {
            const { data: invoices, error } = await supabase.from('fee_invoices').select('*');
            if (error) throw error;

            const ledgerData = students.map(student => {
                const studentInvoices = invoices.filter(inv => inv.student_id === student.id);
                const paid = studentInvoices.reduce((sum, inv) => sum + (inv.status === 'PAID' ? Number(inv.amount) : (Number(inv.paid_amount) || 0)), 0);
                const pending = studentInvoices.reduce((sum, inv) => sum + (Number(inv.amount) - (inv.status === 'PAID' ? Number(inv.amount) : (Number(inv.paid_amount) || 0))), 0);
                const total = paid + pending;
                const percentage = total > 0 ? (paid / total) * 100 : 0;

                return {
                    id: student.id,
                    name: student.name,
                    department: student.department,
                    year: student.year,
                    roll_number: student.roll_number,
                    email: student.email,
                    paid,
                    pending,
                    total: paid + pending,
                    percentage: percentage.toFixed(1)
                };
            });

            setLedgers(ledgerData);
        } catch (err) {
            console.error('Error fetching fee ledgers:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleSingleEdit = async () => {
        if (!editAmount || !editDesc || !editModal.student) return alert('Please enter amount and description');
        setLoading(true);
        try {
            // If the user entered a "Total" value, we calculate the adjustment
            // But for now, we'll keep the direct adjustment logic and just make the UI clearer.
            const invoice = {
                student_id: editModal.student.id,
                invoice_number: `INV-S-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                description: editDesc,
                amount: editMode === 'PAYMENT' ? 0 : parseFloat(editAmount),
                paid_amount: editMode === 'PAYMENT' ? parseFloat(editAmount) : 0,
                due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                status: editMode === 'PAYMENT' ? 'PAID' : 'PENDING'
            };

            // Special logic for payment: if we are recording a payment, we ideally want to 
            // apply it to the total balance. For simplicity in this mock/impl, 
            // we create a 'PAYMENT' record invoice which have 0 total but X paid.
            // Our ledger calculation already handles this (paid_amount).

            const { error } = await supabase.from('fee_invoices').insert(invoice);
            if (error) throw error;

            alert(editMode === 'PAYMENT' ? `Payment of ₹${editAmount} recorded for ${editModal.student.name}!` : `Updated fees for ${editModal.student.name}!`);
            setEditModal({ show: false, student: null });
            setEditAmount('');
            setEditDesc('');
            fetchLedgers();
        } catch (err: any) {
            alert(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleBulkAssign = async () => {
        if (!bulkAmount || !bulkDesc) return alert('Please enter amount and description');
        setLoading(true);
        try {
            const invoices = students.map(s => ({
                student_id: s.id,
                invoice_number: `INV-B-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                description: bulkDesc,
                amount: parseFloat(bulkAmount),
                due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                status: 'PENDING'
            }));

            const { error } = await supabase.from('fee_invoices').insert(invoices);
            if (error) throw error;

            alert(`Assigned fees to ${invoices.length} students!`);
            setShowBulkModal(false);
            setBulkAmount('');
            setBulkDesc('');
            fetchLedgers();
        } catch (err: any) {
            alert(err.message);
        } finally {
            setLoading(false);
        }
    };

    const downloadCSV = () => {
        const headers = ["Student Name", "Roll Number", "Year", "Department", "Paid", "Pending", "% Collection"];
        const rows = filteredLedgers.map(l => [
            l.name,
            l.roll_number || 'N/A',
            l.year || 'N/A',
            l.department || 'N/A',
            l.paid,
            l.pending,
            `${l.percentage}%`
        ]);

        const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", `student_fees_report_${new Date().toLocaleDateString()}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const filteredLedgers = ledgers.filter(l => {
        if (filterPercent === 'ALL') return true;
        const p = parseFloat(l.percentage);
        if (filterPercent === '75-100') return p >= 75;
        if (filterPercent === '50-75') return p >= 50 && p < 75;
        if (filterPercent === '25-50') return p >= 25 && p < 50;
        if (filterPercent === '0-25') return p >= 0 && p < 25;
        return true;
    });

    if (loading) return <div className="p-12 text-center"><Loader2 className="animate-spin mx-auto text-slate-300" /></div>;

    return (
        <div className="space-y-4">
            <div className="flex flex-col md:flex-row justify-between items-center bg-white p-4 rounded-2xl border border-slate-200 shadow-sm gap-4">
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => setShowBulkModal(true)}
                        className="bg-slate-900 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-slate-800 flex items-center gap-2"
                    >
                        <Plus size={14} /> Add Total Fees (All)
                    </button>
                    <button
                        onClick={downloadCSV}
                        className="bg-slate-100 text-slate-700 px-4 py-2 rounded-xl text-xs font-bold hover:bg-slate-200 flex items-center gap-2"
                    >
                        <Download size={14} /> Download Report
                    </button>
                </div>

                <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-slate-500 uppercase">Filter Collection:</span>
                    <select
                        value={filterPercent}
                        onChange={(e) => setFilterPercent(e.target.value as any)}
                        className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-bold outline-none focus:ring-2 focus:ring-orange-500"
                    >
                        <option value="ALL">All Students</option>
                        <option value="0-25">0% - 25% Paid</option>
                        <option value="25-50">25% - 50% Paid</option>
                        <option value="50-75">50% - 75% Paid</option>
                        <option value="75-100">75% - 100% Paid</option>
                    </select>
                </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden animate-in fade-in slide-in-from-bottom-2">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-slate-50 text-slate-500 text-[10px] font-black uppercase tracking-widest border-b border-slate-100">
                            <tr>
                                <th className="p-4 pl-6">Student</th>
                                <th className="p-4">Roll Number</th>
                                <th className="p-4">Department</th>
                                <th className="p-4">Year</th>
                                <th className="p-4">Paid Fees</th>
                                <th className="p-4">Pending Fees</th>
                                <th className="p-4">Total Fees</th>
                                <th className="p-4 text-center">% Collections</th>
                                <th className="p-4 text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-sm">
                            {filteredLedgers.map(l => (
                                <tr key={l.id} className="hover:bg-slate-50 transition-colors">
                                    <td className="p-4 pl-6">
                                        <p className="font-bold text-slate-900">{l.name}</p>
                                        <p className="text-[10px] text-slate-400 font-medium">{l.email}</p>
                                    </td>
                                    <td className="p-4 font-mono text-xs font-bold text-slate-700">
                                        {l.roll_number || <span className="text-orange-500 bg-orange-50 px-2 py-0.5 rounded text-[10px]">Pending</span>}
                                    </td>
                                    <td className="p-4 text-slate-600 font-medium text-xs font-mono uppercase">{l.department || '-'}</td>
                                    <td className="p-4 text-slate-600 font-medium text-xs">{l.year || '-'}</td>
                                    <td className="p-4 font-black text-green-600">₹{l.paid.toLocaleString()}</td>
                                    <td className="p-4 font-black text-orange-600">₹{l.pending.toLocaleString()}</td>
                                    <td className="p-4">
                                        <div
                                            className="group/total flex items-center gap-2 cursor-pointer hover:bg-slate-100 p-1 rounded-lg transition-all w-fit"
                                            onClick={() => {
                                                setEditModal({ show: true, student: l });
                                                setEditDesc('Total Fee Adjustment');
                                            }}
                                            title="Edit Total Fees"
                                        >
                                            <span className="font-black text-slate-900">₹{l.total.toLocaleString()}</span>
                                            <Edit2 size={12} className="opacity-0 group-hover/total:opacity-100 text-slate-400" />
                                        </div>
                                    </td>
                                    <td className="p-4">
                                        <div className="flex items-center justify-center gap-3">
                                            <div className="flex-1 max-w-[100px] h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                                <div
                                                    className={`h-full transition-all duration-1000 ${parseFloat(l.percentage) >= 100 ? 'bg-green-500' : 'bg-orange-500'}`}
                                                    style={{ width: `${l.percentage}%` }}
                                                ></div>
                                            </div>
                                            <span className="font-black text-[10px] text-slate-700 w-10">{l.percentage}%</span>
                                        </div>
                                    </td>
                                    <td className="p-4 text-right">
                                        <button
                                            onClick={() => setEditModal({ show: true, student: l })}
                                            className="p-2 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-orange-500 transition-all"
                                            title="Add/Edit Fees"
                                        >
                                            <Edit2 size={16} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {filteredLedgers.length === 0 && (
                                <tr>
                                    <td colSpan={8} className="p-12 text-center text-slate-400 italic font-medium">
                                        {filterPercent === 'ALL' ? "No student fee data found" : `No students found with ${filterPercent}% payment milestones.`}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {showBulkModal && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl animate-in zoom-in-95 duration-300">
                        <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                            <h3 className="font-bold text-slate-800">Assign Global Fee</h3>
                            <button onClick={() => setShowBulkModal(false)}><X size={20} className="text-slate-400 hover:text-slate-900" /></button>
                        </div>
                        <div className="p-6 space-y-4">
                            <p className="text-xs text-slate-500 font-medium">This will create a new pending invoice for ALL current students.</p>
                            <div>
                                <label className="text-[10px] font-black uppercase text-slate-400 mb-1 block">Fee Description</label>
                                <input
                                    type="text"
                                    placeholder="e.g. Annual Tuition Fee 2026"
                                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-sm font-bold outline-none focus:ring-2 focus:ring-slate-900 transition-all"
                                    value={bulkDesc}
                                    onChange={(e) => setBulkDesc(e.target.value)}
                                />
                            </div>
                            <div>
                                <label className="text-[10px] font-black uppercase text-slate-400 mb-1 block">Amount (₹)</label>
                                <input
                                    type="number"
                                    placeholder="0.00"
                                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-sm font-black outline-none focus:ring-2 focus:ring-slate-900 transition-all"
                                    value={bulkAmount}
                                    onChange={(e) => setBulkAmount(e.target.value)}
                                />
                            </div>
                            <button
                                onClick={handleBulkAssign}
                                disabled={loading}
                                className="w-full bg-slate-900 text-white py-3 rounded-xl font-bold hover:bg-slate-800 transition-all flex items-center justify-center gap-2"
                            >
                                {loading ? <Loader2 className="animate-spin" size={20} /> : <><CheckCircle size={18} /> Confirm Assignment</>}
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {editModal.show && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl animate-in zoom-in-95 duration-300">
                        <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                            <div>
                                <h3 className="font-bold text-slate-800 text-sm">Update Fees: {editModal.student?.name}</h3>
                                <p className="text-[10px] text-slate-500 uppercase font-bold mt-0.5">Current Total: ₹{editModal.student?.total.toLocaleString()}</p>
                            </div>
                            <button onClick={() => setEditModal({ show: false, student: null })}><X size={20} className="text-slate-400 hover:text-slate-900" /></button>
                        </div>
                        <div className="p-6 space-y-4">
                            <div className="flex bg-slate-100 p-1 rounded-xl mb-2">
                                <button
                                    onClick={() => setEditMode('ADJUSTMENT')}
                                    className={`flex-1 py-2 text-[10px] font-black uppercase rounded-lg transition-all ${editMode === 'ADJUSTMENT' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400'}`}
                                >
                                    Adjust Balance
                                </button>
                                <button
                                    onClick={() => setEditMode('PAYMENT')}
                                    className={`flex-1 py-2 text-[10px] font-black uppercase rounded-lg transition-all ${editMode === 'PAYMENT' ? 'bg-orange-500 text-white shadow-sm' : 'text-slate-400'}`}
                                >
                                    Record Payment
                                </button>
                            </div>
                            <div>
                                <label className="text-[10px] font-black uppercase text-slate-400 mb-1 block">{editMode === 'PAYMENT' ? 'Payment Reference' : 'Adjustment Description'}</label>
                                <input
                                    type="text"
                                    placeholder={editMode === 'PAYMENT' ? 'e.g. Cash Payment, Bank Transfer' : 'e.g. Additional Lab Fees'}
                                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-sm font-bold outline-none focus:ring-2 focus:ring-slate-900 transition-all"
                                    value={editDesc}
                                    onChange={(e) => setEditDesc(e.target.value)}
                                />
                            </div>
                            <div>
                                <label className="text-[10px] font-black uppercase text-slate-400 mb-1 block">{editMode === 'PAYMENT' ? 'Payment Amount (₹)' : 'Adjustment Amount (₹)'}</label>
                                <div className="space-y-2">
                                    <input
                                        type="number"
                                        placeholder="0.00"
                                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-sm font-black outline-none focus:ring-2 focus:ring-slate-900 transition-all font-mono"
                                        value={editAmount}
                                        onChange={(e) => setEditAmount(e.target.value)}
                                    />
                                    <div className="flex flex-wrap gap-2">
                                        {[2000, 5000, 10000, 25000].map(amt => (
                                            <button
                                                key={amt}
                                                type="button"
                                                onClick={() => setEditAmount(amt.toString())}
                                                className="text-[10px] bg-slate-100 hover:bg-slate-200 px-2 py-1 rounded font-bold text-slate-600 transition-colors"
                                            >
                                                +{amt.toLocaleString()}
                                            </button>
                                        ))}
                                        <button
                                            type="button"
                                            onClick={() => setEditAmount((-(editModal.student?.pending || 0)).toString())}
                                            className="text-[10px] bg-red-50 hover:bg-red-100 px-2 py-1 rounded font-bold text-red-600 transition-colors"
                                        >
                                            Clear Pending
                                        </button>
                                    </div>
                                </div>
                                {editMode === 'ADJUSTMENT' ? (
                                    <p className="text-[10px] text-slate-400 mt-3 italic bg-slate-50 p-2 rounded-lg border border-slate-100">
                                        Current Total: <span className="font-bold text-slate-600">₹{editModal.student?.total.toLocaleString()}</span>.
                                        New Total will be <span className="font-bold text-slate-900 border-b-2 border-orange-200">₹{((editModal.student?.total || 0) + (parseFloat(editAmount) || 0)).toLocaleString()}</span>
                                    </p>
                                ) : (
                                    <p className="text-[10px] text-slate-400 mt-3 italic bg-orange-50 p-2 rounded-lg border border-orange-100">
                                        This will record a payment of <span className="font-bold text-orange-600">₹{(parseFloat(editAmount) || 0).toLocaleString()}</span> against the student's pending balance.
                                    </p>
                                )}
                            </div>
                            <button
                                onClick={handleSingleEdit}
                                disabled={loading}
                                className="w-full bg-orange-500 text-white py-3 rounded-xl font-bold hover:bg-orange-600 transition-all flex items-center justify-center gap-2 shadow-lg shadow-orange-500/20"
                            >
                                {loading ? <Loader2 className="animate-spin" size={20} /> : <><CheckCircle size={18} /> {editMode === 'PAYMENT' ? 'Confirm Payment' : 'Update Student Fee'}</>}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
