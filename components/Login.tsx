import React, { useState } from 'react';
import { UserRole, User } from '../types';
import { Shield, GraduationCap, Users, Eye, EyeOff, Lock, Mail, Loader2, AlertCircle, Truck, ArrowRight } from 'lucide-react';
import { supabase, signIn } from '../services/supabaseService';

interface LoginProps {
  onLogin: (user: User) => void;
}

const roles = [UserRole.ADMIN, UserRole.STAFF, UserRole.STUDENT, UserRole.DRIVER] as const;

export const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [activeTab, setActiveTab] = useState<UserRole>(UserRole.STUDENT);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const getRoleIcon = (role: UserRole) => {
    switch (role) {
      case UserRole.ADMIN: return <Shield size={20} />;
      case UserRole.STAFF: return <Users size={20} />;
      case UserRole.STUDENT: return <GraduationCap size={20} />;
      case UserRole.DRIVER: return <Truck size={20} />;
    }
  };

  const roleAccent = (role: UserRole) => {
    switch (role) {
      case UserRole.ADMIN: return "border-red-300 focus:ring-red-500";
      case UserRole.STAFF: return "border-blue-300 focus:ring-blue-500";
      case UserRole.STUDENT: return "border-orange-300 focus:ring-orange-500";
      case UserRole.DRIVER: return "border-green-300 focus:ring-green-500";
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      let loginEmail = email;

      // Handle Staff ID login
      if (activeTab === UserRole.STAFF && !email.includes('@')) {
        const { data: foundEmail, error: rpcError } = await supabase
          .rpc('get_staff_email_by_id', { p_employee_id: email.trim() });

        if (rpcError || !foundEmail) {
          throw new Error('Invalid Staff ID. Could not find associated account.');
        }

        loginEmail = foundEmail;
      }

      // Handle Student Roll Number login
      if (activeTab === UserRole.STUDENT && !email.includes('@')) {
        const { data: foundEmail, error: rpcError } = await supabase
          .rpc('get_student_email_by_roll_no', { p_roll_no: email.trim() });

        if (rpcError || !foundEmail) {
          throw new Error('Invalid Roll Number. Could not find associated account.');
        }

        loginEmail = foundEmail;
      }

      const { user: authUser } = await signIn(loginEmail, password);

      if (!authUser) {
        throw new Error('Login failed. Please check your credentials.');
      }

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .single();

      if (profileError || !profile) {
        throw new Error('Failed to load user profile.');
      }

      if (activeTab !== UserRole.ADMIN && profile.role !== activeTab) {
        throw new Error(`This account is registered as ${profile.role}. Please select the correct role.`);
      }

      let extendedData = {};
      if (profile.role === UserRole.STUDENT) {
        const { data: studentData } = await supabase.from('students').select('*').eq('profile_id', profile.id).single();
        if (studentData) extendedData = { ...studentData, idCardUrl: studentData.id_card_url };
      } else if (profile.role === UserRole.STAFF) {
        const { data: staffData } = await supabase.from('staff').select('*').eq('profile_id', profile.id).single();
        if (staffData) extendedData = { ...staffData, idCardUrl: staffData.id_card_url };
      }

      const user: User = {
        ...extendedData,
        id: profile.id,
        name: profile.name,
        email: profile.email,
        role: profile.role as UserRole,
        phone: profile.phone,
        avatar: profile.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.name)}&background=random`,
      };

      onLogin(user);
    } catch (err: any) {
      console.error('Login error:', err);
      setError(err.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-orange-50 selection:bg-orange-500 selection:text-white">
      <div className="w-full max-w-md rounded-2xl shadow-xl p-6 sm:p-8 md:p-10 bg-white animate-in fade-in zoom-in-95 duration-700">

        {/* Header */}
        <div className="text-center mb-8">
          <div className={`mx-auto w-14 h-14 flex items-center justify-center rounded-2xl mb-3 shadow-lg ${activeTab === UserRole.ADMIN ? 'bg-red-600 shadow-red-200' : activeTab === UserRole.STAFF ? 'bg-blue-600 shadow-blue-200' : activeTab === UserRole.DRIVER ? 'bg-green-600 shadow-green-200' : 'bg-orange-600 shadow-orange-200'} text-white transition-all duration-300`}>
            {getRoleIcon(activeTab)}
          </div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">Campus <span className="text-orange-600">ERP</span></h1>
          <p className="text-sm text-slate-500 mt-1 font-medium">Secure academic portal</p>
        </div>

        {/* Role Switch */}
        <div className="grid grid-cols-4 gap-2 mb-8">
          {roles.map(role => (
            <button
              key={role}
              onClick={() => {
                setActiveTab(role);
                setError(null);
                if (role === UserRole.DRIVER) {
                  setEmail('driver@campus.com');
                  setPassword('Driver@123');
                } else {
                  setEmail('');
                  setPassword('');
                }
              }}
              className={`py-2.5 rounded-xl text-xs font-black transition-all duration-300 uppercase tracking-wider ${activeTab === role
                ? (role === UserRole.ADMIN ? 'bg-red-600 text-white shadow-md shadow-red-200'
                  : role === UserRole.STAFF ? 'bg-blue-600 text-white shadow-md shadow-blue-200'
                    : role === UserRole.DRIVER ? 'bg-green-600 text-white shadow-md shadow-green-200'
                      : 'bg-orange-600 text-white shadow-md shadow-orange-200')
                : "bg-slate-50 text-slate-400 hover:bg-slate-100"
                }`}
            >
              {role}
            </button>
          ))}
        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 flex items-center gap-3 bg-red-50 border border-red-100 text-red-600 p-4 rounded-xl text-sm animate-in slide-in-from-top-2 duration-300">
            <AlertCircle size={18} className="shrink-0" />
            <p className="font-bold leading-tight">{error}</p>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleLogin} className="space-y-6" autoComplete="off">
          <div>
            <label className="block text-[11px] font-black text-slate-500 uppercase tracking-widest mb-1.5 ml-1">Identity Access</label>
            <div className="relative group">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-orange-500 transition-colors">
                <Mail size={18} />
              </div>
              <input
                aria-label="Email or User ID"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className={`w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl outline-none transition-all duration-300 focus:ring-4 focus:ring-orange-500/10 focus:bg-white focus:border-orange-500 text-slate-700 font-bold placeholder:text-slate-300`}
                placeholder={activeTab === UserRole.STAFF ? 'Enter Staff ID' : activeTab === UserRole.STUDENT ? 'Enter Roll Number' : 'Admin Account'}
                required
                autoComplete="off"
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5 ml-1">
              <label className="block text-[11px] font-black text-slate-500 uppercase tracking-widest">Secret Key</label>
              <button type="button" className="text-[10px] font-black text-orange-600 hover:text-orange-700 transition-colors uppercase">Forgot?</button>
            </div>
            <div className="relative group">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-orange-500 transition-colors">
                <Lock size={18} />
              </div>
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={e => setPassword(e.target.value)}
                className={`w-full pl-12 pr-12 py-3.5 bg-slate-50 border border-slate-200 rounded-xl outline-none transition-all duration-300 focus:ring-4 focus:ring-orange-500/10 focus:bg-white focus:border-orange-500 text-slate-700 font-bold placeholder:text-slate-300`}
                placeholder="••••••••••••"
                required
                autoComplete="off"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-orange-500 transition-colors"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`w-full py-4 rounded-xl font-black transition-all duration-300 flex items-center justify-center gap-2 text-white shadow-lg active:scale-[0.98] ${activeTab === UserRole.ADMIN ? 'bg-red-600 hover:bg-red-700 shadow-red-200' : activeTab === UserRole.STAFF ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-200' : activeTab === UserRole.DRIVER ? 'bg-green-600 hover:bg-green-700 shadow-green-200' : 'bg-orange-600 hover:bg-orange-700 shadow-orange-200'} leading-none`}
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : (
              <>
                <span className="uppercase tracking-[0.2em] text-[13px]">Authorize Access</span>
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        <div className="mt-10 pt-6 border-t border-slate-100">
          <p className="text-center text-[10px] font-black text-slate-300 uppercase tracking-widest">© 2026 Campus ERP • Secure Entry</p>
        </div>
      </div>
    </div>
  );
};