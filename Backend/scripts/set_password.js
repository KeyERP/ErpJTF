const db = require('../src/config/db');
const bcrypt = require('bcryptjs');

async function setPassword() {
    try {
        const hashedPassword = await bcrypt.hash('admin123', 10);
        await db.query('UPDATE users SET password = ? WHERE email = ?', [hashedPassword, 'suthan@gmail.com']);
        console.log('Password updated successfully for suthan@gmail.com');
    } catch (e) {
        console.error('Error updating password:', e);
    } finally {
        process.exit(0);
    }
}

setPassword();
