const mysql = require('mysql2/promise');
require('dotenv').config({ path: 'Backend/.env' });

(async () => {
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_NAME || 'vis_erp_db',
            port: Number(process.env.DB_PORT || 3306),
        });

        const testEmail = 'suthan@gmail.com'; // From user's screenshot

        console.log(`Checking for user ${testEmail}...`);
        const [users] = await connection.query('SELECT * FROM users WHERE email = ?', [testEmail]);
        if (users.length === 0) {
            console.log('User not found. Cannot proceed with verification.');
            await connection.end();
            return;
        }
        console.log('User found.');

        console.log('\n--- 1. Testing Forgot Password (sending OTP) ---');
        // We'll simulate the controller action by inserting directly for testing, 
        // OR we can try to call the API but that requires the server to be running.
        // Let's just check the table state after a manual trigger if possible.

        console.log('Please trigger the "Forgot Password" from the UI or run a curl command.');
        console.log('Command: curl -X POST -H "Content-Type: application/json" -d "{\\"email\\":\\"suthan@gmail.com\\"}" http://localhost:8000/api/auth/forgot-password');

        await connection.end();
    } catch (err) {
        console.error('Test Failed:', err.message);
    }
})();
