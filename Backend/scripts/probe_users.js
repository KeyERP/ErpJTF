const db = require('../src/config/db');

async function checkUsers() {
    try {
        const [users] = await db.query('SELECT id, name, email, role, is_active FROM users');
        console.log('Users:', users);
    } catch (e) {
        console.error('Error listing users:', e);
    } finally {
        process.exit(0);
    }
}

checkUsers();
