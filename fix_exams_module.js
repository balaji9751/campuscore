const fs = require('fs');
const path = 'c:/Users/welcome/OneDrive/Desktop/edunex-erp/components/modules/StudentModules.tsx';
let content = fs.readFileSync(path, 'utf8');

// Find the start of the ternary and the ExamsModule close
const ternaryStart = content.indexOf("{activeTab === 'RESULTS' ? (");
const componentClose = content.indexOf("\n};\n\n// --- FEES");

if (ternaryStart === -1) {
    // Try with double quotes
    throw new Error("Could not find ternary start marker");
}
if (componentClose === -1) {
    throw new Error("Could not find FEES comment marker. Checking for alternatives...");
}

console.log("ternaryStart:", ternaryStart, "componentClose:", componentClose);

// Everything before the ternary
const before = content.substring(0, ternaryStart);
// Everything after the component close  
const after = content.substring(componentClose + "\n};\n".length);

const newSection = `{activeTab === 'RESULTS' ? (
                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
                    {/* Chart */}
                    <div className="grid grid-cols-1 gap-6">
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                            <h4 className="font-bold text-slate-800 mb-4">Semester Performance Analysis</h4>
                            <div className="h-32 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={semesterMarks}>
                                        <XAxis dataKey="subject" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                                        <Tooltip cursor={{ fill: '#f1f5f9' }} />
                                        <Bar dataKey="marks" fill="#f97316" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>

                    {/* Results Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* IIT 1 Results */}
                        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                            <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
                                <h3 className="font-bold text-slate-800 flex items-center gap-2 text-sm md:text-base">
                                    <Trophy size={18} className="text-orange-500" /> Internal Assessment 1 (IIT 1)
                                </h3>
                                <span className="text-[10px] font-bold bg-green-100 text-green-700 px-2 py-1 rounded">RESULT</span>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm min-w-[300px]">
                                    <thead className="text-slate-500 text-xs uppercase bg-slate-50/50">
                                        <tr>
                                            <th className="p-3 pl-4">Subject</th>
                                            <th className="p-3 text-right">Marks</th>
                                            <th className="p-3 pr-4 text-right">Total</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {iit1Results.length === 0 ? (
                                            <tr><td colSpan={3} className="p-8 text-center text-slate-400 font-medium italic">No results published yet.</td></tr>
                                        ) : iit1Results.map((r, i) => (
                                            <tr key={i} className="hover:bg-slate-50">
                                                <td className="p-3 pl-4 font-medium text-slate-700">{r.subject}</td>
                                                <td className="p-3 text-right font-bold text-slate-900">{r.marks}</td>
                                                <td className="p-3 pr-4 text-right text-slate-500">{r.total}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* IIT 2 Results */}
                        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                            <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
                                <h3 className="font-bold text-slate-800 flex items-center gap-2 text-sm md:text-base">
                                    <Trophy size={18} className="text-blue-500" /> Internal Assessment 2 (IIT 2)
                                </h3>
                                <span className="text-[10px] font-bold bg-green-100 text-green-700 px-2 py-1 rounded">RESULT</span>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm min-w-[300px]">
                                    <thead className="text-slate-500 text-xs uppercase bg-slate-50/50">
                                        <tr>
                                            <th className="p-3 pl-4">Subject</th>
                                            <th className="p-3 text-right">Marks</th>
                                            <th className="p-3 pr-4 text-right">Total</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {iit2Results.length === 0 ? (
                                            <tr><td colSpan={3} className="p-8 text-center text-slate-400 font-medium italic">No results published yet.</td></tr>
                                        ) : iit2Results.map((r, i) => (
                                            <tr key={i} className="hover:bg-slate-50">
                                                <td className="p-3 pl-4 font-medium text-slate-700">{r.subject}</td>
                                                <td className="p-3 text-right font-bold text-slate-900">{r.marks}</td>
                                                <td className="p-3 pr-4 text-right text-slate-500">{r.total}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Assignment 1 Results */}
                        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                            <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
                                <h3 className="font-bold text-slate-800 flex items-center gap-2 text-sm md:text-base">
                                    <FileText size={18} className="text-green-500" /> Assignment 1
                                </h3>
                                <span className="text-[10px] font-bold bg-green-100 text-green-700 px-2 py-1 rounded">RESULT</span>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm min-w-[300px]">
                                    <thead className="text-slate-500 text-xs uppercase bg-slate-50/50">
                                        <tr>
                                            <th className="p-3 pl-4">Subject</th>
                                            <th className="p-3 text-right">Marks</th>
                                            <th className="p-3 pr-4 text-right">Total</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {assign1Results.length === 0 ? (
                                            <tr><td colSpan={3} className="p-8 text-center text-slate-400 font-medium italic">No results published yet.</td></tr>
                                        ) : assign1Results.map((r, i) => (
                                            <tr key={i} className="hover:bg-slate-50">
                                                <td className="p-3 pl-4 font-medium text-slate-700">{r.subject}</td>
                                                <td className="p-3 text-right font-bold text-slate-900">{r.marks}</td>
                                                <td className="p-3 pr-4 text-right text-slate-500">{r.total}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Assignment 2 Results */}
                        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                            <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
                                <h3 className="font-bold text-slate-800 flex items-center gap-2 text-sm md:text-base">
                                    <FileText size={18} className="text-purple-500" /> Assignment 2
                                </h3>
                                <span className="text-[10px] font-bold bg-green-100 text-green-700 px-2 py-1 rounded">RESULT</span>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm min-w-[300px]">
                                    <thead className="text-slate-500 text-xs uppercase bg-slate-50/50">
                                        <tr>
                                            <th className="p-3 pl-4">Subject</th>
                                            <th className="p-3 text-right">Marks</th>
                                            <th className="p-3 pr-4 text-right">Total</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {assign2Results.length === 0 ? (
                                            <tr><td colSpan={3} className="p-8 text-center text-slate-400 font-medium italic">No results published yet.</td></tr>
                                        ) : assign2Results.map((r, i) => (
                                            <tr key={i} className="hover:bg-slate-50">
                                                <td className="p-3 pl-4 font-medium text-slate-700">{r.subject}</td>
                                                <td className="p-3 text-right font-bold text-slate-900">{r.marks}</td>
                                                <td className="p-3 pr-4 text-right text-slate-500">{r.total}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* IIT 1 Schedule */}
                        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                            <div className="p-5 bg-gradient-to-r from-orange-500 to-orange-600 text-white">
                                <h3 className="font-bold text-lg flex items-center gap-2">
                                    <FileClock size={20} /> IIT 1 Exam Schedule
                                </h3>
                                <p className="text-orange-100 text-xs mt-1">September 2024 Series</p>
                            </div>
                            <div className="p-4">
                                {iit1Schedule.length === 0 ? (
                                    <div className="p-8 text-center text-slate-400 italic">No schedule published yet.</div>
                                ) : iit1Schedule.map((exam, i) => (
                                    <div key={i} className="flex items-center gap-4 py-3 border-b border-slate-100 last:border-0">
                                        <div className="bg-orange-50 text-orange-700 font-bold p-2 rounded text-center w-16 text-sm leading-tight border border-orange-100">
                                            {exam.date.split('-')[2]}<br /><span className="text-[10px] font-normal text-slate-500">{new Date(exam.date).toLocaleString('default', { month: 'short' }).toUpperCase()}</span>
                                        </div>
                                        <div className="flex justify-between items-center flex-1">
                                            <div>
                                                <h4 className="font-bold text-slate-800 text-sm">{exam.subject}</h4>
                                                <p className="text-xs text-slate-500">{exam.time} &bull; <span className="text-orange-600 font-medium">{exam.venue}</span></p>
                                            </div>
                                            <span className={\`px-2 py-0.5 rounded text-[10px] font-bold uppercase \${exam.status.color}\`}>
                                                {exam.status.label}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* IIT 2 Schedule */}
                        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                            <div className="p-5 bg-gradient-to-r from-slate-800 to-slate-900 text-white">
                                <h3 className="font-bold text-lg flex items-center gap-2">
                                    <FileClock size={20} /> IIT 2 Exam Schedule
                                </h3>
                                <p className="text-slate-400 text-xs mt-1">October 2024 Series</p>
                            </div>
                            <div className="p-4">
                                {iit2Schedule.length === 0 ? (
                                    <div className="p-8 text-center text-slate-400 italic">No schedule published yet.</div>
                                ) : iit2Schedule.map((exam, i) => (
                                    <div key={i} className="flex items-center gap-4 py-3 border-b border-slate-100 last:border-0">
                                        <div className="bg-slate-100 text-slate-700 font-bold p-2 rounded text-center w-16 text-sm leading-tight border border-slate-200">
                                            {exam.date.split('-')[2]}<br /><span className="text-[10px] font-normal text-slate-500">{new Date(exam.date).toLocaleString('default', { month: 'short' }).toUpperCase()}</span>
                                        </div>
                                        <div className="flex justify-between items-center flex-1">
                                            <div>
                                                <h4 className="font-bold text-slate-800 text-sm">{exam.subject}</h4>
                                                <p className="text-xs text-slate-500">{exam.time} &bull; <span className="text-slate-600 font-medium">{exam.venue}</span></p>
                                            </div>
                                            <span className={\`px-2 py-0.5 rounded text-[10px] font-bold uppercase \${exam.status.color}\`}>
                                                {exam.status.label}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Semester Schedule */}
                        {semesterSchedule.length > 0 && (
                            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden lg:col-span-2">
                                <div className="p-5 bg-gradient-to-r from-blue-600 to-blue-700 text-white">
                                    <h3 className="font-bold text-lg flex items-center gap-2">
                                        <FileClock size={20} /> Semester Exam Schedule
                                    </h3>
                                    <p className="text-blue-100 text-xs mt-1">Final Examinations</p>
                                </div>
                                <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-x-6">
                                    {semesterSchedule.map((exam, i) => (
                                        <div key={i} className="flex items-center gap-4 py-3 border-b border-slate-100 last:border-0">
                                            <div className="bg-blue-50 text-blue-700 font-bold p-2 rounded text-center w-16 text-sm leading-tight border border-blue-100">
                                                {exam.date.split('-')[2]}<br /><span className="text-[10px] font-normal text-slate-500">{new Date(exam.date).toLocaleString('default', { month: 'short' }).toUpperCase()}</span>
                                            </div>
                                            <div className="flex justify-between items-center flex-1">
                                                <div>
                                                    <h4 className="font-bold text-slate-800 text-sm">{exam.subject}</h4>
                                                    <p className="text-xs text-slate-500">{formatTo12H(exam.time)} &bull; <span className="text-blue-600 font-medium">{exam.venue}</span></p>
                                                </div>
                                                <span className={\`px-2 py-0.5 rounded text-[10px] font-bold uppercase \${exam.status.color}\`}>
                                                    {exam.status.label}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="bg-blue-50 border border-blue-200 p-4 rounded-xl flex items-start gap-3">
                        <AlertCircle className="text-blue-600 shrink-0" size={20} />
                        <div>
                            <h4 className="text-sm font-bold text-blue-800">Exam Instructions</h4>
                            <ul className="text-xs text-blue-700 mt-1 list-disc pl-4 space-y-1">
                                <li>Students must carry their ID cards and Hall Tickets.</li>
                                <li>Reporting time is 15 minutes before the exam starts.</li>
                                <li>Mobile phones and smartwatches are strictly prohibited in the exam hall.</li>
                            </ul>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};`;

const newContent = before + newSection + "\n\n// --- FEES" + after;
fs.writeFileSync(path, newContent, 'utf8');

const newLines = newContent.split('\n');
console.log('Done! Total lines:', newLines.length);
// Verify structure
for (let i = 0; i < newLines.length; i++) {
    if (newLines[i].includes("activeTab === 'RESULTS'")) {
        console.log('Ternary at line:', i + 1);
    }
    if (newLines[i].includes('// --- FEES')) {
        console.log('Fees section at line:', i + 1);
        // Show 3 lines after
        for (let j = i; j < Math.min(i + 5, newLines.length); j++) {
            console.log(j + 1, newLines[j].substring(0, 60));
        }
    }
}
