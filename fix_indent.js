const fs = require('fs');
const path = require('path');

const filePath = path.join(process.cwd(), 'components/modules/StudentModules.tsx');
const content = fs.readFileSync(filePath, 'utf8');
const lines = content.split('\n');

let inCorruptedZone = false;
const fixedLines = lines.map((line, index) => {
    // The corruption starts after the ExamsModule content we just restored.
    // Let's look for the start of the Fees & Payments section or similar.
    // Actually, we can just detect the first line after line 200 that has 20+ spaces.
    if (index > 200 && line.startsWith(' '.repeat(20))) {
        inCorruptedZone = true;
    }

    if (inCorruptedZone) {
        // Strip exactly 32 spaces if they exist, otherwise strip as many as possible up to 32
        const match = line.match(/^(\s+)/);
        if (match) {
            const spaceCount = match[1].length;
            const toStrip = Math.min(spaceCount, 32);
            return line.substring(toStrip);
        }
    }
    return line;
});

fs.writeFileSync(filePath, fixedLines.join('\n'));
console.log('Fixed indentation in StudentModules.tsx');
