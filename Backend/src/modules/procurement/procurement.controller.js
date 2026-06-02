const db = require('../../config/db');
const NumberingService = require('../../utils/numbering.service');

class ProcurementController {
    
    // 1. Get Pending MRFs and Demand Forecasts to combine
    static async getPendingRequests(req, res) {
        try {
            // Fetch MRF Items from Approved MRFs
            const mrfQuery = `
                SELECT 
                    mri.id as item_ref_id,
                    mr.mr_number as source_number,
                    'MRF' as source_type,
                    mri.stock_item_id,
                    si.description,
                    si.unit as uom,
                    mri.quantity
                FROM production_material_request_items mri
                JOIN production_material_requests mr ON mri.mr_id = mr.id
                JOIN stock_items si ON mri.stock_item_id = si.id
                WHERE mr.status = 'Approved' OR mr.status = 'Draft' -- Assuming Draft for testing if Approved not used widely
            `;
            const [mrfItems] = await db.query(mrfQuery);

            // Fetch Demand Forecast Items
            const dfQuery = `
                SELECT 
                    df.id as item_ref_id,
                    df.forecast_period as source_number,
                    'DemandForecast' as source_type,
                    df.item_id as stock_item_id,
                    si.description,
                    si.unit as uom,
                    df.final_adjusted_qty as quantity
                FROM demand_forecasts df
                JOIN stock_items si ON df.item_id = si.id
                WHERE df.status = 'Approved'
            `;
            const [dfItems] = await db.query(dfQuery);

            res.json({ success: true, data: [...mrfItems, ...dfItems] });
        } catch (error) {
            console.error('Error fetching pending requests:', error);
            res.status(500).json({ success: false, message: error.message });
        }
    }

    // 2. Create PRF
    static async createPRF(req, res) {
        const connection = await db.getConnection();
        await connection.beginTransaction();
        try {
            const { justification, items } = req.body;
            const userId = req.user ? req.user.id : null;

            if (!items || !Array.isArray(items) || items.length === 0) {
                return res.status(400).json({ success: false, message: 'Items are required' });
            }

            const prNumber = await NumberingService.generateNextNumber('procurement_request', 'PRF', connection);

            const [prResult] = await connection.query(
                "INSERT INTO procurement_requests (pr_number, pr_date, justification, status, created_by) VALUES (?, CURDATE(), ?, 'Draft', ?)",
                [prNumber, justification || '', userId]
            );

            const prId = prResult.insertId;

            for (const item of items) {
                await connection.query(
                    "INSERT INTO procurement_request_items (pr_id, stock_item_id, description, uom, quantity, mrf_numbers, demand_forecast_numbers) VALUES (?, ?, ?, ?, ?, ?, ?)",
                    [
                        prId, 
                        item.stock_item_id, 
                        item.description, 
                        item.uom, 
                        item.quantity, 
                        item.mrf_numbers || '', 
                        item.demand_forecast_numbers || ''
                    ]
                );
            }

            await connection.commit();
            res.status(201).json({ success: true, message: 'PRF created successfully', prId, prNumber });
        } catch (error) {
            await connection.rollback();
            console.error('Error creating PRF:', error);
            res.status(500).json({ success: false, message: error.message });
        } finally {
            connection.release();
        }
    }

    // 3. Get all PRFs
    static async getPRFs(req, res) {
        try {
            const [prfs] = await db.query("SELECT * FROM procurement_requests ORDER BY id DESC");
            res.json({ success: true, data: prfs });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }

    // 4. Get PRF by ID
    static async getPRFById(req, res) {
        try {
            const { id } = req.params;
            const [prfs] = await db.query("SELECT * FROM procurement_requests WHERE id = ?", [id]);
            if (prfs.length === 0) return res.status(404).json({ success: false, message: 'PRF not found' });

            const [items] = await db.query(`
                SELECT i.*, s.stock_number
                FROM procurement_request_items i
                JOIN stock_items s ON i.stock_item_id = s.id
                WHERE i.pr_id = ?
            `, [id]);

            res.json({ success: true, data: { ...prfs[0], items } });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }

    // 5. Convert PRF to RFQ
    static async convertToRFQ(req, res) {
        const connection = await db.getConnection();
        await connection.beginTransaction();
        try {
            const { id } = req.params; // pr_id
            const { supplier_id, expected_delivery_date } = req.body;
            const userId = req.user ? req.user.id : null;

            if (!supplier_id) return res.status(400).json({ success: false, message: 'Supplier ID is required' });

            const [prfs] = await connection.query("SELECT * FROM procurement_requests WHERE id = ?", [id]);
            if (prfs.length === 0) throw new Error('PRF not found');

            const rfqNumber = await NumberingService.generateNextNumber('rfq', 'RFQ', connection);

            const [rfqResult] = await connection.query(
                "INSERT INTO procurement_rfqs (rfq_number, rfq_date, pr_id, supplier_id, expected_delivery_date, status, created_by) VALUES (?, CURDATE(), ?, ?, ?, 'Draft', ?)",
                [rfqNumber, id, supplier_id, expected_delivery_date || null, userId]
            );

            const rfqId = rfqResult.insertId;

            // Copy items
            const [items] = await connection.query("SELECT * FROM procurement_request_items WHERE pr_id = ?", [id]);
            for (const item of items) {
                await connection.query(
                    "INSERT INTO procurement_rfq_items (rfq_id, stock_item_id, description, uom, quantity) VALUES (?, ?, ?, ?, ?)",
                    [rfqId, item.stock_item_id, item.description, item.uom, item.quantity]
                );
            }

            // Update PRF status
            await connection.query("UPDATE procurement_requests SET status = 'RFQ Created' WHERE id = ?", [id]);

            await connection.commit();
            res.status(201).json({ success: true, message: 'RFQ created successfully', rfqId, rfqNumber });
        } catch (error) {
            await connection.rollback();
            console.error('Error converting to RFQ:', error);
            res.status(500).json({ success: false, message: error.message });
        } finally {
            connection.release();
        }
    }

    // 6. Get all RFQs
    static async getRFQs(req, res) {
        try {
            const query = `
                SELECT r.*, s.supplier_name, p.pr_number
                FROM procurement_rfqs r
                LEFT JOIN suppliers s ON r.supplier_id = s.id
                LEFT JOIN procurement_requests p ON r.pr_id = p.id
                ORDER BY r.id DESC
            `;
            const [rfqs] = await db.query(query);
            res.json({ success: true, data: rfqs });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }

    // 7. Get RFQ by ID
    static async getRFQById(req, res) {
        try {
            const { id } = req.params;
            const [rfqs] = await db.query(`
                SELECT r.*, s.supplier_name, s.supplier_email, p.pr_number
                FROM procurement_rfqs r
                LEFT JOIN suppliers s ON r.supplier_id = s.id
                LEFT JOIN procurement_requests p ON r.pr_id = p.id
                WHERE r.id = ?
            `, [id]);
            
            if (rfqs.length === 0) return res.status(404).json({ success: false, message: 'RFQ not found' });

            const [items] = await db.query(`
                SELECT i.*, s.stock_number
                FROM procurement_rfq_items i
                JOIN stock_items s ON i.stock_item_id = s.id
                WHERE i.rfq_id = ?
            `, [id]);

            const [evaluations] = await db.query("SELECT * FROM procurement_rfq_evaluations WHERE rfq_id = ?", [id]);

            res.json({ success: true, data: { ...rfqs[0], items, evaluations } });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }

    // 8. Evaluate RFQ
    static async evaluateRFQ(req, res) {
        try {
            const { id } = req.params; // rfq_id
            const { remarks, is_selected, item_prices } = req.body;
            const userId = req.user ? req.user.id : null;

            // Optional: update quoted prices on items
            if (item_prices && Array.isArray(item_prices)) {
                for (const ip of item_prices) {
                    await db.query("UPDATE procurement_rfq_items SET quoted_price = ? WHERE id = ?", [ip.price, ip.id]);
                }
            }

            await db.query(
                "INSERT INTO procurement_rfq_evaluations (rfq_id, evaluation_date, remarks, is_selected, evaluated_by) VALUES (?, CURDATE(), ?, ?, ?)",
                [id, remarks || '', is_selected ? 1 : 0, userId]
            );

            await db.query("UPDATE procurement_rfqs SET status = 'Evaluated' WHERE id = ?", [id]);

            res.json({ success: true, message: 'RFQ evaluated successfully' });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }

    // 9. Send Email (Mock implementation)
    static async sendRFQEmail(req, res) {
        try {
            const { id } = req.params;
            
            // In a real app, use Nodemailer here to send the RFQ details to the supplier's email
            console.log(`Mock: Sending RFQ ID ${id} to supplier email.`);

            await db.query("UPDATE procurement_rfqs SET status = 'Sent' WHERE id = ?", [id]);

            res.json({ success: true, message: 'RFQ sent via email successfully (Mock)' });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }
}

module.exports = ProcurementController;
