import React, { useState, useEffect } from 'react';
import {
    Search, Filter, Lock, Unlock, Shield,
    MoreVertical, User, Mail, Phone, Loader2,
    CheckCircle, X
} from 'lucide-react';
import { supabase } from '../../services/supabaseService';
import { User as UserType } from '../../types';

export const AdminUserDirectory: React.FC = () => {
    const [users, setUsers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [roleFilter, setRoleFilter] = useState<'ALL' | 'STUDENT' | 'STAFF' | 'ADMIN'>('ALL');
    const [selectedUser, setSelectedUser] = useState<any | null>(null);
    const [showRoleModal, setShowRoleModal] = useState(false);

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('*, students(roll_number), staff(employee_id)')
                .order('created_at', { ascending: false });

            if (error) throw error;

            const formatted = (data || []).map(u => ({
                ...u,
                display_id: u.role === 'STUDENT' ? u.students?.[0]?.roll_number :
                    u.role === 'STAFF' ? u.staff?.[0]?.employee_id : null
            }));

            setUsers(formatted);
        } catch (err) {
            console.error('Error fetching users:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleRoleChange = async (newRole: 'STUDENT' | 'STAFF' | 'ADMIN') => {
        if (!selectedUser) return;
        if (!confirm(`Are you sure you want to change ${selectedUser.name}'s role to ${newRole}?`)) return;

        try {
            const { error } = await supabase
                .from('profiles')
                .update({ role: newRole })
                .eq('id', selectedUser.id);

            if (error) throw error;

            // If promoting to STAFF, ensure staff record exists
            if (newRole === 'STAFF') {
                const { error: staffError } = await supabase.from('staff').upsert({
                    profile_id: selectedUser.id,
                    employee_id: `STF-${Date.now().toString().slice(-6)}`,
                    designation: 'Faculty',
                    department: 'General'
                }, { onConflict: 'profile_id' });
                if (staffError) console.error('Staff creation warning:', staffError);
            }

            alert(`Role updated to ${newRole} successfully.`);
            setShowRoleModal(false);
            fetchUsers();
        } catch (err: any) {
            alert('Error updating role: ' + err.message);
        }
    };

    const handlePasswordReset = async (email: string) => {
        if (!confirm(`Send password reset email to ${email}?`)) return;
        try {
            // Supabase Auth password reset
            const { error } = await supabase.auth.resetPasswordForEmail(email, {
                redirectTo: window.location.origin + '/reset-password',
            });
            if (error) throw error;
            alert(`Password reset email sent to ${email}`);
        } catch (err: any) {
            alert('Error: ' + err.message);
        }
    };

    const filteredUsers = users.filter(user => {
        const matchesSearch =
            user.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            user.email?.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesRole = roleFilter === 'ALL' || user.role === roleFilter;
        return matchesSearch && matchesRole;
    });

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
                    <Shield className="text-indigo-600" /> User Directory
                </h2>
                <p className="text-slate-500 mt-1">Global access control and user management.</p>
            </div>

            {/* Toolbar */}
            <div className="flex flex-col md:flex-row gap-4 justify-between items-center bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <div className="relative w-full md:w-96">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input
                        type="text"
                        placeholder="Search users..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                </div>
                <div className="flex bg-slate-100 p-1 rounded-lg">
                    {['ALL', 'STUDENT', 'STAFF', 'ADMIN'].map((role) => (
                        <button
                            key={role}
                            onClick={() => setRoleFilter(role as any)}
                            className={`px-4 py-1.5 rounded-md text-xs font-bold transition-all ${roleFilter === role ? 'bg-white text-indigo-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                                }`}
                        >
                            {role}
                        </button>
                    ))}
                </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                {loading ? (
                    <div className="p-20 text-center"><Loader2 className="animate-spin mx-auto text-indigo-500" />Loading users...</div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
                                <tr>
                                    <th className="p-4 pl-6">User</th>
                                    <th className="p-4">Role</th>
                                    <th className="p-4">Contact</th>
                                    <th className="p-4">Created</th>
                                    <th className="p-4 text-right pr-6">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {filteredUsers.map((user) => (
                                    <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                                        <td className="p-4 pl-6">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center font-bold text-slate-600">
                                                    {user.name?.charAt(0) || '?'}
                                                </div>
                                                <div>
                                                    <p className="font-bold text-slate-900 flex items-center gap-2">
                                                        {user.name}
                                                        {user.display_id && <span className="text-[10px] font-mono text-slate-400 bg-slate-50 px-1.5 py-0.5 rounded border border-slate-100 uppercase">{user.display_id}</span>}
                                                    </p>
                                                    <p className="text-xs text-slate-500 hidden md:block">{user.email}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="p-4">
                                            <span className={`px-2 py-1 rounded-md text-xs font-bold ${user.role === 'ADMIN' ? 'bg-purple-100 text-purple-700' :
                                                user.role === 'STAFF' ? 'bg-blue-100 text-blue-700' :
                                                    'bg-green-100 text-green-700'
                                                }`}>
                                                {user.role}
                                            </span>
                                        </td>
                                        <td className="p-4">
                                            <div className="flex flex-col gap-1 text-sm text-slate-600">
                                                <span className="flex items-center gap-2"><Mail size={12} /> {user.email}</span>
                                                {user.phone && <span className="flex items-center gap-2"><Phone size={12} /> {user.phone}</span>}
                                            </div>
                                        </td>
                                        <td className="p-4 text-sm text-slate-500">
                                            {new Date(user.created_at).toLocaleDateString()}
                                        </td>
                                        <td className="p-4 text-right pr-6">
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    onClick={() => handlePasswordReset(user.email)}
                                                    className="p-2 hover:bg-slate-100 rounded-lg text-slate-500"
                                                    title="Reset Password"
                                                >
                                                    <Lock size={16} />
                                                </button>
                                                <button
                                                    onClick={() => { setSelectedUser(user); setShowRoleModal(true); }}
                                                    className="p-2 hover:bg-slate-100 rounded-lg text-indigo-600"
                                                    title="Change Role"
                                                >
                                                    <Shield size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Role Modal */}
            {showRoleModal && selectedUser && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setShowRoleModal(false)}>
                    <div className="bg-white rounded-xl max-w-sm w-full p-6" onClick={(e) => e.stopPropagation()}>
                        <h3 className="font-bold text-lg mb-4">Change Role for {selectedUser.name}</h3>
                        <p className="text-sm text-slate-500 mb-6">Changing the role will affect their permissions and dashboard access immediately.</p>

                        <div className="space-y-2">
                            {['STUDENT', 'STAFF', 'ADMIN'].map((role) => (
                                <button
                                    key={role}
                                    onClick={() => handleRoleChange(role as any)}
                                    className={`w-full p-3 rounded-lg text-left font-bold border transition-all ${selectedUser.role === role
                                        ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                                        : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                                        }`}
                                >
                                    <div className="flex justify-between items-center">
                                        <span>{role}</span>
                                        {selectedUser.role === role && <CheckCircle size={16} />}
                                    </div>
                                </button>
                            ))}
                        </div>
                        <button onClick={() => setShowRoleModal(false)} className="mt-4 w-full py-2 text-slate-500 hover:bg-slate-100 rounded-lg font-bold">
                            Cancel
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};
