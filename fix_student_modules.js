const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'components', 'modules', 'StudentModules.tsx');
const content = fs.readFileSync(filePath, 'utf8');
const lines = content.split('\n');

// Lines 215-275 (0-indexed: 214-274) are broken ExamsModule JSX
// We need to replace them with the correct closing structure

const correctExamsModuleClose = `                            </div>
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
                                                <p className="text-xs text-slate-500">{exam.time}</p>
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
                                                <p className="text-xs text-slate-500">{exam.time}</p>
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
                                                    <p className="text-xs text-slate-500">{formatTo12H(exam.time)}</p>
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

// Find the line number of line 215 (0-indexed: 214)
// Line 215 starts with "                            </div>" (closing IIT2's overflow div)
// We need to find the exact line

// Lines are 1-indexed in the file description, 0-indexed in array
// Line 215 = index 214
// Line 275 = index 274

// Check what line 214 (line 215) looks like
console.log('Line 215 content:', JSON.stringify(lines[214]));
console.log('Line 274 content:', JSON.stringify(lines[273]));
console.log('Line 275 content:', JSON.stringify(lines[274]));
console.log('Line 276 content:', JSON.stringify(lines[275]));
console.log('Line 277 content:', JSON.stringify(lines[276]));

// The broken section is lines 215-275 (indices 214-274)
// Replace them with the correct closing

const newLines = [
    ...lines.slice(0, 214),           // lines 1-214 (keep intact)
    ...correctExamsModuleClose.split('\n'), // replacement for lines 215-275
    ...lines.slice(275)               // lines 276+ (rest of file)
];

// Now fix indentation for module-level declarations
// Find the new index where ExamsModule ends (};) and the next section begins
// The rest of file (after ExamsModule) has excessive indentation that needs stripping

// Find where the ExamsModule closing "};" is in the new content
let examsModuleEndIdx = -1;
for (let i = 210; i < newLines.length && i < 400; i++) {
    if (newLines[i].trim() === '};' && i > 270) {
        examsModuleEndIdx = i;
        break;
    }
}
console.log('ExamsModule end index:', examsModuleEndIdx);
console.log('Line after ExamsModule:', JSON.stringify(newLines[examsModuleEndIdx + 1]));
console.log('Line after ExamsModule+2:', JSON.stringify(newLines[examsModuleEndIdx + 2]));

// Strip leading whitespace (more than 0 spaces for module-level code) from lines after ExamsModule
// These lines incorrectly have 20-32 spaces of leading indentation
const fixedLines = newLines.map((line, idx) => {
    if (idx <= examsModuleEndIdx) return line;

    // Count leading spaces
    const match = line.match(/^(\s+)/);
    if (!match) return line;

    const leadingSpaces = match[1].length;

    // Module-level declarations should have 0 leading spaces
    // Component-level code (inside a function) should have 4 spaces
    // JSX inside component return should have 8+ spaces
    // 
    // The problem: everything has 20+ extra spaces prepended
    // We detect this by checking if the line has > 16 spaces and
    // the "logical" content would make more sense with less indentation
    //
    // Strategy: strip exactly 20 spaces from start if >= 20 spaces,
    // as the indentation was added by the failed script

    if (leadingSpaces >= 20) {
        return line.slice(20);
    }

    return line;
});

const result = fixedLines.join('\n');
fs.writeFileSync(filePath, result, 'utf8');
console.log('Done! Fixed StudentModules.tsx');
console.log('Total lines:', fixedLines.length);
