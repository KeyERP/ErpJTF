const db = require('../src/config/db');

(async () => {
    try {
        console.log("Checking for email column...");
        try {
            await db.query("SELECT email FROM customers LIMIT 1");
            console.log("Email column already exists.");
        } catch (e) {
            console.log("Adding email column...");
            await db.query("ALTER TABLE customers ADD COLUMN email VARCHAR(255) NULL");
            console.log("Email column added.");
        }
        process.exit(0);
    } catch (error) {
        console.error("Migration failed:", error);
        process.exit(1);
    }
})();
