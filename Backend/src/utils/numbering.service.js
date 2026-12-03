const db = require('../config/db');

const NumberingService = {
    /**
     * Generates a gap-less sequential number for a given document type.
     * Format: PRE-YYYY-SEQUENCE (e.g., INV-2024-00001)
     * Uses a transaction with FOR UPDATE to ensure uniqueness and no gaps.
     * @param {string} type - 'invoice', 'credit_note', etc.
     * @param {string} prefix - Prefix string (e.g., 'INV')
     * @param {object} connection - Existing DB connection for transaction
     */
    generateNextNumber: async (type, prefix, connection) => {
        const year = new Date().getFullYear();
        const sequenceTable = 'document_sequences';

        // Ensure sequence table exists (idempotent check, usually handled in migration)
        // For now, we assume a table or we just query the document table directly.
        // Direct query on document table is risky for gaps if deletes happen (but Posted invoices aren't deleted).
        // Best approach for IRD compliance: A dedicated counters table.

        // Let's create the table on the fly if it doesn't exist? No, better to stick to standard pattern.
        // We will assume we query the latest number from the table itself for now, 
        // OR we create a sequences table. 

        // Strategy: Query max number from the table using proper regex or substring.
        // But "Gap-less" implies if 002 fails, we retry? 
        // Actually, for simple implementation: Lock table, get max, increment, insert.

        // Let's use the provided connection to lock.
        const mapping = {
            'invoice': { table: 'invoice', field: 'invoice_number' },
            'credit_note': { table: 'credit_notes', field: 'credit_note_no' },
            'srm_request': { table: 'srm2_requests', field: 'request_number' },
            'purchase_order': { table: 'srm2_purchase_orders', field: 'po_number' },
            'forecast_request': { table: 'forecast_requests', field: 'request_number' },
            'material_request': { table: 'production_material_requests', field: 'mr_number' },
            'internal_issue': { table: 'production_internal_issues', field: 'iid_number' },
            'job_order': { table: 'production_job_orders', field: 'jo_number' },
            'fgrn': { table: 'production_fgrns', field: 'fgrn_number' },
            'demand_request': { table: 'dd_requests', field: 'request_number' },
            'procurement_request': { table: 'procurement_requests', field: 'pr_number' },
            'rfq': { table: 'procurement_rfqs', field: 'rfq_number' }
        };

        const config = mapping[type] || mapping['invoice'];
        const tableName = config.table;
        const fieldName = config.field;

        const [rows] = await connection.query(
            `SELECT ${fieldName} FROM ${tableName} 
             WHERE ${fieldName} LIKE ? 
             ORDER BY id DESC LIMIT 1 FOR UPDATE`,
            [`${prefix}-${year}-%`]
        );

        let nextSeq = 1;
        if (rows.length > 0) {
            const lastNum = rows[0][fieldName];
            const parts = lastNum.split('-'); // INV, 2024, 00001
            if (parts.length === 3) {
                nextSeq = parseInt(parts[2], 10) + 1;
            }
        }

        return `${prefix}-${year}-${String(nextSeq).padStart(5, '0')}`;
    }
};

module.exports = NumberingService;
