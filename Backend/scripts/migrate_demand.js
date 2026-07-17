const db = require("../src/config/db");

async function updateSchema() {
    try {
        console.log("Updating dd_requests table...");
        
        // Add justification
        await db.query("ALTER TABLE dd_requests ADD COLUMN justification TEXT AFTER notes");
        console.log("Added justification column.");

        // Add approved_request_type
        await db.query("ALTER TABLE dd_requests ADD COLUMN approved_request_type ENUM('Raw Material', 'Procurement') AFTER justification");
        console.log("Added approved_request_type column.");

        // Add approved_at
        await db.query("ALTER TABLE dd_requests ADD COLUMN approved_at DATETIME AFTER approved_request_type");
        console.log("Added approved_at column.");

        // Add approved_by
        await db.query("ALTER TABLE dd_requests ADD COLUMN approved_by INT AFTER approved_at");
        console.log("Added approved_by column.");

        console.log("Schema updated successfully!");
        process.exit(0);
    } catch (error) {
        console.error("Error updating schema:", error);
        process.exit(1);
    }
}

updateSchema();
