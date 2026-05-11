import React, { useState, useEffect } from 'react';
import { Building, Calendar, Save, Plus, Trash2, GraduationCap, Clock, CheckCircle } from 'lucide-react';

export const AdminSettingsModule: React.FC = () => {
    const [activeTab, setActiveTab] = useState<'profile' | 'departments' | 'calendar'>('profile');

    return (
        <div className="space-y-6">
            <div className="bg-white rounded-2xl p-2 border border-slate-200 shadow-sm w-fit">
                <div className="flex gap-2">
                    {[
                        { id: 'profile', icon: Building, label: 'Institution Profile' },
                        { id: 'departments', icon: GraduationCap, label: 'Departments & Courses' },
                        { id: 'calendar', icon: Calendar, label: 'Academic Calendar' }
                    ].map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id as any)}
                            className={`px-4 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 ${activeTab === tab.id ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-500 hover:bg-slate-50'}`}
                        >
                            <tab.icon size={18} /> {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                {activeTab === 'profile' && <InstitutionProfile />}
                {activeTab === 'departments' && <DepartmentManager />}
                {activeTab === 'calendar' && <AcademicCalendar />}
            </div>
        </div>
    );
};

const InstitutionProfile = () => {
    const [profile, setProfile] = useState({
        name: 'EduNex University',
        address: '123 Academic Avenue, Knowledge City',
        email: 'admin@edunex.edu',
        phone: '+1 (555) 123-4567',
        website: 'www.edunex.edu'
    });

    useEffect(() => {
        const saved = localStorage.getItem('edunex_profile');
        if (saved) setProfile(JSON.parse(saved));
    }, []);

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        localStorage.setItem('edunex_profile', JSON.stringify(profile));
        alert('Institution profile updated successfully!');
    };

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200">
            <div className="p-6 border-b border-slate-100 bg-slate-50/50">
                <h3 className="font-bold text-slate-800 flex items-center gap-2">
                    <Building size={20} className="text-indigo-600" /> General Information
                </h3>
            </div>
            <form onSubmit={handleSave} className="p-8 max-w-3xl">
                <div className="space-y-6">
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Institution Name</label>
                        <input
                            type="text"
                            value={profile.name}
                            onChange={e => setProfile({ ...profile, name: e.target.value })}
                            className="w-full px-4 py-3 border border-slate-200 rounded-xl font-bold text-lg text-slate-900 focus:border-indigo-500 outline-none"
                        />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Official Email</label>
                            <input
                                type="email"
                                value={profile.email}
                                onChange={e => setProfile({ ...profile, email: e.target.value })}
                                className="w-full px-4 py-3 border border-slate-200 rounded-xl font-medium focus:border-indigo-500 outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Contact Number</label>
                            <input
                                type="text"
                                value={profile.phone}
                                onChange={e => setProfile({ ...profile, phone: e.target.value })}
                                className="w-full px-4 py-3 border border-slate-200 rounded-xl font-medium focus:border-indigo-500 outline-none"
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Address</label>
                        <textarea
                            value={profile.address}
                            onChange={e => setProfile({ ...profile, address: e.target.value })}
                            rows={3}
                            className="w-full px-4 py-3 border border-slate-200 rounded-xl font-medium focus:border-indigo-500 outline-none resize-none"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Website URL</label>
                        <input
                            type="text"
                            value={profile.website}
                            onChange={e => setProfile({ ...profile, website: e.target.value })}
                            className="w-full px-4 py-3 border border-slate-200 rounded-xl font-medium focus:border-indigo-500 outline-none"
                        />
                    </div>
                    <div className="pt-4">
                        <button
                            type="submit"
                            className="px-8 py-3 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-all flex items-center gap-2 shadow-lg shadow-indigo-600/20"
                        >
                            <Save size={18} /> Save Changes
                        </button>
                    </div>
                </div>
            </form>
        </div>
    );
};

const DepartmentManager = () => {
    // Mock data management using LocalStorage for persistence in this demo
    const [departments, setDepartments] = useState<string[]>(['Computer Science', 'Mechanical Engineering', 'Business Administration', 'Civil Engineering']);
    const [newDept, setNewDept] = useState('');

    useEffect(() => {
        const saved = localStorage.getItem('edunex_depts');
        if (saved) setDepartments(JSON.parse(saved));
    }, []);

    const addDept = () => {
        if (!newDept || departments.includes(newDept)) return;
        const updated = [...departments, newDept];
        setDepartments(updated);
        localStorage.setItem('edunex_depts', JSON.stringify(updated));
        setNewDept('');
    };

    const removeDept = (dept: string) => {
        if (confirm(`Are you sure you want to remove ${dept}?`)) {
            const updated = departments.filter(d => d !== dept);
            setDepartments(updated);
            localStorage.setItem('edunex_depts', JSON.stringify(updated));
        }
    };

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200">
            <div className="p-6 border-b border-slate-100 bg-slate-50/50">
                <h3 className="font-bold text-slate-800 flex items-center gap-2">
                    <GraduationCap size={20} className="text-emerald-600" /> Departments & Courses
                </h3>
            </div>
            <div className="p-8 max-w-3xl">
                <div className="flex gap-4 mb-6">
                    <input
                        type="text"
                        value={newDept}
                        onChange={e => setNewDept(e.target.value)}
                        placeholder="Enter new department name..."
                        className="flex-1 px-4 py-3 border border-slate-200 rounded-xl font-medium focus:border-emerald-500 outline-none"
                    />
                    <button
                        onClick={addDept}
                        className="px-6 py-3 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 transition-all flex items-center gap-2"
                    >
                        <Plus size={18} /> Add
                    </button>
                </div>

                <div className="space-y-3">
                    {departments.map((dept, idx) => (
                        <div key={idx} className="flex justify-between items-center p-4 border border-slate-100 rounded-xl hover:bg-slate-50 group transition-all">
                            <span className="font-bold text-slate-700">{dept}</span>
                            <button
                                onClick={() => removeDept(dept)}
                                className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                            >
                                <Trash2 size={18} />
                            </button>
                        </div>
                    ))}
                    {departments.length === 0 && <p className="text-slate-400 italic text-center py-4">No departments added yet.</p>}
                </div>
            </div>
        </div>
    );
};

const AcademicCalendar = () => {
    // Mock event management
    const [events, setEvents] = useState([
        { id: 1, title: 'Semester Starts', date: '2025-01-15' },
        { id: 2, title: 'Mid-term Exams', date: '2025-03-10' }
    ]);
    const [newEvent, setNewEvent] = useState({ title: '', date: '' });

    const addEvent = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newEvent.title || !newEvent.date) return;
        setEvents([...events, { id: Date.now(), ...newEvent }]);
        setNewEvent({ title: '', date: '' });
    };

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200">
                <div className="p-6 border-b border-slate-100 bg-slate-50/50">
                    <h3 className="font-bold text-slate-800 flex items-center gap-2">
                        <Calendar size={20} className="text-orange-600" /> Upcoming Events
                    </h3>
                </div>
                <div className="p-6 space-y-4">
                    {events.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()).map(evt => (
                        <div key={evt.id} className="flex items-center gap-4 p-4 border border-slate-100 rounded-xl">
                            <div className="w-12 h-12 bg-orange-50 rounded-lg flex flex-col items-center justify-center text-orange-600">
                                <span className="text-xs font-bold uppercase">{new Date(evt.date).toLocaleString('default', { month: 'short' })}</span>
                                <span className="text-lg font-black">{new Date(evt.date).getDate()}</span>
                            </div>
                            <div>
                                <h4 className="font-bold text-slate-800">{evt.title}</h4>
                                <p className="text-xs text-slate-500 flex items-center gap-1">
                                    <Clock size={12} /> All Day
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 h-fit">
                <div className="p-6 border-b border-slate-100 bg-slate-50/50">
                    <h3 className="font-bold text-slate-800 flex items-center gap-2">
                        <Plus size={20} className="text-slate-400" /> Add Event
                    </h3>
                </div>
                <form onSubmit={addEvent} className="p-6 space-y-4">
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Event Title</label>
                        <input
                            type="text"
                            value={newEvent.title}
                            onChange={e => setNewEvent({ ...newEvent, title: e.target.value })}
                            className="w-full px-4 py-3 border border-slate-200 rounded-xl font-bold text-slate-900 outline-none focus:border-orange-500"
                            placeholder="e.g. Sports Day"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Date</label>
                        <input
                            type="date"
                            value={newEvent.date}
                            onChange={e => setNewEvent({ ...newEvent, date: e.target.value })}
                            className="w-full px-4 py-3 border border-slate-200 rounded-xl font-medium text-slate-900 outline-none focus:border-orange-500"
                        />
                    </div>
                    <button
                        type="submit"
                        className="w-full py-3 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all flex items-center justify-center gap-2"
                    >
                        <Plus size={18} /> Add to Calendar
                    </button>
                </form>
            </div>
        </div>
    );
};
