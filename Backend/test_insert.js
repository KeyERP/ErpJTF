const db = require('./src/config/db');

async function testInsert() {
    const payload = {
        employee_reg_no: 'TEST-002',
        employee_fullname: 'Test User 2',
        employee_epf_no: '124',
        employee_name_with_initial: 'T. User 2',
        residential_address_line1: '456 Street',
        date_of_birth: '1990-01-01',
        gender: 'M',
        civil_status: 'Single',
        employee_nic_no: '987654321V',
        employee_mobile_number: '0777123456',
        employee_type_id: 1,
        section_id: 1,
        department_id: 1,
        join_date: '2025-01-01',
        designation: 'Dev',
        role_id: 1,
        employee_status: 1
    };

    try {
        const [result] = await db.query("INSERT INTO employees SET ?", [payload]);
        console.log('✅ Success! Inserted ID:', result.insertId);
    } catch (err) {
        console.error('❌ Error:', err.message);
    } finally {
        process.exit();
    }
}

testInsert();
