import fs from 'fs';
import path from 'path';

const sourceDir = path.join(process.cwd(), 'src/pages/crm');
const destDir = path.join(process.cwd(), 'src/pages/srm');

if (!fs.existsSync(destDir)) {
    fs.mkdirSync(destDir, { recursive: true });
}

const files = fs.readdirSync(sourceDir);

files.forEach(file => {
    if (file.endsWith('.tsx') || file.endsWith('.ts')) {
        const sourcePath = path.join(sourceDir, file);
        const destPath = path.join(destDir, file);

        let content = fs.readFileSync(sourcePath, 'utf8');

        // Replace references
        content = content.replace(/crmService/g, 'srmService');
        content = content.replace(/crm/g, 'srm');
        content = content.replace(/CRM/g, 'SRM');
        content = content.replace(/customer/g, 'supplier');
        content = content.replace(/Customer/g, 'Supplier');
        content = content.replace(/Customer_id/g, 'Supplier_id');
        content = content.replace(/customer_id/g, 'supplier_id');

        fs.writeFileSync(destPath, content);
        console.log(`Copied and modified ${file}`);
    }
});

console.log('Migration complete!');
