const db = require('../src/config/db');

(async () => {
    try {
        console.log("Updating customer email...");
        const [result] = await db.query("UPDATE customers SET email = ? WHERE id = ?", ['test@example.com', 1]);
        console.log("Update result:", result);
        process.exit(0);
    } catch (error) {
        console.error("Update failed:", error);
        process.exit(1);
    }
})();
