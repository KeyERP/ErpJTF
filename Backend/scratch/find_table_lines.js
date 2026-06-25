const fs = require('fs');
const path = require('path');

function main() {
  const sqlPath = path.join(__dirname, '..', '..', 'vis_erp_db.sql');
  if (!fs.existsSync(sqlPath)) {
    console.error('SQL dump file not found at:', sqlPath);
    return;
  }

  const lines = fs.readFileSync(sqlPath, 'utf8').split('\n');
  let startLine = -1;
  let endLine = -1;

  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('CREATE TABLE `customer_payment_updates`')) {
      startLine = i + 1;
    }
    if (startLine !== -1 && lines[i].startsWith(') ENGINE=')) {
      endLine = i + 1;
      break;
    }
  }

  console.log(`Table customer_payment_updates: Start line ${startLine}, End line ${endLine}`);
  if (startLine !== -1 && endLine !== -1) {
    for (let j = startLine - 1; j < endLine; j++) {
      console.log(`${j + 1}: ${lines[j]}`);
    }
  }
}

main();
