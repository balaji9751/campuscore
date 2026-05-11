import React from 'react';
import { User } from '../types';
import { DriverDashboard } from './modules/DriverDashboard';
import { LogOut, Bus } from 'lucide-react';
import { signOut } from '../services/supabaseService';

interface DriverAppProps {
    user: User;
    onLogout: () => void;
}

export const DriverApp: React.FC<DriverAppProps> = ({ user, onLogout }) => {

    const handleLogout = async () => {
        await signOut();
        onLogout();
    };

    return (
        <div className="min-h-screen bg-slate-100 flex flex-col">
            {/* Simple Header */}
            <header className="bg-slate-900 text-white p-4 flex items-center justify-between shadow-lg">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-orange-500 rounded-xl flex items-center justify-center">
                        <Bus size={24} />
                    </div>
                    <div>
                        <p className="font-bold text-lg">Campus-ERP Transport</p>
                        <p className="text-xs text-slate-400">Hello, {user.name}</p>
                    </div>
                </div>
                <button
                    onClick={handleLogout}
                    className="flex items-center gap-2 bg-red-500/20 hover:bg-red-500/40 text-red-400 px-4 py-2 rounded-lg text-sm font-bold transition-colors"
                >
                    <LogOut size={18} /> Logout
                </button>
            </header>

            {/* Main Content - Only Driver Dashboard */}
            <main className="flex-1 p-4 md:p-8">
                <DriverDashboard />
            </main>

            {/* Footer */}
            <footer className="bg-slate-900 text-slate-500 text-center py-3 text-xs">
                Campus-ERP Transport System &copy; {new Date().getFullYear()}
            </footer>
        </div>
    );
};
