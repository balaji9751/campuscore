import React, { useState, useEffect } from 'react';
import {
    Building, BookOpen, Plus, Trash2, Edit2, Save, X,
    Loader2, CheckCircle, AlertCircle, Settings, CreditCard
} from 'lucide-react';
import { supabase } from '../../services/supabaseService';

export const AdminConfigurationModule: React.FC = () => {
    const [activeTab, setActiveTab] = useState<'departments' | 'courses' | 'settings'>('departments');

    return (
        <div className="space-y-6">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4">
                <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0">
                    <button
                        onClick={() => setActiveTab('departments')}
                        className={`px-4 py-2 rounded-lg font-bold text-sm whitespace-nowrap transition-colors flex items-center gap-2 ${activeTab === 'departments'
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                            }`}
                    >
                        <Building size={16} /> Departments
                    </button>
                    <button
                        onClick={() => setActiveTab('courses')}
                        className={`px-4 py-2 rounded-lg font-bold text-sm whitespace-nowrap transition-colors flex items-center gap-2 ${activeTab === 'courses'
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                            }`}
                    >
                        <BookOpen size={16} /> Courses
                    </button>
                    <button
                        onClick={() => setActiveTab('settings')}
                        className={`px-4 py-2 rounded-lg font-bold text-sm whitespace-nowrap transition-colors flex items-center gap-2 ${activeTab === 'settings'
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                            }`}
                    >
                        <Settings size={16} /> General Settings
                    </button>
                </div>
            </div>

            {activeTab === 'departments' && <DepartmentManager />}
            {activeTab === 'courses' && <CourseManager />}
            {activeTab === 'settings' && <GeneralSettingsManager />}
        </div>
    );
};

const DepartmentManager = () => {
    const [departments, setDepartments] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [showAdd, setShowAdd] = useState(false);
    const [formData, setFormData] = useState({ name: '', code: '', description: '' });

    useEffect(() => { fetchDepartments(); }, []);

    const fetchDepartments = async () => {
        try {
            const { data, error } = await supabase.from('departments').select('*').order('name');
            if (error) throw error;
            setDepartments(data || []);
        } catch (err) { console.error(err); }
        finally { setLoading(false); }
    };

    const handleAdd = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const { error } = await supabase.from('departments').insert([formData]);
            if (error) throw error;
            alert('Department added!');
            setFormData({ name: '', code: '', description: '' });
            setShowAdd(false);
            fetchDepartments();
        } catch (err: any) { alert('Error: ' + err.message); }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Delete this department? This might affect linked courses/students.')) return;
        try {
            const { error } = await supabase.from('departments').delete().eq('id', id);
            if (error) throw error;
            fetchDepartments();
        } catch (err: any) { alert('Error: ' + err.message); }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
                {loading ? <Loader2 className="animate-spin" /> : departments.map(dept => (
                    <div key={dept.id} className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex justify-between items-center">
                        <div>
                            <h3 className="font-bold text-slate-800">{dept.name} <span className="text-xs bg-slate-100 px-2 py-1 rounded ml-2">{dept.code}</span></h3>
                            <p className="text-sm text-slate-500">{dept.description || 'No description'}</p>
                        </div>
                        <button onClick={() => handleDelete(dept.id)} className="text-red-500 p-2 hover:bg-red-50 rounded"><Trash2 size={18} /></button>
                    </div>
                ))}
            </div>
            <div>
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                    <h3 className="font-bold mb-4 flex items-center gap-2"><Plus size={18} /> Add Department</h3>
                    <form onSubmit={handleAdd} className="space-y-3">
                        <input className="w-full p-2 border rounded-lg" placeholder="Department Name" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} required />
                        <input className="w-full p-2 border rounded-lg" placeholder="Code (e.g. CSE)" value={formData.code} onChange={e => setFormData({ ...formData, code: e.target.value })} required />
                        <textarea className="w-full p-2 border rounded-lg" placeholder="Description" value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} />
                        <button type="submit" className="w-full bg-slate-900 text-white p-2 rounded-lg font-bold">Add Department</button>
                    </form>
                </div>
            </div>
        </div>
    );
};

const CourseManager = () => {
    const [courses, setCourses] = useState<any[]>([]);
    const [departments, setDepartments] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [formData, setFormData] = useState({ name: '', code: '', department_id: '', duration_years: 4 });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        const { data: depts } = await supabase.from('departments').select('*');
        const { data: crs } = await supabase.from('courses').select('*, departments(name)');
        setDepartments(depts || []);
        setCourses(crs || []);
        setLoading(false);
    };

    const handleAdd = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const { error } = await supabase.from('courses').insert([formData]);
            if (error) throw error;
            alert('Course added!');
            setFormData({ name: '', code: '', department_id: '', duration_years: 4 });
            fetchData();
        } catch (err: any) { alert('Error: ' + err.message); }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Delete this course?')) return;
        try {
            const { error } = await supabase.from('courses').delete().eq('id', id);
            if (error) throw error;
            fetchData();
        } catch (err: any) { alert('Error: ' + err.message); }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
                {loading ? <Loader2 className="animate-spin" /> : courses.map(course => (
                    <div key={course.id} className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex justify-between items-center">
                        <div>
                            <h3 className="font-bold text-slate-800">{course.name} <span className="text-xs bg-slate-100 px-2 py-1 rounded ml-2">{course.code}</span></h3>
                            <p className="text-sm text-slate-500">{course.departments?.name} • {course.duration_years} Years</p>
                        </div>
                        <button onClick={() => handleDelete(course.id)} className="text-red-500 p-2 hover:bg-red-50 rounded"><Trash2 size={18} /></button>
                    </div>
                ))}
            </div>
            <div>
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                    <h3 className="font-bold mb-4 flex items-center gap-2"><Plus size={18} /> Add Course</h3>
                    <form onSubmit={handleAdd} className="space-y-3">
                        <select className="w-full p-2 border rounded-lg" value={formData.department_id} onChange={e => setFormData({ ...formData, department_id: e.target.value })} required>
                            <option value="">Select Department</option>
                            {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                        </select>
                        <input className="w-full p-2 border rounded-lg" placeholder="Course Name" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} required />
                        <input className="w-full p-2 border rounded-lg" placeholder="Code (e.g. BT-CSE)" value={formData.code} onChange={e => setFormData({ ...formData, code: e.target.value })} required />
                        <input type="number" className="w-full p-2 border rounded-lg" placeholder="Duration (Years)" value={formData.duration_years} onChange={e => setFormData({ ...formData, duration_years: parseInt(e.target.value) })} required />
                        <button type="submit" className="w-full bg-slate-900 text-white p-2 rounded-lg font-bold">Add Course</button>
                    </form>
                </div>
            </div>
        </div>
    );
};

const GeneralSettingsManager = () => {
    const [settings, setSettings] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => { fetchSettings(); }, []);

    const fetchSettings = async () => {
        const { data } = await supabase.from('academic_settings').select('*');
        setSettings(data || []);
        setLoading(false);
    };

    const handleUpdate = async (key: string, value: string) => {
        await supabase.from('academic_settings').upsert({ key, value });
        fetchSettings();
    };

    return (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 max-w-2xl">
            <h3 className="font-bold mb-6">Academic Configuration</h3>
            <div className="space-y-4">
                {loading ? <Loader2 className="animate-spin" /> : (
                    <>
                        <div className="grid grid-cols-2 items-center gap-4">
                            <label className="font-semibold text-slate-600">Current Academic Year</label>
                            <input
                                className="p-2 border rounded-lg"
                                defaultValue={settings.find(s => s.key === 'current_academic_year')?.value}
                                onBlur={(e) => handleUpdate('current_academic_year', e.target.value)}
                            />
                        </div>
                        <div className="grid grid-cols-2 items-center gap-4">
                            <label className="font-semibold text-slate-600">Admission Status</label>
                            <select
                                className="p-2 border rounded-lg"
                                value={settings.find(s => s.key === 'admission_status')?.value || 'CLOSED'}
                                onChange={(e) => handleUpdate('admission_status', e.target.value)}
                            >
                                <option value="OPEN">Open</option>
                                <option value="CLOSED">Closed</option>
                            </select>
                        </div>
                        <div className="border-t pt-4 mt-4">
                            <h4 className="font-bold text-slate-800 mb-3 flex items-center gap-2"><CreditCard size={18} /> Payment Gateway</h4>
                            <div className="grid grid-cols-2 items-center gap-4">
                                <label className="font-semibold text-slate-600">Razorpay Key ID</label>
                                <input
                                    className="p-2 border rounded-lg font-mono text-sm"
                                    placeholder="rzp_test_..."
                                    defaultValue={settings.find(s => s.key === 'razorpay_key_id')?.value}
                                    onBlur={(e) => handleUpdate('razorpay_key_id', e.target.value)}
                                />
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};
