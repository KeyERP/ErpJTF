const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const mysql = require('mysql2/promise');

async function run() {
    const config = {
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        port: process.env.DB_PORT
    };
    const db = await mysql.createConnection(config);
    try {
        const [stocks] = await db.query('SELECT count(*) as count FROM stock_items WHERE deleted_at IS NULL');
        const [cat] = await db.query('SELECT count(*) as count FROM crm_catalog_items WHERE is_visible = 1 AND deleted_at IS NULL');
        const [hidden] = await db.query('SELECT count(*) as count FROM crm_catalog_items WHERE is_visible = 0 AND deleted_at IS NULL');
        
        console.log('TOTAL_STOCKS:', stocks[0].count);
        console.log('VISIBLE_IN_CRM:', cat[0].count);
        console.log('HIDDEN_IN_CRM:', hidden[0].count);
        
        const [crm_items] = await db.query('SELECT item_id, is_visible FROM crm_catalog_items WHERE deleted_at IS NULL');
        console.log('CRM_ITEMS:', JSON.stringify(crm_items));
        
    } catch(err) {
        console.error(err);
    } finally {
        await db.end();
        process.exit();
    }
}
run();
