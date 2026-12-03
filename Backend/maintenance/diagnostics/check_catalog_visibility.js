const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const mysql = require('mysql2/promise');
const StockItemModel = require('../../src/modules/master/stockItem/stockItem.model');
const crmService = require('../../src/modules/crm/crm.service');

async function run() {
    const config = {
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        port: process.env.DB_PORT
    };
    
    try {
        const stocks = await StockItemModel.findAll();
        console.log('TOTAL_STOCKS_MODEL:', stocks.length);
        
        for (const s of stocks) {
            const resolved = await crmService.resolvePrice(s.id, null, false);
            console.log(`ITEM_ID: ${s.id}, DESC: ${s.description.padEnd(20)}, VISIBLE: ${!!resolved}`);
        }
    } catch(err) {
        console.error(err);
    } finally {
        process.exit();
    }
}
run();
