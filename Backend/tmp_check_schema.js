const mysql = require('mysql2/promise');
require('dotenv').config();

const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'vis_erp_db'
};

async function checkSchema() {
    let connection;
    try {
        connection = await mysql.createConnection(dbConfig);
        const [stockItemsCols] = await connection.query("SHOW COLUMNS FROM stock_items");
        console.log("--- stock_items columns ---");
        console.log(JSON.stringify(stockItemsCols, null, 2));

        const [catalogItemsCols] = await connection.query("SHOW COLUMNS FROM crm_catalog_items");
        console.log("\n--- crm_catalog_items columns ---");
        console.log(JSON.stringify(catalogItemsCols, null, 2));

        const [catalogItems] = await connection.query("SELECT * FROM crm_catalog_items");
        console.log("\n--- crm_catalog_items data ---");
        console.log(JSON.stringify(catalogItems, null, 2));

    } catch (err) {
        console.error("Error:", err);
    } finally {
        if (connection) await connection.end();
    }
}

checkSchema();
