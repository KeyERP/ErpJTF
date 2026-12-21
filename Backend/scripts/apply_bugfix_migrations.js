const db = require('../src/config/db');

async function run() {
    console.log("Starting bugfix migrations...");

    // 1. Check & add salesman_code to users table
    const [userCols] = await db.query("SHOW COLUMNS FROM users LIKE 'salesman_code'");
    if (userCols.length === 0) {
        console.log("Adding salesman_code column to users table...");
        await db.query("ALTER TABLE users ADD COLUMN salesman_code VARCHAR(50) DEFAULT NULL UNIQUE AFTER role");
        console.log("Added salesman_code to users.");
    } else {
        console.log("users.salesman_code column already exists.");
    }

    // 2. Check & add salesman_number to agents table
    const [agentCols] = await db.query("SHOW COLUMNS FROM agents LIKE 'salesman_number'");
    if (agentCols.length === 0) {
        console.log("Adding salesman_number column to agents table...");
        await db.query("ALTER TABLE agents ADD COLUMN salesman_number VARCHAR(50) DEFAULT NULL AFTER agent_code");
        console.log("Added salesman_number to agents.");
    } else {
        console.log("agents.salesman_number column already exists.");
    }

    // 3. Assign Suthan (id = 1) -> SM-022
    console.log("Assigning SM-022 to Admin Suthan...");
    await db.query("UPDATE users SET salesman_code = 'SM-022' WHERE id = 1");

    // 4. Assign sequential salesman codes to other users
    const [allUsers] = await db.query("SELECT id, name, role FROM users WHERE id != 1 ORDER BY id ASC");
    let seq = 1;
    for (const u of allUsers) {
        if (seq === 22) seq++; // Skip SM-022 as it is reserved for Suthan
        const code = `SM-${String(seq).padStart(3, '0')}`;
        await db.query("UPDATE users SET salesman_code = ? WHERE id = ?", [code, u.id]);
        seq++;
    }
    console.log(`Assigned unique salesman codes to ${allUsers.length} users.`);

    // 5. Sync agents.salesman_number from their user's salesman_code
    await db.query(`
        UPDATE agents a
        JOIN users u ON a.user_id = u.id
        SET a.salesman_number = u.salesman_code
    `);
    console.log("Synced agents.salesman_number with users.salesman_code.");

    // Print agents with their assigned codes
    const [agents] = await db.query("SELECT id, agent_code, agent_name, salesman_number FROM agents");
    console.log("Current agents:", agents);

    // 6. Ensure unique index on invoice.invoice_number
    console.log("Checking duplicate invoices...");
    const [dupes] = await db.query(`
        SELECT invoice_number, COUNT(*) as c 
        FROM invoice 
        WHERE deleted_at IS NULL 
        GROUP BY invoice_number 
        HAVING c > 1
    `);

    if (dupes.length > 0) {
        console.log("Found duplicate invoice numbers in DB:", dupes);
        // Rename any accidental duplicate rows
        for (const d of dupes) {
            const [rows] = await db.query(
                "SELECT id FROM invoice WHERE invoice_number = ? AND deleted_at IS NULL ORDER BY id ASC",
                [d.invoice_number]
            );
            // keep the first, append -DUP-id to the others
            for (let i = 1; i < rows.length; i++) {
                const dupId = rows[i].id;
                const newNo = `${d.invoice_number}-DUP-${dupId}`;
                await db.query("UPDATE invoice SET invoice_number = ? WHERE id = ?", [newNo, dupId]);
                console.log(`Renamed duplicate invoice id ${dupId} to ${newNo}`);
            }
        }
    }

    // Check if unique index exists on invoice
    const [indexes] = await db.query("SHOW INDEX FROM invoice WHERE Column_name = 'invoice_number' AND Non_unique = 0");
    if (indexes.length === 0) {
        console.log("Adding UNIQUE index to invoice(invoice_number)...");
        await db.query("ALTER TABLE invoice ADD UNIQUE KEY unique_invoice_number (invoice_number)");
        console.log("Added UNIQUE index to invoice(invoice_number).");
    } else {
        console.log("invoice.invoice_number already has a UNIQUE index.");
    }

    console.log("Migration completed successfully.");
    process.exit(0);
}

run().catch(err => {
    console.error("Migration error:", err);
    process.exit(1);
});
