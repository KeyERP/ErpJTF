const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

async function seedAdmin() {
    console.log(`🚀 Seeding Admin User...`);
    console.log(`📍 DB: ${process.env.DB_NAME || 'vis_erp_db'} on ${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || 3306}`);

    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            port: Number(process.env.DB_PORT || 3306),
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_NAME || 'vis_erp_db'
        });

        const email = 'admin@viserp.io';
        const password = 'admin123';
        const hashedPassword = await bcrypt.hash(password, 10);

        // Check if user exists
        const [rows] = await connection.query('SELECT id FROM users WHERE email = ?', [email]);

        if (rows.length > 0) {
            console.log(`🔄 Updating existing admin user: ${email}`);
            await connection.query(
                'UPDATE users SET password = ?, role = ? WHERE email = ?',
                [hashedPassword, 'admin', email]
            );
        } else {
            console.log(`✨ Creating new admin user: ${email}`);
            await connection.query(
                'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
                ['System Admin', email, hashedPassword, 'admin']
            );
        }

        console.log(`✅ Admin user ready!`);
        console.log(`📧 Email: ${email}`);
        console.log(`🔑 Password: ${password}`);

        await connection.end();
    } catch (error) {
        console.error(`❌ Error seeding admin:`, error.message);
    }
}

seedAdmin();
