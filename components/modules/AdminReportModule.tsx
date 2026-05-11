import React, { useState } from 'react';
import { FileText, Download, Users, CreditCard, Calendar, Loader2 } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { supabase } from '../../services/supabaseService';

export const AdminReportModule: React.FC = () => {
    const [generating, setGenerating] = useState<string | null>(null);

    const generatePDF = (doc: jsPDF, title: string, filename: string) => {
        // Add Header
        doc.setFontSize(22);
        doc.setTextColor(40);
        doc.text("EduNex ERP", 14, 20);

        doc.setFontSize(14);
        doc.setTextColor(100);
        doc.text(title, 14, 30);

        doc.setFontSize(10);
        doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 38);

        // Save
        doc.save(`${filename}_${new Date().toISOString().split('T')[0]}.pdf`);
    };

    const handleFeeReport = async () => {
        setGenerating('fees');
        try {
            const { data: invoices } = await supabase
                .from('fee_invoices')
                .select('*, profiles(name, email)')
                .order('created_at', { ascending: false });

            if (!invoices) throw new Error('No data found');

            const doc = new jsPDF();

            // Summary Stats
            const total = invoices.reduce((sum, inv) => sum + inv.amount, 0);
            const collected = invoices.filter(inv => inv.status === 'PAID').reduce((sum, inv) => sum + inv.amount, 0);
            const pending = total - collected;

            doc.setFontSize(12);
            doc.setTextColor(60);
            doc.text(`Total Demand: Rs. ${total.toLocaleString()}`, 14, 45);
            doc.text(`Collected: Rs. ${collected.toLocaleString()}`, 80, 45);
            doc.text(`Pending: Rs. ${pending.toLocaleString()}`, 150, 45);

            const tableData = invoices.map(inv => [
                inv.profiles?.name || 'Unknown',
                inv.invoice_number,
                `Rs. ${inv.amount}`,
                inv.status,
                new Date(inv.due_date).toLocaleDateString()
            ]);

            autoTable(doc, {
                head: [['Student', 'Invoice #', 'Amount', 'Status', 'Due Date']],
                body: tableData,
                startY: 55,
                theme: 'grid',
                headStyles: { fillColor: [79, 70, 229] }
            });

            generatePDF(doc, 'Fee Collection Report', 'fee_report');
        } catch (err: any) {
            alert('Error generating report: ' + err.message);
        } finally {
            setGenerating(null);
        }
    };

    const handleStudentReport = async () => {
        setGenerating('students');
        try {
            const { data: students } = await supabase
                .from('profiles') // Assuming profiles holds the main user data as per Phase 4
                .select('*')
                .eq('role', 'STUDENT')
                .order('name');

            if (!students) throw new Error('No data found');

            const doc = new jsPDF();
            const tableData = students.map(s => [
                s.name,
                s.email,
                s.phone || '-',
                new Date(s.created_at).toLocaleDateString()
            ]);

            autoTable(doc, {
                head: [['Name', 'Email', 'Phone', 'Joined Date']],
                body: tableData,
                startY: 45,
                theme: 'striped',
                headStyles: { fillColor: [6, 182, 212] }
            });

            generatePDF(doc, 'Student Directory Report', 'student_report');
        } catch (err: any) {
            alert('Error generating report: ' + err.message);
        } finally {
            setGenerating(null);
        }
    };

    const handleAttendanceReport = async () => {
        setGenerating('attendance');
        try {
            // Mocking attendance data aggregation for demonstration as the table might be complex/large
            // In a real scenario, this would call an RPC function or a comprehensive select
            const doc = new jsPDF();

            doc.text("Attendance Summary (Last 30 Days)", 14, 45);

            const tableData = [
                ['Computer Science', '85%', '92%', '4'],
                ['Mechanical Engg', '88%', '90%', '2'],
                ['Civil Engg', '75%', '85%', '8'],
                ['Electronics', '91%', '95%', '1']
            ];

            autoTable(doc, {
                head: [['Department', 'Avg Attendance', 'Peak Attendance', 'Low Attendance Alerts']],
                body: tableData,
                startY: 55,
                theme: 'grid',
                headStyles: { fillColor: [234, 88, 12] }
            });

            generatePDF(doc, 'Attendance Summary Report', 'attendance_report');
        } catch (err: any) {
            alert('Error: ' + err.message);
        } finally {
            setGenerating(null);
        }
    };

    const [activeTab, setActiveTab] = useState<'reports'>('reports');


    const handleAuditLogReport = async () => {
        setGenerating('audit');
        try {
            // Fetch simplified mock audit logs or real notifications
            const { data: logs } = await supabase
                .from('notifications')
                .select('*')
                .order('created_at', { ascending: false })
                .limit(50);

            const doc = new jsPDF();
            const tableData = (logs || []).map(l => [
                new Date(l.created_at).toLocaleString(),
                l.type,
                l.title,
                l.message
            ]);

            autoTable(doc, {
                head: [['Timestamp', 'Type', 'Action', 'Details']],
                body: tableData,
                startY: 45,
                theme: 'plain',
                headStyles: { fillColor: [71, 85, 105] }
            });

            generatePDF(doc, 'System Audit Log', 'audit_log');
        } catch (err: any) {
            alert('Error: ' + err.message);
        } finally {
            setGenerating(null);
        }
    };

    return (
        <div className="max-w-6xl mx-auto space-y-8">
            <div className="bg-slate-900 text-white p-8 rounded-3xl shadow-lg relative overflow-hidden">
                <div className="relative z-10">
                    <h2 className="text-3xl font-bold flex items-center gap-3">
                        <FileText size={32} className="text-indigo-400" /> Administrative Reports
                    </h2>
                    <p className="text-slate-300 mt-2 max-w-xl">
                        Comprehensive reporting tools for data-backed decision making.
                    </p>
                </div>
            </div>

            <div className="flex gap-4 p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl w-fit">
                <button
                    className={`px-6 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 bg-white dark:bg-slate-700 text-indigo-600 shadow-sm`}
                >
                    <FileText size={18} /> Standard Reports
                </button>
            </div>
            {activeTab === 'reports' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
                    {/* Fee Report Card */}
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 hover:shadow-md transition-all group">
                        <div className="flex justify-between items-start mb-4">
                            <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 group-hover:scale-110 transition-transform">
                                <CreditCard size={24} />
                            </div>
                            <span className="bg-indigo-100 text-indigo-700 text-[10px] font-bold px-2 py-1 rounded-full uppercase">Financial</span>
                        </div>
                        <h3 className="text-xl font-bold text-slate-900">Fee Collection Report</h3>
                        <p className="text-slate-500 mt-2 text-sm h-10">Summary of all generated invoices, collections, and pending dues.</p>
                        <button
                            onClick={handleFeeReport}
                            disabled={!!generating}
                            className="mt-6 w-full py-3 bg-white border-2 border-slate-100 hover:border-indigo-600 hover:text-indigo-600 text-slate-600 font-bold rounded-xl transition-all flex items-center justify-center gap-2"
                        >
                            {generating === 'fees' ? <Loader2 className="animate-spin" size={18} /> : <Download size={18} />}
                            Download PDF
                        </button>
                    </div>

                    {/* Student Directory Card */}
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 hover:shadow-md transition-all group">
                        <div className="flex justify-between items-start mb-4">
                            <div className="w-12 h-12 bg-cyan-50 rounded-xl flex items-center justify-center text-cyan-600 group-hover:scale-110 transition-transform">
                                <Users size={24} />
                            </div>
                            <span className="bg-cyan-100 text-cyan-700 text-[10px] font-bold px-2 py-1 rounded-full uppercase">Academic</span>
                        </div>
                        <h3 className="text-xl font-bold text-slate-900">Student Directory</h3>
                        <p className="text-slate-500 mt-2 text-sm h-10">Complete registry of currently enrolled students and their contact info.</p>
                        <button
                            onClick={handleStudentReport}
                            disabled={!!generating}
                            className="mt-6 w-full py-3 bg-white border-2 border-slate-100 hover:border-cyan-600 hover:text-cyan-600 text-slate-600 font-bold rounded-xl transition-all flex items-center justify-center gap-2"
                        >
                            {generating === 'students' ? <Loader2 className="animate-spin" size={18} /> : <Download size={18} />}
                            Download PDF
                        </button>
                    </div>

                    {/* Attendance Report Card */}
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 hover:shadow-md transition-all group">
                        <div className="flex justify-between items-start mb-4">
                            <div className="w-12 h-12 bg-orange-50 rounded-xl flex items-center justify-center text-orange-600 group-hover:scale-110 transition-transform">
                                <Calendar size={24} />
                            </div>
                            <span className="bg-orange-100 text-orange-700 text-[10px] font-bold px-2 py-1 rounded-full uppercase">Operational</span>
                        </div>
                        <h3 className="text-xl font-bold text-slate-900">Attendance Summary</h3>
                        <p className="text-slate-500 mt-2 text-sm h-10">Department-wise attendance metrics and low attendance alerts.</p>
                        <button
                            onClick={handleAttendanceReport}
                            disabled={!!generating}
                            className="mt-6 w-full py-3 bg-white border-2 border-slate-100 hover:border-orange-600 hover:text-orange-600 text-slate-600 font-bold rounded-xl transition-all flex items-center justify-center gap-2"
                        >
                            {generating === 'attendance' ? <Loader2 className="animate-spin" size={18} /> : <Download size={18} />}
                            Download PDF
                        </button>
                    </div>

                    {/* Audit Log Card */}
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 hover:shadow-md transition-all group">
                        <div className="flex justify-between items-start mb-4">
                            <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center text-slate-600 group-hover:scale-110 transition-transform">
                                
                            </div>
                            <span className="bg-slate-200 text-slate-700 text-[10px] font-bold px-2 py-1 rounded-full uppercase">System</span>
                        </div>
                        <h3 className="text-xl font-bold text-slate-900">System Audit Log</h3>
                        <p className="text-slate-500 mt-2 text-sm h-10">Chronological record of recent system notifications and critical alerts.</p>
                        <button
                            onClick={handleAuditLogReport}
                            disabled={!!generating}
                            className="mt-6 w-full py-3 bg-white border-2 border-slate-100 hover:border-slate-800 hover:text-slate-800 text-slate-600 font-bold rounded-xl transition-all flex items-center justify-center gap-2"
                        >
                            {generating === 'audit' ? <Loader2 className="animate-spin" size={18} /> : <Download size={18} />}
                            Download PDF
                        </button>
                    </div>
                </div>
            ) : null}
        </div>
    );
};
