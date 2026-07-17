const mysql = require('mysql2/promise');
require('dotenv').config();

async function migrate() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'vis_erp_db'
    });

    console.log("Creating tables for Demand Forecasting module (separated from Distribution)...");

    try {
        // 1. Forecast Requests Header
        await connection.query(`
            CREATE TABLE IF NOT EXISTS forecast_requests (
                id bigint(20) NOT NULL AUTO_INCREMENT,
                request_number varchar(50) NOT NULL UNIQUE,
                user_id bigint(20) NOT NULL,
                status enum('Pending', 'Approved', 'Rejected', 'Processed') DEFAULT 'Pending',
                request_date timestamp DEFAULT CURRENT_TIMESTAMP,
                notes text,
                justification text,
                approved_request_type enum('Raw Material', 'Procurement'),
                approved_at datetime,
                approved_by int(11),
                created_at timestamp DEFAULT CURRENT_TIMESTAMP,
                updated_at timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                created_by bigint(20),
                updated_by bigint(20),
                deleted_at timestamp NULL,
                PRIMARY KEY (id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        `);
        console.log("forecast_requests table created.");

        // 2. Forecast Request Items
        await connection.query(`
            CREATE TABLE IF NOT EXISTS forecast_request_items (
                id bigint(20) NOT NULL AUTO_INCREMENT,
                request_id bigint(20) NOT NULL,
                item_id bigint(20) NOT NULL,
                quantity decimal(15,2) NOT NULL,
                PRIMARY KEY (id),
                CONSTRAINT fk_forecast_request FOREIGN KEY (request_id) REFERENCES forecast_requests (id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        `);
        console.log("forecast_request_items table created.");

        console.log("Demand Forecasting schema initialized successfully!");
    } catch (err) {
        console.error("Migration failed:", err.message);
    } finally {
        await connection.end();
    }
}

migrate();
