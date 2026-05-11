import React, { useState, useEffect } from 'react';
import {
    User as UserIcon, Search, Mail, Trash2, Edit2, Shield, UserPlus, UserCheck, UserX,
    CreditCard, Plus, DollarSign, Clock, ExternalLink, Filter, CheckCircle, Users,
    Megaphone, Send, Bell, BarChart3, TrendingUp, Activity, Loader2, Eye, X,
    Building, GraduationCap, Calendar, FileText, Download, AlertCircle, ShieldAlert
} from 'lucide-react';
import { FeeInvoice, User, Lead, UserRole } from '../../types';
import { supabase, signUp } from '../../services/supabaseService';
import { sendStaffCredentials, sendStaffIdUpdate } from '../../services/emailService';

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

// --- ADMIN MODULES ---



interface AdminFeeManagerProps {
    students: User[];
    onUploadInvoice: (invoice: FeeInvoice) => void;
}

export const AdminFeeManager: React.FC<AdminFeeManagerProps> = ({ students, onUploadInvoice }) => {
    const [formData, setFormData] = useState({
        description: '',
        amount: '',
        dueDate: ''
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.description || !formData.amount || !formData.dueDate) return;

        const newInvoice: FeeInvoice = {
            id: `INV-${Date.now()}`,
            description: formData.description,
            amount: parseFloat(formData.amount),
            dueDate: formData.dueDate,
            status: 'PENDING'
        };

        onUploadInvoice(newInvoice);

        // Notify all students
        students.forEach(async (student) => {
            await triggerSystemNotification(
                student.id,
                'New Fee Invoice',
                `A new invoice "${newInvoice.description}" for ₹${newInvoice.amount.toLocaleString()} has been generated.`,
                'ALERT'
            );
        });

        setFormData({ description: '', amount: '', dueDate: '' });
        alert('Invoice generated successfully!');
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1">
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 sticky top-6">
                    <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <CreditCard className="text-orange-500" size={20} /> Generate Fee Invoice
                    </h3>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Description</label>
                            <input
                                type="text"
                                value={formData.description}
                                onChange={e => setFormData({ ...formData, description: e.target.value })}
                                placeholder="e.g. Tuition Fee Semester 3"
                                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Amount ($)</label>
                            <input
                                type="number"
                                value={formData.amount}
                                onChange={e => setFormData({ ...formData, amount: e.target.value })}
                                placeholder="0.00"
                                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Due Date</label>
                            <input
                                type="date"
                                value={formData.dueDate}
                                onChange={e => setFormData({ ...formData, dueDate: e.target.value })}
                                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 outline-none"
                            />
                        </div>
                        <div className="pt-2">
                            <button
                                type="submit"
                                className="w-full bg-slate-900 text-white font-bold py-2.5 rounded-lg hover:bg-orange-600 transition-colors shadow-lg shadow-slate-900/10 flex justify-center items-center gap-2"
                            >
                                <Plus size={16} /> Create Invoice
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            <div className="lg:col-span-2">
                <div className="bg-orange-50 border border-orange-100 rounded-xl p-8 text-center">
                    <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
                        <DollarSign size={32} className="text-orange-500" />
                    </div>
                    <h3 className="text-xl font-bold text-slate-800">Fee Management Center</h3>
                    <p className="text-slate-600 mt-2 max-w-md mx-auto">
                        Invoices generated here are automatically distributed to all registered students with the 'PENDING' status.
                    </p>
                </div>
            </div>
        </div>
    );
};

interface AdminLeadManagerProps {
    leads: Lead[];
    onDeleteLead: (id: string) => void;
    onUpdateStatus: (id: string, status: string) => void;
}

export const AdminLeadManager: React.FC<AdminLeadManagerProps> = ({ leads, onDeleteLead, onUpdateStatus }) => {
    return (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-6 border-b border-slate-200 flex justify-between items-center bg-slate-50">
                <h3 className="font-bold text-slate-800 flex items-center gap-2">
                    <Users className="text-indigo-500" size={20} /> Prospective Leads
                </h3>
                <div className="flex items-center gap-4">
                    <span className="text-xs font-bold bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full">
                        {leads.length} Proposals
                    </span>
                </div>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left">
                    <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
                        <tr>
                            <th className="p-4">Contact Info</th>
                            <th className="p-4">Course</th>
                            <th className="p-4">Status</th>
                            <th className="p-4">Date</th>
                            <th className="p-4 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                        {leads.map((lead) => (
                            <tr key={lead.id} className="hover:bg-slate-50 transition-colors">
                                <td className="p-4">
                                    <div className="font-semibold text-slate-900">{lead.name}</div>
                                    <div className="text-slate-500 text-xs flex items-center gap-1 mt-1">
                                        <Mail size={12} /> {lead.email}
                                    </div>
                                    <div className="text-slate-400 text-xs mt-0.5">{lead.phone}</div>
                                </td>
                                <td className="p-4">
                                    <span className="px-2 py-1 bg-slate-100 text-slate-600 rounded text-xs font-medium">
                                        {lead.course}
                                    </span>
                                </td>
                                <td className="p-4">
                                    <select
                                        value={lead.status}
                                        onChange={(e) => onUpdateStatus(lead.id, e.target.value)}
                                        className={`text-xs font-bold px-2 py-1 rounded-full border-none outline-none appearance-none cursor-pointer ${lead.status === 'Contacted' ? 'bg-green-100 text-green-700' :
                                            lead.status === 'Interested' ? 'bg-blue-100 text-blue-700' :
                                                'bg-yellow-100 text-yellow-700'
                                            }`}
                                    >
                                        <option value="New">New</option>
                                        <option value="Contacted">Contacted</option>
                                        <option value="Interested">Interested</option>
                                        <option value="Closed">Closed</option>
                                    </select>
                                </td>
                                <td className="p-4 text-slate-500">
                                    {new Date(lead.created_at).toLocaleDateString()}
                                </td>
                                <td className="p-4 text-right">
                                    <div className="flex justify-end gap-2">
                                        <button
                                            onClick={() => onDeleteLead(lead.id)}
                                            className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                        {leads.length === 0 && (
                            <tr>
                                <td colSpan={5} className="p-12 text-center">
                                    <div className="flex flex-col items-center gap-3">
                                        <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center text-slate-400">
                                            <Filter size={24} />
                                        </div>
                                        <p className="text-slate-500 font-medium">No leads captured yet.</p>
                                        <p className="text-slate-400 text-xs">When users submit the 'Enroll Now' form, they will appear here.</p>
                                    </div>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};






// --- ADMIN ANNOUNCEMENT CENTER REMOVED (Refactored to AdminAnnouncementModule.tsx) ---

// --- ADMIN USER DIRECTORY REMOVED (Refactored to AdminUserDirectory.tsx) ---