import React, { useState, useEffect } from 'react';
import {
    Search, Filter, Plus, Trash2, Edit2, Download,
    CheckCircle, XCircle, Shield, Briefcase,
    Users, BarChart3, Mail, Phone, Loader2, Key, Eye, EyeOff
} from 'lucide-react';
import { supabase, signUp } from '../../services/supabaseService';
import { sendStaffCredentials, sendStaffIdUpdate, sendPasswordUpdate } from '../../services/emailService';
import { User } from '../../types';

// --- MAIN WRAPPER ---
interface AdminStaffManagerProps {
    students: User[]; // Kept for consistency if needed, though mostly unused here
    staff: any[];
}

export const AdminStaffManager: React.FC<AdminStaffManagerProps> = ({ staff: initialStaff }) => {
    const [activeTab, setActiveTab] = useState<'directory' | 'roles' | 'performance'>('directory');
    const [staff, setStaff] = useState<any[]>(initialStaff || []);
    const [loading, setLoading] = useState(!initialStaff || initialStaff.length === 0);

    // Shared Fetch Logic
    const fetchStaff = async () => {
        try {
            setLoading(true);
            const { data: profiles, error: profileError } = await supabase
                .from('profiles').select('*').eq('role', 'STAFF').order('name');
            if (profileError) throw profileError;

            const { data: staffRecords, error: staffError } = await supabase.rpc('get_all_staff_secure');
            let finalStaffRecords = staffRecords;
            if (staffError) {
                console.log("RPC get_all_staff_secure not found, trying direct select");
                const { data: directData } = await supabase.from('staff').select('*');
                finalStaffRecords = directData;
            }

            const formattedStaff = (profiles || []).map(p => {
                const sData = (finalStaffRecords || []).find((s: any) => s.profile_id === p.id) || {};
                return { ...p, staff_data: sData, employee_id: sData.employee_id };
            });
            setStaff(formattedStaff);
        } catch (err) {
            console.error('Error fetching staff:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!initialStaff || initialStaff.length === 0) {
            fetchStaff();
        } else {
            setStaff(initialStaff);
            setLoading(false);
        }
    }, [initialStaff]);

    return (
        <div className="space-y-6">
            {/* Header & Tabs */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h2 className="text-xl font-bold text-slate-800">Staff Management</h2>
                        <p className="text-sm text-slate-500">Manage faculty, assignments, and performance.</p>
                    </div>
                    <div className="overflow-x-auto pb-1 scrollbar-hide">
                        <div className="flex bg-slate-100 p-1 rounded-xl w-max md:w-full">
                            <TabButton active={activeTab === 'directory'} onClick={() => setActiveTab('directory')} icon={<Users size={16} />} label="Directory" />
                            <TabButton active={activeTab === 'roles'} onClick={() => setActiveTab('roles')} icon={<Shield size={16} />} label="Roles & Permissions" />
                            <TabButton active={activeTab === 'performance'} onClick={() => setActiveTab('performance')} icon={<BarChart3 size={16} />} label="Performance" />
                        </div>
                    </div>
                </div>
            </div>

            {/* Content */}
            {activeTab === 'directory' && <StaffDirectory staff={staff} refreshStaff={fetchStaff} loading={loading} />}
            {activeTab === 'roles' && <RoleManager staff={staff} refreshStaff={fetchStaff} />}
            {activeTab === 'performance' && <PerformanceMonitor staff={staff} />}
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
const StaffDirectory = ({ staff, refreshStaff, loading }: any) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [showRegisterModal, setShowRegisterModal] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editingValue, setEditingValue] = useState('');
    const [editingPasswordId, setEditingPasswordId] = useState<string | null>(null);
    const [editingPasswordValue, setEditingPasswordValue] = useState('');
    const [emailTarget, setEmailTarget] = useState<any>(null);
    const [visiblePasswordIds, setVisiblePasswordIds] = useState<Set<string>>(new Set());
    const [deptFilter, setDeptFilter] = useState<string>('all');

    // Get unique departments for filter
    const departments = ['all', ...new Set(staff.map((s: any) => s.department || s.staff_data?.department || 'General').filter(Boolean))];

    // Filter Logic
    const filteredStaff = staff.filter((s: any) => {
        const matchesSearch = s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            s.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (s.employee_id && s.employee_id.toLowerCase().includes(searchTerm.toLowerCase()));

        const dept = s.department || s.staff_data?.department || 'General';
        const matchesDept = deptFilter === 'all' || dept === deptFilter;

        return matchesSearch && matchesDept;
    });

    // Password Generator
    const generateStrongPassword = () => {
        const chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%';
        let password = '';
        for (let i = 0; i < 10; i++) {
            password += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return password;
    };

    // Auto-Generate Passwords for All Staff
    const handleGeneratePasswords = async () => {
        const staffNeedingPassword = staff.filter((s: any) => !s.staff_data?.initial_password);

        if (staffNeedingPassword.length === 0) {
            return alert('All staff members already have passwords assigned.');
        }

        if (!confirm(`Generate strong passwords for ${staffNeedingPassword.length} staff members?`)) return;

        try {
            await Promise.all(staffNeedingPassword.map(async (member: any) => {
                const newPassword = generateStrongPassword();

                // Try RPC first
                const { error: rpcError } = await supabase.rpc('update_staff_password', {
                    staff_profile_id: member.id,
                    new_password: newPassword
                });

                if (rpcError) {
                    // Fallback to direct upsert
                    await supabase.from('staff').upsert({
                        profile_id: member.id,
                        initial_password: newPassword
                    }, { onConflict: 'profile_id' });
                }
            }));

            alert(`Generated passwords for ${staffNeedingPassword.length} staff members!`);
            refreshStaff();
        } catch (err: any) {
            console.error('Password generation error:', err);
            alert('Error: ' + err.message);
        }
    };

    // ID Management
    const handleFixStaffIds = async () => {
        const staffMissingId = staff.filter((s: any) => !s.employee_id);
        if (staffMissingId.length === 0) return alert('All staff members already have an ID.');
        if (!confirm(`Found ${staffMissingId.length} staff without ID. Generate IDs?`)) return;

        try {
            await Promise.all(staffMissingId.map(async (member: any) => {
                const newId = `STF-${Math.floor(100000 + Math.random() * 900000)}`;
                await supabase.rpc('update_staff_id', {
                    p_profile_id: member.id,
                    p_new_id: newId
                });
            }));
            alert(`Fixed ${staffMissingId.length} staff IDs!`);
            refreshStaff();
        } catch (err: any) { alert('Error: ' + err.message); }
    };

    const handleSaveId = async (member: any) => {
        if (!editingValue.trim()) return;
        try {
            // Use the new RPC to update both tables and bypass RLS
            const { error: rpcError } = await supabase.rpc('update_staff_id', {
                p_profile_id: member.id,
                p_new_id: editingValue.trim()
            });

            if (rpcError) throw rpcError;

            setEditingId(null);
            refreshStaff();
            await sendStaffIdUpdate(member.email, member.name, editingValue.trim());
            alert('Employee ID updated successfully and stored in database!');
        } catch (err: any) { alert('Error: ' + err.message); }
    };

    const handleSavePassword = async (member: any) => {
        if (!editingPasswordValue.trim()) return;
        try {
            // Try RPC function first (bypasses RLS)
            const { error: rpcError } = await supabase.rpc('update_staff_password', {
                staff_profile_id: member.id,
                new_password: editingPasswordValue.trim()
            });

            if (rpcError) {
                console.log('RPC failed, trying direct upsert:', rpcError);
                // Fallback to direct upsert
                const { error: upsertError } = await supabase.from('staff').upsert({
                    profile_id: member.id,
                    initial_password: editingPasswordValue.trim()
                }, { onConflict: 'profile_id' });

                if (upsertError) throw upsertError;
            }

            setEditingPasswordId(null);
            refreshStaff();

            // Send email notification for password change
            try {
                await sendPasswordUpdate(member.email, member.name, editingPasswordValue.trim());
            } catch (emailErr) {
                console.error('Password update email failed:', emailErr);
            }

            alert('Password updated!');
        } catch (err: any) {
            console.error('Password save error:', err);
            alert('Error: ' + err.message);
        }
    };

    const handleDeleteStaff = async (id: string, name: string) => {
        if (!confirm(`Are you sure you want to delete staff member "${name}"? This will remove all their records including performance, attendance, and salary history.`)) return;

        try {
            const { error } = await supabase.from('profiles').delete().eq('id', id);
            if (error) throw error;
            alert('Staff member deleted successfully!');
            refreshStaff();
        } catch (err: any) {
            console.error('Delete error:', err);
            alert('Error deleting staff: ' + err.message);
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
                        placeholder="Search Staff..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 outline-none"
                    />
                </div>
                <div className="flex flex-wrap gap-2 w-full md:w-auto">
                    <select
                        value={deptFilter}
                        onChange={(e) => setDeptFilter(e.target.value)}
                        className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm font-semibold text-slate-600 focus:ring-2 focus:ring-orange-500 outline-none"
                    >
                        {departments.map(d => (
                            <option key={d} value={d}>
                                {d === 'all' ? 'All Departments' : d}
                            </option>
                        ))}
                    </select>
                    <button onClick={handleGeneratePasswords} className="px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-bold hover:bg-orange-600 transition-colors flex items-center gap-2">
                        🔐 Generate Passwords
                    </button>
                    <button onClick={handleFixStaffIds} className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 transition-colors text-sm font-bold flex items-center gap-2">
                        <Key size={16} /> Fix IDs
                    </button>
                    <button onClick={() => setShowRegisterModal(true)} className="px-4 py-2 bg-slate-900 text-white rounded-lg font-bold text-sm hover:bg-slate-800 transition-colors flex items-center gap-2">
                        <Plus size={18} /> Add Staff
                    </button>
                </div>
            </div>

            {/* List */}
            {loading ? <div className="p-12 text-center text-slate-400"><Loader2 className="animate-spin inline mr-2" /> Loading staff...</div> : (
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
                            <tr>
                                <th className="p-4 pl-6">Staff Profile</th>
                                <th className="p-4">Designation</th>
                                <th className="p-4">Employee ID</th>
                                <th className="p-4">Phone</th>
                                <th className="p-4">Password</th>
                                <th className="p-4">Department</th>
                                <th className="p-4 text-right pr-6">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-sm">
                            {filteredStaff.map((s: any) => (
                                <tr key={s.id} className="hover:bg-slate-50 transition-colors group">
                                    <td className="p-4 pl-6">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 font-bold">
                                                {s.name?.charAt(0)}
                                            </div>
                                            <div>
                                                <p className="font-bold text-slate-900">{s.name}</p>
                                                <p className="text-xs text-slate-500">{s.email}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="p-4">
                                        <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded text-xs font-bold">
                                            {s.staff_data?.designation || 'Faculty'}
                                        </span>
                                    </td>
                                    <td className="p-4 font-mono text-slate-600">
                                        {editingId === s.id ? (
                                            <div className="flex items-center gap-2">
                                                <input
                                                    className="w-24 p-1 border rounded text-xs"
                                                    value={editingValue}
                                                    onChange={e => setEditingValue(e.target.value)}
                                                />
                                                <button onClick={() => handleSaveId(s)} className="text-green-600"><CheckCircle size={14} /></button>
                                                <button onClick={() => setEditingId(null)} className="text-red-500"><XCircle size={14} /></button>
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-2 group/id">
                                                <span>{s.employee_id || '---'}</span>
                                                <button
                                                    onClick={() => { setEditingId(s.id); setEditingValue(s.employee_id || ''); }}
                                                    className="opacity-0 group-hover/id:opacity-100 text-slate-400 hover:text-slate-600"
                                                >
                                                    <Edit2 size={12} />
                                                </button>
                                            </div>
                                        )}
                                    </td>
                                    <td className="p-4 text-slate-600 text-xs">
                                        {s.phone || s.staff_data?.phone || '---'}
                                    </td>
                                    <td className="p-4 font-mono text-xs">
                                        {editingPasswordId === s.id ? (
                                            <div className="flex items-center gap-2">
                                                <input
                                                    className="w-24 p-1 border rounded text-xs"
                                                    value={editingPasswordValue}
                                                    onChange={e => setEditingPasswordValue(e.target.value)}
                                                    placeholder="New password"
                                                />
                                                <button onClick={() => handleSavePassword(s)} className="text-green-600"><CheckCircle size={14} /></button>
                                                <button onClick={() => setEditingPasswordId(null)} className="text-red-500"><XCircle size={14} /></button>
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-2">
                                                <span className="bg-orange-50 text-orange-700 px-2 py-1 rounded">
                                                    {visiblePasswordIds.has(s.id)
                                                        ? (s.staff_data?.initial_password || 'Not Set')
                                                        : (s.staff_data?.initial_password ? '••••••' : '---')
                                                    }
                                                </span>
                                                <button
                                                    onClick={() => {
                                                        setVisiblePasswordIds(prev => {
                                                            const newSet = new Set(prev);
                                                            if (newSet.has(s.id)) {
                                                                newSet.delete(s.id);
                                                            } else {
                                                                newSet.add(s.id);
                                                            }
                                                            return newSet;
                                                        });
                                                    }}
                                                    className="text-slate-400 hover:text-orange-600 cursor-pointer transition-colors"
                                                    title={visiblePasswordIds.has(s.id) ? 'Hide password' : 'Show password'}
                                                >
                                                    {visiblePasswordIds.has(s.id) ? <EyeOff size={14} /> : <Eye size={14} />}
                                                </button>
                                                <button
                                                    onClick={() => { setEditingPasswordId(s.id); setEditingPasswordValue(s.staff_data?.initial_password || ''); }}
                                                    className="text-slate-400 hover:text-orange-600"
                                                >
                                                    <Edit2 size={12} />
                                                </button>
                                            </div>
                                        )}
                                    </td>
                                    <td className="p-4 text-slate-600 font-medium">
                                        {s.department || s.staff_data?.department || 'General'}
                                    </td>
                                    <td className="p-4 text-right pr-6">
                                        <div className="flex items-center justify-end gap-2">
                                            <button
                                                onClick={() => setEmailTarget(s)}
                                                className="p-2 text-slate-400 hover:text-indigo-600 transition-all"
                                                title="Compose Email"
                                            >
                                                <Mail size={16} />
                                            </button>
                                            <button
                                                onClick={() => handleDeleteStaff(s.id, s.name)}
                                                className="p-2 text-slate-400 hover:text-red-500 transition-all"
                                                title="Delete Staff"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Register Modal */}
            {showRegisterModal && <StaffRegisterModal onClose={() => setShowRegisterModal(false)} onSuccess={refreshStaff} />}

            {/* Email Compose Modal */}
            {emailTarget && <EmailComposeModal staff={emailTarget} onClose={() => setEmailTarget(null)} />}
        </div>
    );
};

// --- 2. ROLES TAB ---
const RoleManager = ({ staff, refreshStaff }: any) => {
    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                    <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <Shield size={18} className="text-indigo-500" /> Administrative Assignments
                    </h3>
                    <div className="space-y-4">
                        {/* Mock List for Demo */}
                        {[
                            { role: 'Head of Department (CSE)', user: 'Dr. Sarah Wilson' },
                            { role: 'Exam Cell Coordinator', user: 'Prof. James Miller' },
                            { role: 'Student Welfare Officer', user: 'Not Assigned' }
                        ].map((role, i) => (
                            <div key={i} className="flex justify-between items-center p-3 bg-slate-50 rounded-lg border border-slate-100">
                                <div>
                                    <p className="font-bold text-slate-700 text-sm">{role.role}</p>
                                    <p className={`text-xs ${role.user === 'Not Assigned' ? 'text-red-500' : 'text-slate-500'}`}>{role.user}</p>
                                </div>
                                <button className="text-xs font-bold text-indigo-600 hover:bg-indigo-50 px-3 py-1.5 rounded-md transition-colors">
                                    {role.user === 'Not Assigned' ? 'Assign' : 'Change'}
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="lg:col-span-1">
                <div className="bg-indigo-900 text-white p-6 rounded-xl shadow-lg">
                    <h3 className="font-bold mb-2">Role Hierarchy</h3>
                    <p className="text-indigo-200 text-sm mb-6">Define permissions for different staff tiers.</p>
                    <ul className="space-y-3 text-sm">
                        <li className="flex gap-2"><CheckCircle size={16} className="text-green-400" /> Admin (Full Access)</li>
                        <li className="flex gap-2"><CheckCircle size={16} className="text-green-400" /> HOD (Dept Control)</li>
                        <li className="flex gap-2"><CheckCircle size={16} className="text-green-400" /> Faculty (Class Control)</li>
                        <li className="flex gap-2"><CheckCircle size={16} className="text-green-400" /> Support (Limited)</li>
                    </ul>
                </div>
            </div>
        </div>
    );
};

// --- 3. PERFORMANCE TAB ---
const PerformanceMonitor = ({ staff }: any) => {
    return (
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 text-center max-w-2xl mx-auto mt-10">
            <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <BarChart3 size={40} />
            </div>
            <h3 className="text-2xl font-bold text-slate-900 mb-2">Staff Performance Analytics</h3>
            <p className="text-slate-500 mb-8">
                Detailed insights into class completion rates, student attendance averages, and feedback scores will be available here.
            </p>
            <button className="px-6 py-2 bg-slate-100 text-slate-600 rounded-lg font-bold text-sm" disabled>
                Module Coming Soon
            </button>
        </div>
    );
}

// --- SUB-COMPONENTS ---

const StaffRegisterModal = ({ onClose, onSuccess }: any) => {
    const [form, setForm] = useState({ name: '', email: '', password: '', role: 'STAFF', department: '', designation: '', employeeId: '', phone: '' });
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const { user } = await signUp(form.email, form.password, {
                name: form.name, role: 'STAFF', avatar: `https://ui-avatars.com/api/?name=${form.name}`
            });
            if (!user) throw new Error('Registration failed');

            const finalEmployeeId = form.employeeId || `STF-${Date.now().toString().slice(-6)}`;

            // Retry logic to wait for the profile record (created via trigger)
            let success = false;
            let lastError = null;
            for (let i = 0; i < 3; i++) {
                const { error: staffError } = await supabase.rpc('update_staff_id', {
                    p_profile_id: user.id,
                    p_new_id: finalEmployeeId
                });

                // Also update phone and password if provided (direct update is fine now as RLS is fixed)
                await supabase.from('staff').update({
                    phone: form.phone || null,
                    designation: form.designation || 'Faculty',
                    department: form.department || 'General',
                    initial_password: form.password
                }).eq('profile_id', user.id);

                if (!staffError) {
                    success = true;
                    break;
                }
                lastError = staffError;
                // Wait 1 second before retry
                await new Promise(resolve => setTimeout(resolve, 1000));
            }

            if (!success) throw new Error(lastError?.message || 'Failed to create staff record after retries');

            await sendStaffCredentials(form.email, form.name, finalEmployeeId, form.password);
            alert('Staff registered successfully!');
            onSuccess();
            onClose();
        } catch (err: any) {
            console.error('Registration Error:', err);
            alert('Error: ' + err.message);
        }
        finally { setLoading(false); }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white rounded-xl w-full max-w-md p-6">
                <h3 className="font-bold text-lg mb-4">Register New Staff</h3>
                <form onSubmit={handleSubmit} className="space-y-3">
                    <input className="w-full p-2 border rounded" placeholder="Full Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
                    <input className="w-full p-2 border rounded" placeholder="Email" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
                    <input className="w-full p-2 border rounded" placeholder="Phone Number" type="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
                    <input className="w-full p-2 border rounded" placeholder="Password" type="text" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required />
                    <input className="w-full p-2 border rounded" placeholder="Employee ID (Custom or Auto-generated)" value={form.employeeId} onChange={e => setForm({ ...form, employeeId: e.target.value })} />
                    <input className="w-full p-2 border rounded" placeholder="Department" value={form.department} onChange={e => setForm({ ...form, department: e.target.value })} />
                    <input className="w-full p-2 border rounded" placeholder="Designation" value={form.designation} onChange={e => setForm({ ...form, designation: e.target.value })} />

                    <div className="flex gap-2 pt-2">
                        <button type="button" onClick={onClose} className="flex-1 py-2 border rounded">Cancel</button>
                        <button type="submit" disabled={loading} className="flex-1 py-2 bg-slate-900 text-white rounded font-bold">
                            {loading ? 'Creating...' : 'Register'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

// --- EMAIL COMPOSE MODAL ---
const EmailComposeModal = ({ staff, onClose }: { staff: any, onClose: () => void }) => {
    const [subject, setSubject] = useState('Your Login Credentials - Campus ERP');
    const [message, setMessage] = useState('Your account has been created. Use the credentials below to login.');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSend = async () => {
        if (!message.trim()) return alert('Please enter a message.');
        setLoading(true);
        try {
            // Get EmailJS config from environment
            const SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID;
            const TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
            const PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;
            const ADMIN_EMAIL = import.meta.env.VITE_ADMIN_EMAIL || 'balajisakthivel880@gmail.com';

            const isMockMode = !SERVICE_ID || SERVICE_ID === 'mock_service_id';

            if (isMockMode) {
                console.log(`
                ----------------------------------------------------
                [MOCK EMAIL - No EmailJS Config]
                To: ${staff.name} <${staff.email}>
                Subject: ${subject}
                Message: ${message}
                Login Email: ${staff.email}
                Password: ${password || '(not set)'}
                ----------------------------------------------------
                `);
                await new Promise(resolve => setTimeout(resolve, 1000));
            } else {
                // Actually send via EmailJS
                const emailjs = await import('@emailjs/browser');
                const response = await emailjs.send(SERVICE_ID, TEMPLATE_ID, {
                    to_name: staff.name,
                    to_email: staff.email,
                    subject: subject,
                    message: message,
                    staff_id: staff.email || 'N/A',
                    password: password || '(Use your existing password)',
                    login_url: window.location.origin,
                    reply_to: 'admin@campuserp.com'
                }, PUBLIC_KEY);

                if (response.status !== 200) {
                    throw new Error('Email delivery failed');
                }
            }

            // Also store in database for history
            await supabase.from('notifications').insert({
                user_id: staff.id,
                title: subject,
                message: message,
                type: 'EMAIL'
            });

            alert('Email sent successfully!');
            onClose();
        } catch (err: any) {
            console.error('Send Error:', err);
            alert('Failed to send: ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white rounded-xl w-full max-w-lg p-6 shadow-2xl">
                <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                    <Mail className="text-indigo-500" size={20} /> Compose Email
                </h3>

                <div className="space-y-4">
                    {/* Recipient */}
                    <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                        <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold">
                            {staff.name?.charAt(0)}
                        </div>
                        <div>
                            <p className="font-bold text-slate-800">{staff.name}</p>
                            <p className="text-xs text-slate-500">{staff.email}</p>
                        </div>
                    </div>

                    {/* Subject */}
                    <input
                        type="text"
                        placeholder="Subject"
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        className="w-full p-3 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                    />

                    {/* Message Body */}
                    <textarea
                        placeholder="Type your message here..."
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        rows={4}
                        className="w-full p-3 border border-slate-200 rounded-lg text-sm resize-none focus:ring-2 focus:ring-indigo-500 outline-none"
                    />

                    {/* Password Field */}
                    <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
                        <label className="text-xs font-bold text-orange-700 mb-1 block">🔐 Password (Optional)</label>
                        <input
                            type="text"
                            placeholder="Enter password to send (leave blank to skip)"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full p-2 border border-orange-200 rounded text-sm focus:ring-2 focus:ring-orange-500 outline-none bg-white"
                        />
                        <p className="text-[10px] text-orange-600 mt-1">This password will be sent to the staff member via email.</p>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2 pt-2">
                        <button type="button" onClick={onClose} className="flex-1 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 font-semibold">Cancel</button>
                        <button
                            onClick={handleSend}
                            disabled={loading}
                            className="flex-1 py-2 bg-indigo-600 text-white rounded-lg font-bold hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2"
                        >
                            {loading ? <Loader2 className="animate-spin" size={16} /> : <Mail size={16} />}
                            {loading ? 'Sending...' : 'Send Email'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
