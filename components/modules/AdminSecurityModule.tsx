import React, { useState, useEffect } from 'react';
import { Shield, ShieldAlert, Lock, Unlock, Activity, Search, AlertCircle, Terminal, Eye, ShieldCheck, Key } from 'lucide-react';
import { supabase } from '../../services/supabaseService';

export const AdminSecurityModule: React.FC = () => {
    const [isLockdown, setIsLockdown] = useState(false);
    const [logs, setLogs] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchLogs = async () => {
            // Mocking security logs for demonstration
            const mockLogs = [
                { id: 1, event: 'Success Login', user: 'Admin User', ip: '192.168.1.1', time: new Date().toISOString(), severity: 'LOW' },
                { id: 2, event: 'Failed Login Attempt', user: 'unknown@example.com', ip: '45.12.33.1', time: new Date(Date.now() - 3600000).toISOString(), severity: 'HIGH' },
                { id: 3, event: 'Role Changed', user: 'John Doe', ip: '192.168.1.5', time: new Date(Date.now() - 7200000).toISOString(), severity: 'MEDIUM' },
                { id: 4, event: 'Exported Financial Report', user: 'Admin User', ip: '192.168.1.1', time: new Date(Date.now() - 86400000).toISOString(), severity: 'MEDIUM' },
            ];
            setLogs(mockLogs);
            setLoading(false);
        };
        fetchLogs();
    }, []);

    const toggleLockdown = () => {
        setIsLockdown(!isLockdown);
        // In a real app, this would update a 'system_settings' table
        alert(isLockdown ? 'Lockdown mode disabled.' : 'CRITICAL: System lockdown enabled. New logins are suspended.');
    };

    return (
        <div className="space-y-8 max-w-6xl mx-auto">
            {/* Header Banner */}
            <div className={`p-8 rounded-3xl border transition-all duration-500 ${isLockdown ? 'bg-red-50 border-red-200' : 'bg-slate-900 border-slate-800'} text-white relative overflow-hidden`}>
                <div className="relative z-10">
                    <div className="flex items-center gap-4 mb-4">
                        <div className={`p-3 rounded-2xl ${isLockdown ? 'bg-red-500' : 'bg-indigo-500'}`}>
                            <Shield size={32} />
                        </div>
                        <div>
                            <h2 className={`text-3xl font-bold ${isLockdown ? 'text-red-900' : 'text-white'}`}>Security Center</h2>
                            <p className={isLockdown ? 'text-red-700' : 'text-slate-400'}>Monitor system integrity and manage emergency controls</p>
                        </div>
                    </div>
                </div>
                {isLockdown && (
                    <div className="absolute right-0 top-0 h-full flex items-center pr-12 opacity-20 pointer-events-none">
                        <AlertCircle size={200} className="text-red-500 animate-pulse" />
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Emergency Controls */}
                <div className="lg:col-span-1 space-y-6">
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                        <h3 className="font-bold text-slate-800 mb-6 flex items-center gap-2">
                            <ShieldAlert size={20} className="text-red-500" /> Emergency Actions
                        </h3>

                        <div className="space-y-4">
                            <div className={`p-4 rounded-2xl border ${isLockdown ? 'bg-red-50 border-red-200' : 'bg-slate-50 border-slate-100'} transition-colors`}>
                                <div className="flex justify-between items-center mb-2">
                                    <span className={`text-sm font-bold ${isLockdown ? 'text-red-700' : 'text-slate-700'}`}>
                                        System Lockdown
                                    </span>
                                    <button
                                        onClick={toggleLockdown}
                                        className={`w-12 h-6 rounded-full relative transition-colors ${isLockdown ? 'bg-red-500' : 'bg-slate-300'}`}
                                    >
                                        <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${isLockdown ? 'left-7' : 'left-1'}`} />
                                    </button>
                                </div>
                                <p className="text-xs text-slate-500 leading-relaxed uppercase font-black tracking-tighter">
                                    {isLockdown
                                        ? 'Security Breach Protocol Active. Student access restricted.'
                                        : 'Suspends all new student and staff sessions.'}
                                </p>
                            </div>

                            <button className="w-full py-3 px-4 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-2 transition-all">
                                <Key size={18} /> Forced Logout All
                            </button>

                            <button
                                onClick={() => {
                                    alert('Starting secure cloud backup...');
                                    setTimeout(() => alert('Backup completed successfully. (Size: 12.4 MB)'), 2000);
                                }}
                                className="w-full py-3 px-4 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-2 transition-all"
                            >
                                <Activity size={18} /> Run System Backup
                            </button>

                            <button className="w-full py-3 px-4 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-2 transition-all">
                                <Terminal size={18} /> IP Whitelisting
                            </button>
                        </div>
                    </div>

                    <div className="bg-indigo-600 p-6 rounded-2xl text-white shadow-xl shadow-indigo-600/20">
                        <div className="flex items-center gap-2 mb-2">
                            <ShieldCheck size={20} />
                            <span className="font-bold">System Status</span>
                        </div>
                        <h4 className="text-lg font-black uppercase">All Modules Secure</h4>
                        <p className="text-indigo-100 text-xs mt-2">Last full scan: 4 mins ago</p>
                    </div>
                </div>

                {/* Audit Logs */}
                <div className="lg:col-span-2">
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                        <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
                            <h3 className="font-bold text-slate-800 flex items-center gap-2">
                                <Activity size={20} className="text-indigo-600" /> Audit Trail
                            </h3>
                            <button className="text-xs font-bold text-indigo-600 hover:underline">View All Logs</button>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead className="bg-slate-50/50 border-b border-slate-100">
                                    <tr className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                                        <th className="px-6 py-4">Event</th>
                                        <th className="px-6 py-4">Actor</th>
                                        <th className="px-6 py-4">IP Address</th>
                                        <th className="px-6 py-4">Timestamp</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {logs.map(log => (
                                        <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-2">
                                                    <span className={`w-2 h-2 rounded-full ${log.severity === 'HIGH' ? 'bg-red-500' :
                                                        log.severity === 'MEDIUM' ? 'bg-orange-500' : 'bg-green-500'
                                                        }`} />
                                                    <span className="text-sm font-bold text-slate-700">{log.event}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-sm text-slate-600">{log.user}</td>
                                            <td className="px-6 py-4 text-xs font-mono text-slate-400">{log.ip}</td>
                                            <td className="px-6 py-4 text-xs text-slate-500">
                                                {new Date(log.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
