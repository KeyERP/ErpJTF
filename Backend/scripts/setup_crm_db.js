const mysql = require('mysql2/promise');
require('dotenv').config();

const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'vis_erp_db',
    multipleStatements: true
};

async function createCRMTables() {
    let connection;
    try {
        connection = await mysql.createConnection(dbConfig);
        console.log("Connected to database...");

        const schema = `
        CREATE TABLE IF NOT EXISTS \`crm_catalog_items\` (
            \`id\` int(11) NOT NULL AUTO_INCREMENT,
            \`item_id\` int(11) NOT NULL,
            \`is_visible\` tinyint(1) DEFAULT 1,
            \`show_price\` tinyint(1) DEFAULT 1,
            \`display_order\` int(11) DEFAULT 0,
            \`override_price_default\` decimal(10,2) DEFAULT NULL,
            \`created_by\` int(11) DEFAULT NULL,
            \`updated_by\` int(11) DEFAULT NULL,
            \`deleted_by\` int(11) DEFAULT NULL,
            \`created_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
            \`updated_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            \`deleted_at\` timestamp NULL DEFAULT NULL,
            PRIMARY KEY (\`id\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

        CREATE TABLE IF NOT EXISTS \`crm_price_rules\` (
            \`id\` int(11) NOT NULL AUTO_INCREMENT,
            \`item_id\` int(11) NOT NULL,
            \`customer_id\` int(11) DEFAULT NULL,
            \`priority\` int(11) DEFAULT 0,
            \`price\` decimal(10,2) NOT NULL,
            \`start_date\` datetime DEFAULT NULL,
            \`end_date\` datetime DEFAULT NULL,
            \`created_by\` int(11) DEFAULT NULL,
            \`updated_by\` int(11) DEFAULT NULL,
            \`deleted_by\` int(11) DEFAULT NULL,
            \`created_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
            \`updated_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            \`deleted_at\` timestamp NULL DEFAULT NULL,
            PRIMARY KEY (\`id\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

        CREATE TABLE IF NOT EXISTS \`crm_purchase_requests\` (
            \`id\` int(11) NOT NULL AUTO_INCREMENT,
            \`request_number\` varchar(50) DEFAULT NULL,
            \`customer_id\` int(11) DEFAULT 0,
            \`status\` varchar(50) DEFAULT 'Draft',
            \`total_amount\` decimal(10,2) DEFAULT 0.00,
            \`sales_order_id\` int(11) DEFAULT NULL,
            \`created_by\` int(11) DEFAULT NULL,
            \`updated_by\` int(11) DEFAULT NULL,
            \`deleted_by\` int(11) DEFAULT NULL,
            \`created_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
            \`updated_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            \`deleted_at\` timestamp NULL DEFAULT NULL,
            PRIMARY KEY (\`id\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

        CREATE TABLE IF NOT EXISTS \`crm_request_items\` (
            \`id\` int(11) NOT NULL AUTO_INCREMENT,
            \`request_id\` int(11) NOT NULL,
            \`item_id\` int(11) NOT NULL,
            \`quantity\` decimal(10,2) NOT NULL,
            \`quoted_price\` decimal(10,2) DEFAULT 0.00,
            \`final_price\` decimal(10,2) DEFAULT 0.00,
            \`created_by\` int(11) DEFAULT NULL,
            \`updated_by\` int(11) DEFAULT NULL,
            \`deleted_by\` int(11) DEFAULT NULL,
            \`created_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
            \`updated_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            \`deleted_at\` timestamp NULL DEFAULT NULL,
            PRIMARY KEY (\`id\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        `;

        await connection.query(schema);
        console.log("CRM Tables Created Successfully.");

    } catch (err) {
        console.error("Error creating tables:", err);
    } finally {
        if (connection) await connection.end();
    }
}

createCRMTables();
