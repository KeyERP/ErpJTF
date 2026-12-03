const mysql = require('mysql2/promise');
require('dotenv').config();

async function testSupplierFields() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'vis_erp_db'
    });

    try {
        console.log('Testing insert of a supplier with new fields...');
        const testCode = `SUP-TEST-${Date.now().toString().slice(-4)}`;
        const [result] = await connection.query(`
            INSERT INTO suppliers (
                supplier_code, supplier_name, business_organization_type,
                supplier_product_type, supply_role, supplier_email, is_active
            ) VALUES (?, ?, ?, ?, ?, ?, 1)
        `, [
            testCode,
            'Apex Materials Ltd',
            'Private Limited Companies (Pvt Ltd)',
            'Metals & Metallurgy',
            'Sole Agent',
            `apex_${Date.now()}@example.com`
        ]);

        const insertId = result.insertId;
        console.log(`Inserted test supplier ID: ${insertId}`);

        const [rows] = await connection.query('SELECT id, supplier_code, supplier_name, business_organization_type, supplier_product_type, supply_role FROM suppliers WHERE id = ?', [insertId]);
        console.log('Retrieved test supplier row:', rows[0]);

        // Cleanup test supplier
        await connection.query('DELETE FROM suppliers WHERE id = ?', [insertId]);
        console.log('Test record cleaned up. Verification SUCCESSFUL!');
    } catch (err) {
        console.error('Verification failed:', err);
    } finally {
        await connection.end();
    }
}

testSupplierFields();
