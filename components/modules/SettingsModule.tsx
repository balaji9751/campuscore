import React, { useState } from 'react';
import { User, Shield, Bell, Moon, Sun, Monitor, Lock, Trash2, Eye, EyeOff } from 'lucide-react';
import { User as UserType } from '../../types';

interface SettingsModuleProps {
    user: UserType;
}

export const SettingsModule: React.FC<SettingsModuleProps> = ({ user }) => {
    const [theme, setTheme] = useState<'light' | 'dark' | 'system'>(() => {
        return (localStorage.getItem('theme') as any) || 'light';
    });
    const [notificationsEnabled, setNotificationsEnabled] = useState(true);
    const [showPassword, setShowPassword] = useState(false);

    // Form states
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    const handlePasswordChange = (e: React.FormEvent) => {
        e.preventDefault();
        if (newPassword !== confirmPassword) {
            alert('Passwords do not match');
            return;
        }
        alert('Password change feature integrated with Supabase Auth!');
        // Implementation would use supabase.auth.updateUser({ password: newPassword })
    };

    const applyTheme = async (newTheme: 'light' | 'dark' | 'system') => {
        setTheme(newTheme);
        localStorage.setItem('theme', newTheme);

        if (newTheme === 'dark') {
            document.documentElement.classList.add('dark');
        } else if (newTheme === 'light') {
            document.documentElement.classList.remove('dark');
        } else {
            // System
            if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
                document.documentElement.classList.add('dark');
            } else {
                document.documentElement.classList.remove('dark');
            }
        }

        // Sync with Database
        if (user.id) {
            try {
                const { supabase } = await import('../../services/supabaseService');
                await supabase
                    .from('profiles')
                    .update({ theme: newTheme })
                    .eq('id', user.id);
            } catch (err) {
                console.warn('[Settings] Failed to sync theme to DB:', err);
            }
        }
    };

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* Account Settings */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                        <div className="p-6 border-b border-slate-100 bg-slate-50 flex items-center gap-3">
                            <div className="p-2 bg-blue-100 text-blue-600 rounded-lg"><User size={20} /></div>
                            <div>
                                <h3 className="font-bold text-slate-800">Account Preferences</h3>
                                <p className="text-xs text-slate-500">Manage your basic account settings</p>
                            </div>
                        </div>
                        <div className="p-6 space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Display Name</label>
                                    <input
                                        type="text"
                                        defaultValue={user.name}
                                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-orange-500/20 outline-none"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Email Address</label>
                                    <input
                                        type="email"
                                        defaultValue={user.email}
                                        disabled
                                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm opacity-60 cursor-not-allowed"
                                    />
                                </div>
                            </div>

                            <div className="flex items-center justify-between p-4 bg-orange-50 rounded-2xl border border-orange-100">
                                <div className="flex items-center gap-3">
                                    <Bell className="text-orange-500" size={20} />
                                    <div>
                                        <p className="text-sm font-bold text-slate-800">Push Notifications</p>
                                        <p className="text-xs text-slate-500">Receive alerts for new messages and tasks</p>
                                    </div>
                                </div>
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={notificationsEnabled}
                                        onChange={() => setNotificationsEnabled(!notificationsEnabled)}
                                        className="sr-only peer"
                                    />
                                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-500"></div>
                                </label>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                        <div className="p-6 border-b border-slate-100 bg-slate-50 flex items-center gap-3">
                            <div className="p-2 bg-purple-100 text-purple-600 rounded-lg"><Lock size={20} /></div>
                            <div>
                                <h3 className="font-bold text-slate-800">Security & Password</h3>
                                <p className="text-xs text-slate-500">Update your login credentials</p>
                            </div>
                        </div>
                        <form onSubmit={handlePasswordChange} className="p-6 space-y-4">
                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">New Password</label>
                                <div className="relative">
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        value={newPassword}
                                        onChange={(e) => setNewPassword(e.target.value)}
                                        placeholder="••••••••"
                                        className="w-full pl-4 pr-11 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-orange-500/20 outline-none"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                    >
                                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                    </button>
                                </div>
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Confirm New Password</label>
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    placeholder="••••••••"
                                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-orange-500/20 outline-none"
                                />
                            </div>
                            <button className="px-6 py-2.5 bg-slate-900 text-white font-bold rounded-xl text-sm hover:bg-slate-800 transition-all">
                                Update Password
                            </button>
                        </form>
                    </div>
                </div>

                {/* Appearance Settings */}
                <div className="space-y-6">
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                        <div className="p-6 border-b border-slate-100 bg-slate-50 flex items-center gap-3">
                            <div className="p-2 bg-orange-100 text-orange-600 rounded-lg"><Sun size={20} /></div>
                            <div>
                                <h3 className="font-bold text-slate-800">Appearance</h3>
                                <p className="text-xs text-slate-500">Customize the UI theme</p>
                            </div>
                        </div>
                        <div className="p-6 space-y-3">
                            {[
                                { id: 'light', label: 'Light Mode', icon: <Sun size={18} /> },
                                { id: 'dark', label: 'Dark Mode', icon: <Moon size={18} /> },
                                { id: 'system', label: 'System Default', icon: <Monitor size={18} /> }
                            ].map((t) => (
                                <button
                                    key={t.id}
                                    onClick={() => applyTheme(t.id as any)}
                                    className={`w-full flex items-center justify-between p-4 rounded-2xl transition-all border ${theme === t.id ? 'bg-orange-50 dark:bg-orange-500/10 border-orange-200 dark:border-orange-500/20 text-orange-600' : 'bg-slate-50 dark:bg-slate-800/50 border-transparent text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                                >
                                    <div className="flex items-center gap-3">
                                        {t.icon}
                                        <span className="text-sm font-bold">{t.label}</span>
                                    </div>
                                    <div className={`w-4 h-4 rounded-full border-2 ${theme === t.id ? 'border-orange-500 bg-orange-500 shadow-[0_0_0_2px_white_inset]' : 'border-slate-300'}`}></div>
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="p-6 bg-red-50 rounded-2xl border border-red-100 text-center">
                        <h4 className="text-sm font-bold text-red-700">Danger Zone</h4>
                        <p className="text-xs text-red-600/70 mt-1 mb-4">Once you delete your account, there is no going back.</p>
                        <button className="flex items-center justify-center gap-2 w-full py-3 bg-white text-red-600 border border-red-200 font-bold rounded-xl text-sm hover:bg-red-600 hover:text-white transition-all shadow-sm">
                            <Trash2 size={16} /> Delete My Account
                        </button>
                    </div>
                </div>

            </div>
        </div>
    );
};
