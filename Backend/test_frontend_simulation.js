const db = require('./src/config/db');

async function testFrontendPayload() {
    // This payload mimics exactly what the form will now send
    // Notice: NO employee_reg_no (should be auto-gen)
    // Notice: NO employee_status (should default to 1)
    const payload = {
        employee_fullname: 'Test User 3', // Corrected field name
        employee_epf_no: '125',
        employee_name_with_initial: 'T. User 3',
        residential_address_line1: '789 Street',
        date_of_birth: '1995-05-05',
        gender: 'F',
        civil_status: 'Married',
        employee_nic_no: '111222333V',
        employee_mobile_number: '0777999888',
        employee_type_id: 2,
        section_id: 1,
        department_id: 1,
        join_date: '2025-02-01',
        designation: 'QA',
        role_id: 1,
        // employee_status omitted
    };

    try {
        console.log("🚀 Testing insert with frontend-like payload...");
        const [result] = await db.query("INSERT INTO employees SET ?", [payload]);
        console.log('✅ Success! Inserted ID:', result.insertId);

        // Fetch to verify defaults
        const [rows] = await db.query("SELECT * FROM employees WHERE id = ?", [result.insertId]);
        console.log("📝 Verifying defaults:");
        console.log("   employee_reg_no:", rows[0].employee_reg_no || "❌ MISSING (Auto-gen failed?)");
        console.log("   employee_status:", rows[0].employee_status);
        console.log("   created_at:", rows[0].created_at);

    } catch (err) {
        console.error('❌ Error:', err.message);
    } finally {
        process.exit();
    }
}

testFrontendPayload();
