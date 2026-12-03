const fs = require('fs');
const path = require('path');

function main() {
  const sqlPath = path.join(__dirname, '..', '..', 'vis_erp_db.sql');
  if (!fs.existsSync(sqlPath)) {
    console.error('SQL dump file not found at:', sqlPath);
    return;
  }

  const sqlContent = fs.readFileSync(sqlPath, 'utf8');
  const regex = /CREATE TABLE `(\w+)`/g;
  const tables = [];
  let match;

  while ((match = regex.exec(sqlContent)) !== null) {
    tables.push(match[1]);
  }

  console.log('Tables found in SQL dump:');
  console.log(JSON.stringify(tables, null, 2));
}

main();
