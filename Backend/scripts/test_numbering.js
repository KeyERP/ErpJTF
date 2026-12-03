const db = require('../src/config/db');
const NumberingService = require('../src/utils/numbering.service');

async function test() {
    const connection = await db.getConnection();
    try {
        const num = await NumberingService.generateNextNumber('forecast_request', 'FCREQ', connection);
        console.log('Next Number:', num);
    } catch (err) {
        console.error(err);
    } finally {
        connection.release();
        process.exit(0);
    }
}

test();
