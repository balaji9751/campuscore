const fs = require('fs');
const path = 'c:\\Users\\welcome\\OneDrive\\Desktop\\edunex-erp\\components\\modules\\AdminModules.tsx';
try {
    const content = fs.readFileSync(path, 'utf8').split('\n');
    console.log('Original lines:', content.length);
    const newContent = [...content.slice(0, 235), ...content.slice(822)].join('\n');
    fs.writeFileSync(path, newContent);
    console.log('Fixed file successfully. New lines:', newContent.split('\n').length);
} catch (e) {
    console.error('Error:', e);
}
