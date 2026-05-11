const fs = require('fs');
const path = 'c:\\Users\\welcome\\OneDrive\\Desktop\\edunex-erp\\components\\modules\\AdminModules.tsx';
try {
    const content = fs.readFileSync(path, 'utf8').split('\n');
    // Keep lines 1-235 (indices 0-234). slice(0, 235) excludes 235.
    // Resume at line 823 (index 822). slice(822) includes 822.
    const newContent = [...content.slice(0, 235), ...content.slice(822)].join('\n');
    fs.writeFileSync(path, newContent);
    console.log('Fixed file successfully. Total lines:', newContent.split('\n').length);
} catch (e) {
    console.error('Error:', e);
}
