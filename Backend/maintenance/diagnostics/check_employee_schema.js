const db = require('../../src/config/db');

(async () => {
    try {
        const [columns] = await db.query("SHOW COLUMNS FROM employees");
        console.log("COLUMNS IN employees TABLE:");
        console.log(JSON.stringify(columns.map(c => c.Field), null, 2));
        process.exit(0);
    } catch (err) {
        console.error("Error:", err.message);
        process.exit(1);
    }
})();
