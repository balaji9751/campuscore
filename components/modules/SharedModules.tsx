import React, { useState, useRef, useEffect } from 'react';
import { supabase } from '../../services/supabaseService';
import {
    Camera, Edit2, X, Loader2, Save, User as UserIcon, Mail, Phone, BadgeCheck,
    Upload, Image as ImageIcon, QrCode, CheckCircle, Clock, ScanLine, BookOpen,
    XCircle, Calendar, ShieldCheck, UserCheck, Briefcase, GraduationCap, Building2, CalendarDays,
    AlertCircle, Download
} from 'lucide-react';
import { AttendanceRecord, User, UserRole } from '../../types';
import jsQR from 'jsqr';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// --- PROFILE MODULE ---
interface ProfileModuleProps {
    user: User;
    onUpdate: (updatedUser: User) => void;
}

export const ProfileModule: React.FC<ProfileModuleProps> = ({ user, onUpdate }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [loading, setLoading] = useState(false);

    // Form State
    const [formData, setFormData] = useState({
        name: user.name,
        email: user.email,
        phone: user.phone || '',
        id: user.id,
        avatar: user.avatar || '',
        idCardUrl: user.idCardUrl || '',
        department: user.department || '',
        branch: user.branch || '',
        batch: user.batch || '', // Year/Batch
        roll_number: user.role === UserRole.STAFF ? (user.employee_id || user.id) : (user.roll_number || user.id),
        college_name: user.college_name || 'Campus College of Engineering',
        college_code: user.college_code || 'ENX-001',
        qualification: user.qualification || '',
        gender: user.gender || '',
        dob: user.dob || '',
        address: user.address || '',
    });

    // Validates that formData stays in sync with user prop (crucial for async fetching)
    useEffect(() => {
        setFormData(prev => ({
            ...prev,
            name: user.name,
            email: user.email,
            phone: user.phone || '',
            id: user.id,
            avatar: user.avatar || '',
            idCardUrl: user.idCardUrl || '',
            department: user.department || '',
            branch: user.branch || '',
            batch: user.batch || '',
            roll_number: user.role === UserRole.STAFF ? (user.employee_id || user.id) : (user.roll_number || user.id),
            college_name: user.college_name || 'Campus College of Engineering',
            college_code: user.college_code || 'ENX-001',
            qualification: user.qualification || '',
            gender: user.gender || '',
            dob: user.dob || '',
            address: user.address || '',
        }));
    }, [user]);

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, field: 'avatar' | 'idCardUrl') => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];

            // Show preview immediately
            const previewUrl = URL.createObjectURL(file);
            setFormData(prev => ({ ...prev, [field]: previewUrl }));

            try {
                setLoading(true);
                const fileExt = file.name.split('.').pop();
                const fileName = `${user.id}/${field}-${Date.now()}.${fileExt}`;
                const bucketName = field === 'avatar' ? 'avatars' : 'id-cards';

                // Upload to Supabase
                const { data, error } = await supabase.storage
                    .from(bucketName)
                    .upload(fileName, file, { upsert: true });

                if (error) throw error;

                // Get Public URL
                const { data: { publicUrl } } = supabase.storage
                    .from(bucketName)
                    .getPublicUrl(fileName);

                console.log(`Uploaded ${field} to:`, publicUrl);

                // Update form data with real URL
                setFormData(prev => ({ ...prev, [field]: publicUrl }));

            } catch (err: any) {
                console.error("Upload failed:", err);
                alert(`Upload failed: ${err.message}. Make sure the '${field === 'avatar' ? 'avatars' : 'id-cards'}' storage bucket exists and is public.`);
            } finally {
                setLoading(false);
            }
        }
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            // 1. Update basic profile info
            const { data: profileData, error: profileError } = await supabase
                .from('profiles')
                .update({
                    name: formData.name,
                    phone: formData.phone,
                    avatar: formData.avatar,
                    department: formData.department,
                    branch: formData.branch,
                    student_id: user.role === UserRole.STUDENT ? formData.roll_number : undefined,
                    staff_id: user.role === UserRole.STAFF ? formData.roll_number : undefined
                })
                .eq('id', user.id)
                .select();

            if (profileError) throw profileError;
            if (!profileData || profileData.length === 0) {
                throw new Error("Could not find your profile record to update.");
            }

            // 2. Update role-specific info (Student/Staff)
            if (user.role === UserRole.STUDENT) {
                const { data: studentData, error: studentError } = await supabase
                    .from('students')
                    .upsert({
                        profile_id: user.id,
                        department: formData.department,
                        branch: formData.branch,
                        batch: formData.batch,
                        roll_number: formData.roll_number,
                        id_card_url: formData.idCardUrl,
                        college_name: formData.college_name,
                        college_code: formData.college_code,
                        gender: formData.gender,
                        dob: formData.dob || null,
                        address: formData.address
                    }, { onConflict: 'profile_id' })
                    .select();

                if (studentError) throw studentError;
            } else if (user.role === UserRole.STAFF) {
                const { data: staffData, error: staffError } = await supabase
                    .from('staff')
                    .upsert({
                        profile_id: user.id,
                        department: formData.department,
                        id_card_url: formData.idCardUrl,
                        employee_id: formData.roll_number,
                        qualification: formData.qualification,
                        gender: formData.gender,
                        dob: formData.dob || null,
                        address: formData.address
                    }, { onConflict: 'profile_id' })
                    .select();

                if (staffError) throw staffError;
            }

            // Success
            onUpdate({
                ...user,
                ...formData
            });
            setIsEditing(false);
            alert("Profile updated successfully!");

        } catch (error: any) {
            console.error('Error updating profile:', error);
            alert(`Failed to update profile: ${error.message}`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                {/* Header / Cover */}
                <div className="h-32 bg-gradient-to-r from-slate-900 to-slate-800 relative">
                    <div className="absolute -bottom-12 left-8">
                        <div className="relative group">
                            <img
                                src={formData.avatar}
                                alt="Profile"
                                className="w-24 h-24 rounded-full border-4 border-white shadow-lg object-cover bg-slate-200"
                            />
                            {isEditing && (
                                <label className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity">
                                    <Camera className="text-white" size={24} />
                                    <input type="file" className="hidden" accept="image/*" onChange={(e) => handleFileChange(e, 'avatar')} />
                                </label>
                            )}
                        </div>
                    </div>
                    <div className="absolute top-6 right-6">
                        {!isEditing ? (
                            <button
                                onClick={() => setIsEditing(true)}
                                className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white backdrop-blur-md rounded-lg text-sm font-semibold transition-colors"
                            >
                                <Edit2 size={16} /> Edit Profile
                            </button>
                        ) : (
                            <button
                                onClick={() => setIsEditing(false)}
                                className="flex items-center gap-2 px-4 py-2 bg-red-500/80 hover:bg-red-600 text-white backdrop-blur-md rounded-lg text-sm font-semibold transition-colors"
                            >
                                <X size={16} /> Cancel
                            </button>
                        )}
                    </div>
                </div>

                <div className="pt-16 pb-8 px-4 md:px-8">
                    <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mb-6">
                        <div>
                            <h2 className="text-xl md:text-2xl font-bold text-slate-900">{formData.name}</h2>
                            <p className="text-slate-500 font-medium flex items-center gap-2 text-sm">
                                {user.role} <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span> {formData.roll_number}
                            </p>
                            {formData.department && (
                                <p className="text-sm text-slate-400 mt-1 flex items-center gap-1">
                                    <Building2 size={14} /> {formData.department}
                                    {formData.branch && <span> • {formData.branch}</span>}
                                </p>
                            )}
                        </div>
                        {isEditing && (
                            <button
                                onClick={handleSave}
                                disabled={loading}
                                className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm font-bold shadow-lg shadow-orange-500/20 transition-all"
                            >
                                {loading ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                                Save Changes
                            </button>
                        )}
                    </div>

                    <form className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        {/* Personal Details */}
                        <div className="md:col-span-3 space-y-6">
                            <div className="bg-slate-50 p-6 rounded-xl border border-slate-100 space-y-4">
                                <h3 className="font-bold text-slate-800 flex items-center gap-2 mb-4">
                                    <UserIcon size={20} className="text-orange-500" />
                                    {user.role === UserRole.STAFF ? 'Staff Information' : 'Student Information'}
                                </h3>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {/* Order-wise Fields as requested by user */}
                                    <div>
                                        <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Full Name</label>
                                        <input
                                            type="text"
                                            value={formData.name}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                            disabled={!isEditing}
                                            className="w-full bg-white border border-slate-200 rounded-lg px-4 py-2.5 text-sm focus:ring-2 focus:ring-orange-500 outline-none disabled:bg-slate-100 disabled:text-slate-500 transition-all font-semibold"
                                        />
                                    </div>

                                    <div>
                                        <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">
                                            {user.role === UserRole.STAFF ? 'Staff ID' : 'Roll Number'}
                                        </label>
                                        <input
                                            type="text"
                                            value={formData.roll_number}
                                            onChange={(e) => setFormData({ ...formData, roll_number: e.target.value })}
                                            disabled={!isEditing}
                                            className="w-full bg-white border border-slate-200 rounded-lg px-4 py-2.5 text-sm focus:ring-2 focus:ring-orange-500 outline-none disabled:bg-slate-100 disabled:text-slate-500 transition-all font-mono"
                                        />
                                    </div>

                                    <div>
                                        <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Department</label>
                                        <div className="relative">
                                            <Building2 className="absolute left-3 top-2.5 text-slate-400" size={16} />
                                            <input
                                                type="text"
                                                value={formData.department}
                                                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                                                disabled={!isEditing}
                                                placeholder="e.g. Computer Science"
                                                className="w-full bg-white border border-slate-200 rounded-lg pl-10 pr-4 py-2.5 text-sm focus:ring-2 focus:ring-orange-500 outline-none disabled:bg-slate-100 disabled:text-slate-500 transition-all"
                                            />
                                        </div>
                                    </div>

                                    {/* STAFF: Qualification | STUDENT: Year/Batch */}
                                    {user.role === UserRole.STAFF ? (
                                        <div>
                                            <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Qualification</label>
                                            <div className="relative">
                                                <GraduationCap className="absolute left-3 top-2.5 text-slate-400" size={16} />
                                                <input
                                                    type="text"
                                                    value={formData.qualification}
                                                    onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                                                    disabled={!isEditing}
                                                    placeholder="e.g. M.Tech, PhD"
                                                    className="w-full bg-white border border-slate-200 rounded-lg pl-10 pr-4 py-2.5 text-sm focus:ring-2 focus:ring-orange-500 outline-none disabled:bg-slate-100 disabled:text-slate-500 transition-all"
                                                />
                                            </div>
                                        </div>
                                    ) : (
                                        <>
                                            <div>
                                                <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Academic Year</label>
                                                <div className="relative">
                                                    <Calendar className="absolute left-3 top-2.5 text-slate-400" size={16} />
                                                    <input
                                                        type="text"
                                                        value={formData.branch}
                                                        onChange={(e) => setFormData({ ...formData, branch: e.target.value })}
                                                        disabled={!isEditing}
                                                        placeholder="e.g. Year 1"
                                                        className="w-full bg-white border border-slate-200 rounded-lg pl-10 pr-4 py-2.5 text-sm focus:ring-2 focus:ring-orange-500 outline-none disabled:bg-slate-100 disabled:text-slate-500 transition-all"
                                                    />
                                                </div>
                                            </div>
                                        </>
                                    )}

                                    {/* COMMON: Gender & DOB */}
                                    <div>
                                        <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Gender</label>
                                        <select
                                            value={formData.gender}
                                            onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                                            disabled={!isEditing}
                                            className="w-full bg-white border border-slate-200 rounded-lg px-4 py-2.5 text-sm focus:ring-2 focus:ring-orange-500 outline-none disabled:bg-slate-100 disabled:text-slate-500 transition-all"
                                        >
                                            <option value="">Select Gender</option>
                                            <option value="Male">Male</option>
                                            <option value="Female">Female</option>
                                            <option value="Other">Other</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Date of Birth</label>
                                        <div className="relative">
                                            <Calendar className="absolute left-3 top-2.5 text-slate-400" size={16} />
                                            <input
                                                type="date"
                                                value={formData.dob}
                                                onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                                                disabled={!isEditing}
                                                className="w-full bg-white border border-slate-200 rounded-lg pl-10 pr-4 py-2.5 text-sm focus:ring-2 focus:ring-orange-500 outline-none disabled:bg-slate-100 disabled:text-slate-500 transition-all"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Phone Number</label>
                                        <div className="relative">
                                            <Phone className="absolute left-3 top-2.5 text-slate-400" size={16} />
                                            <input
                                                type="tel"
                                                value={formData.phone}
                                                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                                disabled={!isEditing}
                                                placeholder="+91 00000 00000"
                                                className="w-full bg-white border border-slate-200 rounded-lg pl-10 pr-4 py-2.5 text-sm focus:ring-2 focus:ring-orange-500 outline-none disabled:bg-slate-100 disabled:text-slate-500 transition-all"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Email Address</label>
                                        <div className="relative">
                                            <Mail className="absolute left-3 top-2.5 text-slate-400" size={16} />
                                            <input
                                                type="email"
                                                value={formData.email}
                                                disabled
                                                className="w-full bg-slate-100 border border-slate-200 rounded-lg pl-10 pr-4 py-2.5 text-sm outline-none text-slate-500 cursor-not-allowed"
                                            />
                                        </div>
                                    </div>

                                    <div className="md:col-span-2">
                                        <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Residential Address</label>
                                        <textarea
                                            value={formData.address}
                                            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                                            disabled={!isEditing}
                                            placeholder="Enter full address"
                                            rows={3}
                                            className="w-full bg-white border border-slate-200 rounded-lg px-4 py-2.5 text-sm focus:ring-2 focus:ring-orange-500 outline-none disabled:bg-slate-100 disabled:text-slate-500 transition-all"
                                        />
                                    </div>

                                    {/* STUDENT ONLY: Additional Non-Ordered Fields */}
                                    {user.role === UserRole.STUDENT && (
                                        <div className="md:col-span-2 border-t border-slate-100 pt-6 mt-2">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 block">Institutional Details</label>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                <div>
                                                    <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">College Name</label>
                                                    <input
                                                        type="text"
                                                        value={formData.college_name}
                                                        onChange={(e) => setFormData({ ...formData, college_name: e.target.value })}
                                                        disabled={!isEditing}
                                                        className="w-full bg-white border border-slate-200 rounded-lg px-4 py-2.5 text-sm focus:ring-2 focus:ring-orange-500 outline-none disabled:bg-slate-100 disabled:text-slate-500 transition-all"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">College Code</label>
                                                    <input
                                                        type="text"
                                                        value={formData.college_code}
                                                        onChange={(e) => setFormData({ ...formData, college_code: e.target.value })}
                                                        disabled={!isEditing}
                                                        className="w-full bg-white border border-slate-200 rounded-lg px-4 py-2.5 text-sm focus:ring-2 focus:ring-orange-500 outline-none disabled:bg-slate-100 disabled:text-slate-500 transition-all"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>


                    </form>
                </div>
            </div>
        </div>
    );
};




// --- ATTENDANCE MODULE ---
interface QRScannerProps {
    onScan: (data: string) => void;
    onClose: () => void;
}


const QRScanner: React.FC<QRScannerProps> = ({ onScan, onClose }) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [status, setStatus] = useState("Initializing Camera...");
    const [scanned, setScanned] = useState(false);
    // Needs import: import jsQR from 'jsqr';

    useEffect(() => {
        let stream: MediaStream | null = null;
        let animationFrameId: number;

        const startCamera = async () => {
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                setStatus("Camera API not supported in this browser.");
                return;
            }
            try {
                // Request back camera
                stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: "environment" }
                });
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    // Wait for video to be ready
                    videoRef.current.setAttribute("playsinline", "true"); // Force playsinline
                    videoRef.current.onloadedmetadata = () => {
                        videoRef.current?.play();
                        setStatus("Scanning... Point at Faculty's Screen");
                        requestAnimationFrame(tick);
                    };
                }
            } catch (err: any) {
                console.error("Camera Error:", err);
                if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
                    setStatus("Camera Permission Denied.");
                } else {
                    setStatus("Camera Error: " + err.message);
                }
            }
        };

        const tick = () => {
            if (videoRef.current && videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA && canvasRef.current) {
                const video = videoRef.current;
                const canvas = canvasRef.current;
                const ctx = canvas.getContext("2d");

                if (ctx) {
                    canvas.height = video.videoHeight;
                    canvas.width = video.videoWidth;
                    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);


                    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

                    // Use top-level jsQR import
                    const code = jsQR(imageData.data, imageData.width, imageData.height, {
                        inversionAttempts: "dontInvert",
                    });

                    if (code && !scanned) {
                        // Found a QR code
                        if (code.data) {
                            setScanned(true); // Stop scanning
                            onScan(code.data);
                        }
                    }
                }
            }
            if (!scanned) {
                animationFrameId = requestAnimationFrame(tick);
            }
        };

        startCamera();

        return () => {
            if (stream) stream.getTracks().forEach(t => t.stop());
            cancelAnimationFrame(animationFrameId);
        };
    }, [scanned, onScan]);

    return (
        <div className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center p-4">
            <div className="absolute top-4 right-4 z-50">
                <button onClick={onClose} className="p-2 bg-white/20 rounded-full text-white">
                    <X size={24} />
                </button>
            </div>

            <div className="relative w-full max-w-md aspect-[3/4] bg-black rounded-xl overflow-hidden shadow-2xl border border-slate-700">
                <video ref={videoRef} className="absolute inset-0 w-full h-full object-cover" muted playsInline />
                <canvas ref={canvasRef} className="hidden" />

                {/* Overlay */}
                <div className="absolute inset-0 border-2 border-orange-500/30">
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 border-2 border-orange-500 rounded-lg shadow-[0_0_100px_0_rgba(249,115,22,0.2)]">
                        <div className="absolute top-0 left-0 w-full h-1 bg-orange-500 animate-[scan_2s_infinite]" />
                    </div>
                </div>

                <div className="absolute bottom-10 left-0 right-0 text-center">
                    <p className="text-white font-bold bg-black/50 inline-block px-4 py-2 rounded-full backdrop-blur-md">
                        {status}
                    </p>
                </div>
            </div>
        </div>
    );
};

// --- MAIN ATTENDANCE MODULE ---
interface AttendanceModuleProps {
    userRole: UserRole;
}

export const AttendanceModule: React.FC<AttendanceModuleProps> = ({ userRole }) => {
    const [attendanceData, setAttendanceData] = useState<AttendanceRecord[]>([]);
    const [loading, setLoading] = useState(false);
    const [activeSession, setActiveSession] = useState<{ token: string, expiresAt: number } | null>(null);
    const [timeLeft, setTimeLeft] = useState(0);
    const [isScannerOpen, setIsScannerOpen] = useState(false);
    const [scanResult, setScanResult] = useState<string | null>(null);

    const [classStudents, setClassStudents] = useState<any[]>([]);
    const [todayAttendance, setTodayAttendance] = useState<Record<string, any>>({});
    const [historyDate, setHistoryDate] = useState(new Date().toISOString().split('T')[0]);
    const [generating, setGenerating] = useState(false);

    useEffect(() => {
        fetchAttendance();
        if (userRole === UserRole.STAFF) {
            fetchAllStudents();
            subscribeToAttendance();
        }
    }, [historyDate]);

    const formatTo12H = (timeStr: string) => {
        if (!timeStr || timeStr === '-') return '-';
        if (timeStr.toLowerCase().includes('am') || timeStr.toLowerCase().includes('pm')) return timeStr;
        const parts = timeStr.split(':');
        if (parts.length < 2) return timeStr;
        let h = parseInt(parts[0]);
        const m = parts[1];
        const suffix = h >= 12 ? 'PM' : 'AM';
        h = h % 12 || 12;
        return `${h.toString().padStart(2, '0')}:${m} ${suffix}`;
    };

    const fetchAllStudents = async () => {
        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('id, name, student_id, email, phone')
                .eq('role', 'STUDENT');
            if (error) throw error;
            setClassStudents(data || []);
        } catch (err) {
            console.error('Error fetching students:', err);
        }
    };

    const downloadAttendancePDF = () => {
        const doc = new jsPDF();
        doc.setFontSize(18);
        doc.text(`Attendance Report - ${historyDate}`, 14, 20);

        doc.setFontSize(11);
        doc.setTextColor(100);
        doc.text(`Total Students: ${classStudents.length}`, 14, 30);
        const presentStudents = classStudents.filter(s => todayAttendance[s.id]).length;
        doc.text(`Present: ${presentStudents}`, 14, 36);
        doc.text(`Absent: ${classStudents.length - presentStudents}`, 14, 42);

        const tableData = classStudents.map(student => {
            const isPresent = todayAttendance[student.id];
            return [
                student.student_id || 'N/A',
                student.name,
                student.email || 'N/A',
                student.phone || 'N/A',
                isPresent ? 'PRESENT' : 'ABSENT',
                isPresent ? formatTo12H(isPresent.check_in_time) : '-'
            ];
        });

        autoTable(doc, {
            head: [['Roll No', 'Name', 'Email', 'Phone', 'Status', 'Time']],
            body: tableData,
            startY: 50,
            theme: 'striped',
            headStyles: { fillColor: [249, 115, 22] }, // orange-500
        });

        doc.save(`Attendance_${historyDate}.pdf`);
    };

    const subscribeToAttendance = () => {
        const channel = supabase
            .channel('attendance_today')
            .on('postgres_changes', {
                event: 'INSERT',
                schema: 'public',
                table: 'attendance',
                filter: `date=eq.${historyDate}`
            }, (payload) => {
                setTodayAttendance(prev => ({
                    ...prev,
                    [payload.new.profile_id]: payload.new
                }));
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    };

    const fetchAttendance = async () => {
        try {
            setLoading(true);
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            // For students, fetch their history. For staff, fetch everyone for the selected date.
            const query = supabase
                .from('attendance')
                .select('*, profiles(name, student_id)')
                .order('created_at', { ascending: false });

            if (userRole === UserRole.STUDENT) {
                query.eq('profile_id', user.id);
            } else {
                query.eq('date', historyDate);
            }

            const { data, error } = await query;
            if (error) throw error;

            if (userRole === UserRole.STUDENT) {
                setAttendanceData((data || []).map(record => ({
                    date: record.date,
                    status: record.status as 'PRESENT' | 'ABSENT' | 'LATE',
                    time: record.check_in_time
                })));
            } else {
                const attMap: Record<string, any> = {};
                data?.forEach(reg => {
                    attMap[reg.profile_id] = reg;
                });
                setTodayAttendance(attMap);
            }
        } catch (err) {
            console.error('Error fetching attendance:', err);
        } finally {
            setLoading(false);
        }
    };

    const refreshIntervalRef = useRef<NodeJS.Timeout | null>(null);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if (refreshIntervalRef.current) clearInterval(refreshIntervalRef.current);
        };
    }, []);

    // --- STAFF: GENERATE QR ---
    const generateNewToken = async () => {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            // Generate a secure, time-based token
            const newToken = `ATT-${user.id.substring(0, 5)}-${Date.now()}-${Math.random().toString(36).substring(7)}`;
            const expiresAt = new Date(Date.now() + 15000).toISOString(); // 15s buffer for 10s refresh

            const { error } = await supabase
                .from('attendance_tokens')
                .upsert({
                    staff_id: user.id,
                    token: newToken,
                    expires_at: expiresAt
                }, { onConflict: 'staff_id' });

            if (error) throw error;
            setActiveSession({ token: newToken, expiresAt: Date.now() + 15000 });
            setTimeLeft(10);
        } catch (err) {
            console.error('Error refreshing token:', err);
        }
    };

    const handleStartSession = async () => {
        try {
            setGenerating(true);
            await generateNewToken();

            // Mark staff's own attendance for today
            const { data: { user } } = await supabase.auth.getUser();
            if (user) {
                const today = new Date().toISOString().split('T')[0];
                const nowTime = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
                await supabase.from('attendance').upsert([{
                    profile_id: user.id,
                    date: today,
                    status: 'PRESENT',
                    check_in_time: nowTime
                }], { onConflict: 'profile_id,date' });
            }

            // Start the 10-second refresh cycle
            refreshIntervalRef.current = setInterval(async () => {
                setTimeLeft((prev) => {
                    if (prev <= 1) {
                        generateNewToken(); // Refresh token every 10s
                        return 10;
                    }
                    return prev - 1;
                });
            }, 1000);
        } finally {
            setGenerating(false);
        }
    };

    const handleStopSession = async () => {
        if (refreshIntervalRef.current) clearInterval(refreshIntervalRef.current);
        refreshIntervalRef.current = null;

        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (user) {
                await supabase.from('attendance_tokens').delete().eq('staff_id', user.id);
            }
        } catch (err) {
            console.error('Error stopping session:', err);
        }

        setActiveSession(null);
        setTimeLeft(0);
    };

    // --- STUDENT: HANDLE SCAN ---
    const handleStudentScan = async (scannedToken: string) => {
        setIsScannerOpen(false);
        if (scannedToken.startsWith("ATT-")) {
            try {
                setLoading(true);
                const { data: { user } } = await supabase.auth.getUser();
                if (!user) {
                    alert("You must be logged in to mark attendance.");
                    return;
                }

                // 1. Validate Token against database
                const { data: tokenData, error: tokenError } = await supabase
                    .from('attendance_tokens')
                    .select('*')
                    .eq('token', scannedToken)
                    .gt('expires_at', new Date().toISOString())
                    .single();

                if (tokenError || !tokenData) {
                    alert("QR Code has expired or is invalid. Please scan the current one on the screen.");
                    return;
                }

                // 2. Mark Attendance
                const today = new Date().toISOString().split('T')[0];
                const nowTime = new Date().toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: true
                });

                const { error: attError } = await supabase
                    .from('attendance')
                    .insert([{
                        profile_id: user.id,
                        date: today,
                        status: 'PRESENT',
                        check_in_time: nowTime
                    }]);

                if (attError) {
                    if (attError.code === '23505') {
                        alert("Attendance already marked for today!");
                    } else {
                        throw attError;
                    }
                } else {
                    alert("✅ Attendance marked successfully!");
                    fetchAttendance();
                    setScanResult("Marked Present Today");
                }
            } catch (err: any) {
                console.error('Error marking attendance:', err);
                alert(`Failed to mark attendance: ${err.message || 'Unknown error'}`);
            } finally {
                setLoading(false);
            }
        } else {
            alert("Invalid QR Code. Please scan the official Campus-ERP attendance code.");
        }
    };

    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                <QrCode className="text-orange-500" />
                {userRole === UserRole.STAFF ? "Faculty Attendance Console" : "Student Attendance Scanner"}
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                {/* --- STAFF VIEW: QR GENERATOR & LIVE LIST --- */}
                {userRole === UserRole.STAFF && (
                    <>
                        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm text-center flex flex-col justify-center min-h-[400px]">
                            {!activeSession ? (
                                <div className="py-10">
                                    <div className="bg-orange-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                                        <QrCode size={40} className="text-orange-600" />
                                    </div>
                                    <h3 className="text-xl font-bold text-slate-800 mb-2">Start Class Attendance</h3>
                                    <p className="text-slate-500 mb-6 max-w-xs mx-auto">Generates a secure QR code that refreshes every 10 seconds to prevent fraudulent scans.</p>
                                    <button
                                        onClick={handleStartSession}
                                        disabled={generating}
                                        className="bg-orange-500 hover:bg-orange-600 text-white px-8 py-3 rounded-xl font-bold transition-all shadow-lg shadow-orange-500/20 flex items-center gap-2 mx-auto disabled:opacity-50"
                                    >
                                        {generating ? <Loader2 size={20} className="animate-spin" /> : <Clock size={20} />}
                                        {generating ? "Initializing..." : "Open Secure Session"}
                                    </button>
                                </div>
                            ) : (
                                <div className="animate-in zoom-in duration-300">
                                    <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center justify-center gap-2">
                                        <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                                        Live Session: Refreshing in {timeLeft}s
                                    </h3>
                                    <div className="bg-white p-4 border-4 border-orange-500 rounded-2xl inline-block shadow-2xl relative overflow-hidden group">
                                        <img
                                            src={`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${activeSession.token}`}
                                            alt="Attendance QR"
                                            className="w-56 h-56 transition-opacity duration-300"
                                            key={activeSession.token}
                                        />
                                        <div className="absolute inset-0 bg-orange-500/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
                                    </div >
                                    <div className="mt-6">
                                        <button
                                            onClick={handleStopSession}
                                            className="bg-red-50 text-red-600 hover:bg-red-100 px-6 py-2.5 rounded-xl font-bold transition-all border border-red-100 flex items-center gap-2 mx-auto"
                                        >
                                            <X size={18} /> Stop Session
                                        </button>
                                    </div>
                                </div >
                            )}
                        </div >

                        {/* LIVE STUDENT LIST */}
                        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col max-h-[500px]">
                            <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
                                <div>
                                    <h3 className="font-bold text-slate-800">Class Attendance Roll</h3>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Live Tracking • {historyDate}</p>
                                </div>
                                <div className="flex items-center gap-4">
                                    <button
                                        onClick={downloadAttendancePDF}
                                        className="p-2 hover:bg-orange-100 text-orange-600 rounded-lg transition-colors flex items-center gap-2"
                                        title="Download PDF"
                                    >
                                        <Download size={18} />
                                    </button>
                                    <div className="text-right">
                                        <span className="text-sm font-black text-orange-600">
                                            {classStudents.filter(s => todayAttendance[s.id]).length} / {classStudents.length}
                                        </span>
                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Present</p>
                                    </div>
                                </div>
                            </div>
                            <div className="overflow-y-auto flex-1 p-2 space-y-1">
                                {classStudents.map(student => {
                                    const isPresent = todayAttendance[student.id];
                                    return (
                                        <div key={student.id} className={`flex items-center justify-between p-3 rounded-lg border transition-all ${isPresent ? 'bg-green-50 border-green-100' : 'bg-slate-50/30 border-slate-100 opacity-60'}`}>
                                            <div className="flex items-center gap-3">
                                                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${isPresent ? 'bg-green-500 text-white' : 'bg-slate-200 text-slate-500'}`}>
                                                    {student.name[0]}
                                                </div>
                                                <div>
                                                    <p className={`text-sm font-bold ${isPresent ? 'text-green-800' : 'text-slate-700'}`}>{student.name}</p>
                                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">{student.student_id || 'NO ID'}</p>
                                                </div>
                                            </div>
                                            {isPresent ? (
                                                <div className="text-right">
                                                    <span className="text-[10px] font-black text-green-600 uppercase bg-green-100 px-2 py-1 rounded-full">{formatTo12H(isPresent.check_in_time)}</span>
                                                </div>
                                            ) : (
                                                <span className="text-[10px] font-black text-red-400 uppercase">Absent</span>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                            <div className="p-3 bg-slate-50 border-t border-slate-100">
                                <input
                                    type="date"
                                    value={historyDate}
                                    onChange={(e) => setHistoryDate(e.target.value)}
                                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-bold text-slate-600 outline-none focus:ring-2 focus:ring-orange-500"
                                />
                            </div>
                        </div>
                    </>
                )}

                {/* --- STUDENT VIEW: SCANNER ENTRY --- */}
                {
                    userRole === UserRole.STUDENT && (
                        <div className="bg-white p-8 rounded-xl border border-slate-200 shadow-sm text-center">
                            <div className="py-6">
                                <div className="bg-slate-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 border border-slate-200">
                                    <ScanLine size={40} className="text-slate-700" />
                                </div>
                                <h3 className="text-xl font-bold text-slate-800 mb-2">Mark Your Attendance</h3>
                                <p className="text-slate-500 mb-6 max-w-xs mx-auto">Scan the QR code displayed on the faculty's screen.</p>

                                {scanResult ? (
                                    <div className="bg-green-100 text-green-700 p-4 rounded-xl mb-4 flex items-center justify-center gap-2 font-bold">
                                        <CheckCircle size={20} /> {scanResult}
                                    </div>
                                ) : (
                                    <button
                                        onClick={() => setIsScannerOpen(true)}
                                        className="bg-slate-900 hover:bg-slate-800 text-white px-8 py-3 rounded-xl font-bold transition-all shadow-lg flex items-center gap-2 mx-auto"
                                    >
                                        <Camera size={20} /> Open Camera Scanner
                                    </button>
                                )}
                            </div>
                        </div>
                    )
                }

                {/* --- STUDENT HISTORY LOGS (Student Only) --- */}
                {userRole === UserRole.STUDENT && (
                    <div className="bg-slate-50 p-4 md:p-6 rounded-xl border border-slate-200">
                        <h3 className="font-bold text-slate-700 mb-4 flex items-center gap-2">
                            <CalendarDays size={18} /> My Attendance Logs
                        </h3>
                        <div className="space-y-3 overflow-x-auto pb-2 scrollbar-hide">
                            {attendanceData.length === 0 ? (
                                <p className="text-sm text-slate-400 italic">No attendance history found.</p>
                            ) : (
                                <div className="min-w-[300px] space-y-3">
                                    {attendanceData.map((record, i) => (
                                        <div key={i} className="bg-white p-3 rounded-lg border border-slate-200 flex justify-between items-center shadow-sm">
                                            <div className="flex items-center gap-3">
                                                <div className="w-2 h-2 rounded-full bg-green-500" />
                                                <span className="font-medium text-slate-700 text-sm whitespace-nowrap">{record.date}</span>
                                            </div>
                                            <div className="text-right">
                                                <span className="text-[10px] font-bold text-green-600 bg-green-50 px-2 py-1 rounded-full">{record.status}</span>
                                                <p className="text-[10px] text-slate-400 mt-1 font-bold">{formatTo12H(record.time)}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}

            </div >

            {/* SCANNER MODAL */}
            {
                isScannerOpen && (
                    <QRScanner onScan={handleStudentScan} onClose={() => setIsScannerOpen(false)} />
                )
            }

            <style>{`
            @keyframes scan {
                0% { top: 0; box-shadow: 0 0 20px 2px rgba(249,115,22,0.5); }
                50% { top: 100%; box-shadow: 0 0 40px 4px rgba(249,115,22,0.8); }
                100% { top: 0; box-shadow: 0 0 20px 2px rgba(249,115,22,0.5); }
            }
            `}</style>
        </div >
    );
};

// --- TIMETABLE MODULE ---
export const TimetableModule: React.FC = () => {
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const [selectedDay, setSelectedDay] = useState(() => {
        const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });
        return days.includes(today) ? today : 'Monday';
    });
    const [timetable, setTimetable] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [currentTime, setCurrentTime] = useState(new Date());

    useEffect(() => {
        fetchTimetable();
        const interval = setInterval(() => setCurrentTime(new Date()), 60000); // Update every minute
        return () => clearInterval(interval);
    }, [selectedDay]);

    const fetchTimetable = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('daily_timetable')
                .select('*')
                .eq('day_of_week', selectedDay)
                .order('start_time', { ascending: true });

            if (error) throw error;
            setTimetable(data || []);
        } catch (err) {
            console.error('Error fetching timetable:', err);
        } finally {
            setLoading(false);
        }
    };

    const getStatus = (startTime: string, endTime: string, day: string) => {
        const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });
        if (today !== day) return { label: 'Upcoming', color: 'text-blue-500 bg-blue-50' };

        const now = currentTime.getHours() * 60 + currentTime.getMinutes();

        const parseTime = (timeStr: string) => {
            if (!timeStr) return 0;
            // Handle AM/PM format if it slips in
            if (timeStr.toLowerCase().includes('am') || timeStr.toLowerCase().includes('pm')) {
                const [time, modifier] = timeStr.split(' ');
                let [hours, minutes] = time.split(':').map(Number);
                if (modifier.toLowerCase() === 'pm' && hours < 12) hours += 12;
                if (modifier.toLowerCase() === 'am' && hours === 12) hours = 0;
                return hours * 60 + (minutes || 0);
            }
            // Standard 24h format
            const [hrs, mins] = timeStr.split(':').map(Number);
            return (hrs || 0) * 60 + (mins || 0);
        };

        const start = parseTime(startTime);
        const end = parseTime(endTime);

        if (now < start) return { label: 'Upcoming', color: 'text-blue-500 bg-blue-50' };
        if (now >= start && now <= end) return { label: 'Active Now', color: 'text-white bg-orange-500 animate-pulse outline outline-4 outline-orange-100' };
        return { label: 'Completed', color: 'text-green-600 bg-green-50' };
    };

    const formatTime = (time24: string) => {
        const [hrs, mins] = time24.split(':');
        let h = parseInt(hrs);
        const suffix = h >= 12 ? 'PM' : 'AM';
        h = h % 12 || 12;
        return `${h.toString().padStart(2, '0')}:${mins} ${suffix}`;
    };

    return (
        <div className="space-y-6">
            <div className="flex bg-white p-1 rounded-xl border border-slate-200 shadow-sm overflow-x-auto w-full max-w-4xl mx-auto">
                {days.map(day => (
                    <button
                        key={day}
                        onClick={() => setSelectedDay(day)}
                        className={`flex-1 min-w-[100px] px-4 py-2 rounded-lg text-sm font-bold transition-all ${selectedDay === day ? 'bg-slate-900 text-white shadow-md' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'}`}
                    >
                        {day}
                    </button>
                ))}
            </div>

            <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden max-w-4xl mx-auto mb-8">
                <div className="p-6 bg-slate-900 text-white flex justify-between items-center">
                    <div>
                        <h3 className="text-xl font-bold flex items-center gap-2">
                            <CalendarDays className="text-orange-500" /> {selectedDay} Schedule
                        </h3>
                        <p className="text-slate-400 text-xs mt-1">Real-time Class Status Tracking Active</p>
                    </div>
                    <div className="text-right">
                        <p className="text-2xl font-mono font-bold text-orange-400">
                            {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })}
                        </p>
                        <p className="text-[10px] text-slate-500 uppercase font-bold tracking-widest">Current Time</p>
                    </div>
                </div>

                <div className="bg-slate-50 p-6 min-h-[400px]">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-20 gap-4">
                            <Loader2 className="animate-spin text-orange-500" size={40} />
                            <p className="text-slate-400 font-medium">Fetching class schedule...</p>
                        </div>
                    ) : timetable.length === 0 ? (
                        <div className="text-center py-20">
                            <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4 border-2 border-dashed border-slate-200">
                                <Clock size={32} className="text-slate-300" />
                            </div>
                            <h4 className="text-lg font-bold text-slate-800">No classes scheduled</h4>
                            <p className="text-slate-500 text-sm">Everything is clear for {selectedDay}.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {timetable.map((slot, i) => {
                                const status = getStatus(slot.start_time, slot.end_time, slot.day_of_week);
                                return (
                                    <div key={i} className={`relative group p-5 bg-white rounded-2xl border transition-all duration-300 ${status.label === 'Active Now' ? 'border-orange-500 shadow-lg scale-[1.02] z-10' : 'border-slate-200 hover:border-orange-300 shadow-sm'}`}>
                                        <div className="flex justify-between items-start mb-4">
                                            <div className="flex items-center gap-3">
                                                <div className={`p-2 rounded-lg ${status.label === 'Active Now' ? 'bg-orange-500 text-white' : 'bg-slate-100 text-slate-500 group-hover:bg-orange-50 group-hover:text-orange-500'}`}>
                                                    <BookOpen size={20} />
                                                </div>
                                                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                                                    Slot {i + 1}
                                                </div>
                                            </div>
                                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${status.color}`}>
                                                {status.label}
                                            </span>
                                        </div>

                                        <h4 className={`text-lg font-bold mb-1 ${status.label === 'Active Now' ? 'text-slate-900' : 'text-slate-800'}`}>
                                            {slot.subject}
                                        </h4>
                                        <div className="flex items-center gap-4 text-xs font-semibold text-slate-500">
                                            <span className="flex items-center gap-1"><Clock size={14} /> {formatTime(slot.start_time)} - {formatTime(slot.end_time)}</span>
                                            <span className="flex items-center gap-1"><Building2 size={14} /> {slot.venue}</span>
                                        </div>

                                        {slot.staff_name && (
                                            <div className="mt-4 pt-4 border-t border-slate-100 flex items-center gap-2">
                                                <div className="w-6 h-6 rounded-full bg-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-600">
                                                    {slot.staff_name[0]}
                                                </div>
                                                <p className="text-[10px] font-bold text-slate-600 uppercase tracking-tight">{slot.staff_name}</p>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
                <div className="p-4 bg-orange-50 border-t border-orange-100 flex gap-3 text-xs text-orange-700">
                    <AlertCircle size={16} />
                    <p>Status updates automatically every 60 seconds. <span className="font-bold">Active Now</span> highlights classes in progress.</p>
                </div>
            </div>
        </div>
    );
};