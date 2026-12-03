const db = require("../../src/config/db");

(async () => {
    try {
        console.log("Adding role column to users table...");
        await db.query("ALTER TABLE users ADD COLUMN role VARCHAR(50) DEFAULT 'user'");
        console.log("Column 'role' added successfully.");
    } catch (err) {
        if (err.code === 'ER_DUP_FIELDNAME') {
            console.log("Column 'role' already exists.");
        } else {
            console.error("Error adding column:", err.message);
        }
    } finally {
        process.exit();
    }
})();
