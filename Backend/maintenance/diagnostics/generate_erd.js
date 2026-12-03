const fs = require('fs');
const path = require('path');

const schemaPath = path.join(__dirname, '../backups/schema.json');
const schemaData = JSON.parse(fs.readFileSync(schemaPath, 'utf8'));

// Filter only inventory related tables
const inventoryTables = [
    'stock_items', 'stock_balances', 'stock_transactions', 
    'inventory_issues', 'inventory_issue_items', 
    'warehouses', 'locations', 'inventory_grn', 
    'inventory_grn_items', 'inventory_adjustments', 
    'inventory_transfers'
];

let mermaid = "```mermaid\nerDiagram\n";

for (const tableName of inventoryTables) {
    if (schemaData[tableName]) {
        mermaid += `    ${tableName} {\n`;
        schemaData[tableName].forEach(col => {
            // Remove spaces from types for mermaid compatibility
            let safeType = col.Type.replace(/\s+/g, '_').replace(/\(/g, '[').replace(/\)/g, ']');
            mermaid += `        ${safeType} ${col.Field}\n`;
        });
        mermaid += `    }\n`;
    }
}

// Add relationships
mermaid += `
    stock_balances ||--o{ stock_items : "item_id"
    stock_balances ||--o{ warehouses : "warehouse_id"

    stock_transactions ||--o{ stock_items : "item_id"
    stock_transactions ||--o{ warehouses : "from_warehouse_id/to"
    stock_transactions ||--o{ locations : "from_location_id/to"

    inventory_issues ||--o{ warehouses : "from_warehouse_id"
    inventory_issue_items ||--o{ inventory_issues : "issue_id"
    inventory_issue_items ||--o{ stock_items : "item_id"
    
    inventory_grn ||--o{ warehouses : "warehouse_id"
    inventory_grn_items ||--o{ inventory_grn : "grn_id"
    inventory_grn_items ||--o{ stock_items : "item_id"
\`\`\`
`;

const docsDir = path.join(__dirname, '../../../docs');
if (!fs.existsSync(docsDir)) {
    fs.mkdirSync(docsDir, { recursive: true });
}

const mdContent = `# Inventory Management System - Database Schema

This document outlines the Entity-Relationship (ER) diagram for the Inventory Management module.

## ER Diagram
${mermaid}
`;

fs.writeFileSync(path.join(docsDir, 'inventory_schema.md'), mdContent);
console.log(`Successfully generated ${path.join(docsDir, 'inventory_schema.md')}`);
