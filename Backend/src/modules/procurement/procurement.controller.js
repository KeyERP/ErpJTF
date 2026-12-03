const db = require('../../config/db');
const NumberingService = require('../../utils/numbering.service');

class ProcurementController {
    
    static async getPendingRequests(req, res) {
        try {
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
                WHERE mr.status = 'Approved' OR mr.status = 'Draft'
            `;
            const [mrfItems] = await db.query(mrfQuery);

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
            res.status(500).json({ success: false, message: error.message });
        }
    }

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
                "INSERT INTO procurement_requests (pr_number, pr_date, justification, status, approval_status, created_by) VALUES (?, CURDATE(), ?, 'Draft', 'Pending', ?)",
                [prNumber, justification || '', userId]
            );

            const prId = prResult.insertId;

            for (const item of items) {
                await connection.query(
                    "INSERT INTO procurement_request_items (pr_id, stock_item_id, description, uom, quantity, mrf_numbers, demand_forecast_numbers) VALUES (?, ?, ?, ?, ?, ?, ?)",
                    [prId, item.stock_item_id, item.description, item.uom, item.quantity, item.mrf_numbers || '', item.demand_forecast_numbers || '']
                );
            }

            await connection.commit();
            res.status(201).json({ success: true, message: 'PRF created successfully', prId, prNumber });
        } catch (error) {
            await connection.rollback();
            res.status(500).json({ success: false, message: error.message });
        } finally {
            connection.release();
        }
    }

    static async approvePRF(req, res) {
        try {
            const { id } = req.params;
            const { status } = req.body;
            if (req.user.role !== 'admin') {
                return res.status(403).json({ success: false, message: 'Only admins can approve PRF' });
            }
            await db.query("UPDATE procurement_requests SET approval_status = ?, approved_by = ? WHERE id = ?", [status, req.user.id, id]);
            res.json({ success: true, message: `PRF ${status} successfully` });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }

    static async getPRFs(req, res) {
        try {
            const [prfs] = await db.query("SELECT * FROM procurement_requests ORDER BY id DESC");
            res.json({ success: true, data: prfs });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }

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

    static async convertToRFQ(req, res) {
        const connection = await db.getConnection();
        await connection.beginTransaction();
        try {
            const { id } = req.params; // pr_id
            const { supplier_ids, expected_delivery_date } = req.body;
            const userId = req.user ? req.user.id : null;

            if (!supplier_ids || !Array.isArray(supplier_ids) || supplier_ids.length === 0) {
                throw new Error('Supplier IDs array is required');
            }

            const [prfs] = await connection.query("SELECT * FROM procurement_requests WHERE id = ?", [id]);
            if (prfs.length === 0) throw new Error('PRF not found');
            if (prfs[0].approval_status !== 'Approved') throw new Error('PRF must be Approved first');

            const rfqNumber = await NumberingService.generateNextNumber('rfq', 'RFQ', connection);

            const [rfqResult] = await connection.query(
                "INSERT INTO procurement_rfqs (rfq_number, rfq_date, pr_id, status, approval_status, created_by) VALUES (?, CURDATE(), ?, 'Draft', 'Pending', ?)",
                [rfqNumber, id, userId]
            );

            const rfqId = rfqResult.insertId;

            for (const sid of supplier_ids) {
                await connection.query(
                    "INSERT INTO procurement_rfq_suppliers (rfq_id, supplier_id, expected_delivery_date) VALUES (?, ?, ?)",
                    [rfqId, sid, expected_delivery_date || null]
                );
            }

            const [items] = await connection.query("SELECT * FROM procurement_request_items WHERE pr_id = ?", [id]);
            for (const item of items) {
                await connection.query(
                    "INSERT INTO procurement_rfq_items (rfq_id, stock_item_id, description, uom, quantity) VALUES (?, ?, ?, ?, ?)",
                    [rfqId, item.stock_item_id, item.description, item.uom, item.quantity]
                );
            }

            await connection.query("UPDATE procurement_requests SET status = 'RFQ Created' WHERE id = ?", [id]);

            await connection.commit();
            res.status(201).json({ success: true, message: 'RFQ created successfully', rfqId, rfqNumber });
        } catch (error) {
            await connection.rollback();
            res.status(500).json({ success: false, message: error.message });
        } finally {
            connection.release();
        }
    }

    static async getSuppliers(req, res) {
        try {
            const [suppliers] = await db.query(
                "SELECT id, supplier_code, supplier_name, supplier_email FROM suppliers WHERE deleted_at IS NULL AND is_active = 1 ORDER BY supplier_name ASC"
            );
            res.json({ success: true, data: suppliers });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }

    static async addSupplierToRFQ(req, res) {
        try {
            const { id } = req.params; // rfq_id
            const { supplier_id } = req.body;

            if (!supplier_id) {
                return res.status(400).json({ success: false, message: 'Supplier ID is required' });
            }

            // Check if already linked
            const [existing] = await db.query(
                'SELECT id FROM procurement_rfq_suppliers WHERE rfq_id = ? AND supplier_id = ?',
                [id, supplier_id]
            );
            if (existing.length > 0) {
                return res.status(409).json({ success: false, message: 'Supplier is already linked to this RFQ' });
            }

            await db.query(
                "INSERT INTO procurement_rfq_suppliers (rfq_id, supplier_id, status) VALUES (?, ?, 'Sent')",
                [id, supplier_id]
            );
            res.json({ success: true, message: 'Supplier added to RFQ successfully' });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }

    static async removeSupplierFromRFQ(req, res) {
        try {
            const { id, supplier_id } = req.params; // rfq_id, supplier_id (rfq_supplier row id)
            await db.query('DELETE FROM procurement_rfq_suppliers WHERE id = ? AND rfq_id = ?', [supplier_id, id]);
            res.json({ success: true, message: 'Supplier removed from RFQ' });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }

    static async getRFQs(req, res) {
        try {
            const query = `
                SELECT r.*, p.pr_number,
                       (SELECT COUNT(*) FROM procurement_rfq_suppliers rs WHERE rs.rfq_id = r.id) as supplier_count
                FROM procurement_rfqs r
                LEFT JOIN procurement_requests p ON r.pr_id = p.id
                ORDER BY r.id DESC
            `;
            const [rfqs] = await db.query(query);
            res.json({ success: true, data: rfqs });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }

    static async getRFQById(req, res) {
        try {
            const { id } = req.params;
            const [rfqs] = await db.query(`
                SELECT r.*, p.pr_number
                FROM procurement_rfqs r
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

            const [suppliers] = await db.query(`
                SELECT rs.*, s.supplier_name, s.supplier_email
                FROM procurement_rfq_suppliers rs
                JOIN suppliers s ON rs.supplier_id = s.id
                WHERE rs.rfq_id = ?
            `, [id]);

            const [responses] = await db.query(`
                SELECT * FROM procurement_rfq_supplier_responses WHERE rfq_supplier_id IN (
                    SELECT id FROM procurement_rfq_suppliers WHERE rfq_id = ?
                )
            `, [id]);

            const [evaluations] = await db.query("SELECT * FROM procurement_rfq_evaluations WHERE rfq_id = ?", [id]);
            const [selections] = await db.query("SELECT * FROM procurement_rfq_selections WHERE rfq_id = ?", [id]);

            res.json({ success: true, data: { ...rfqs[0], items, suppliers, responses, evaluations, selections } });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }

    static async approveRFQ(req, res) {
        try {
            const { id } = req.params;
            const { status } = req.body;
            if (req.user.role !== 'admin') {
                return res.status(403).json({ success: false, message: 'Only admins can approve RFQ' });
            }
            await db.query("UPDATE procurement_rfqs SET approval_status = ?, approved_by = ? WHERE id = ?", [status, req.user.id, id]);
            res.json({ success: true, message: `RFQ ${status} successfully` });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }

    static async evaluateRFQ(req, res) {
        const connection = await db.getConnection();
        await connection.beginTransaction();
        try {
            const { id } = req.params; // rfq_id
            const { evaluations, selections } = req.body; // arrays
            const userId = req.user ? req.user.id : null;

            if (evaluations && Array.isArray(evaluations)) {
                await connection.query("DELETE FROM procurement_rfq_evaluations WHERE rfq_id = ?", [id]);
                for (const ev of evaluations) {
                    await connection.query(
                        "INSERT INTO procurement_rfq_evaluations (rfq_id, supplier_id, criteria_id, points, remarks, evaluated_by) VALUES (?, ?, ?, ?, ?, ?)",
                        [id, ev.supplier_id, ev.criteria_id, ev.points, ev.remarks || '', userId]
                    );
                }
            }

            if (selections && Array.isArray(selections)) {
                await connection.query("DELETE FROM procurement_rfq_selections WHERE rfq_id = ?", [id]);
                for (const sel of selections) {
                    await connection.query(
                        "INSERT INTO procurement_rfq_selections (rfq_id, rfq_item_id, supplier_id, quantity, selected_by) VALUES (?, ?, ?, ?, ?)",
                        [id, sel.rfq_item_id, sel.supplier_id, sel.quantity, userId]
                    );
                }
            }

            await connection.query("UPDATE procurement_rfqs SET status = 'Evaluated' WHERE id = ?", [id]);

            await connection.commit();
            res.json({ success: true, message: 'RFQ evaluated successfully' });
        } catch (error) {
            await connection.rollback();
            res.status(500).json({ success: false, message: error.message });
        } finally {
            connection.release();
        }
    }

    // Dynamic Criteria Endpoints
    static async getEvaluationCriteria(req, res) {
        try {
            const [criteria] = await db.query("SELECT * FROM procurement_evaluation_criteria WHERE is_active = true");
            res.json({ success: true, data: criteria });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }

    static async addEvaluationCriteria(req, res) {
        try {
            if (req.user.role !== 'admin') return res.status(403).json({ success: false, message: 'Admins only' });
            const { name, description, max_points } = req.body;
            if (!name || !name.trim()) return res.status(400).json({ success: false, message: 'Criteria name is required' });
            const [result] = await db.query(
                "INSERT INTO procurement_evaluation_criteria (name, description, max_points) VALUES (?, ?, ?)",
                [name.trim(), description || '', max_points || 10]
            );
            res.json({ success: true, message: 'Criteria added', id: result.insertId });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }

    static async updateEvaluationCriteria(req, res) {
        try {
            if (req.user.role !== 'admin') return res.status(403).json({ success: false, message: 'Admins only' });
            const { id } = req.params;
            const { name, description, max_points } = req.body;
            if (!name || !name.trim()) return res.status(400).json({ success: false, message: 'Criteria name is required' });
            const [existing] = await db.query('SELECT id FROM procurement_evaluation_criteria WHERE id = ? AND is_active = true', [id]);
            if (existing.length === 0) return res.status(404).json({ success: false, message: 'Criteria not found' });
            await db.query(
                "UPDATE procurement_evaluation_criteria SET name = ?, description = ?, max_points = ? WHERE id = ?",
                [name.trim(), description || '', max_points || 10, id]
            );
            res.json({ success: true, message: 'Criteria updated successfully' });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }

    static async deleteEvaluationCriteria(req, res) {
        try {
            if (req.user.role !== 'admin') return res.status(403).json({ success: false, message: 'Admins only' });
            const { id } = req.params;
            const [existing] = await db.query('SELECT id FROM procurement_evaluation_criteria WHERE id = ? AND is_active = true', [id]);
            if (existing.length === 0) return res.status(404).json({ success: false, message: 'Criteria not found' });
            await db.query("UPDATE procurement_evaluation_criteria SET is_active = false WHERE id = ?", [id]);
            res.json({ success: true, message: 'Criteria deleted successfully' });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }

    static async createPOFromPRF(req, res) {
        const connection = await db.getConnection();
        await connection.beginTransaction();
        try {
            const { id } = req.params; // pr_id
            const { supplier_id } = req.body; // Sole Agent supplier
            const userId = req.user ? req.user.id : null;

            if (!supplier_id) throw new Error("Supplier ID is required for Sole Agent PO");

            const [prfs] = await connection.query("SELECT * FROM procurement_requests WHERE id = ?", [id]);
            if (prfs.length === 0) throw new Error("PRF not found");
            if (prfs[0].approval_status !== 'Approved') throw new Error("PRF must be approved");

            const poNumber = await NumberingService.generateNextNumber('purchase_order', 'PO', connection);
            const [poResult] = await connection.query(
                "INSERT INTO srm2_purchase_orders (po_number, supplier_id, order_date, status, notes, created_by) VALUES (?, ?, CURDATE(), 'Draft', ?, ?)",
                [poNumber, supplier_id, `Sole Agent PO from PRF ${prfs[0].pr_number}`, userId]
            );
            const poId = poResult.insertId;

            const [items] = await connection.query("SELECT * FROM procurement_request_items WHERE pr_id = ?", [id]);
            for (const item of items) {
                await connection.query(
                    "INSERT INTO srm2_purchase_order_items (po_id, item_id, quantity, unit_price, total_price) VALUES (?, ?, ?, 0, 0)",
                    [poId, item.stock_item_id, item.quantity]
                );
            }

            await connection.query("UPDATE procurement_requests SET status = 'PO Created' WHERE id = ?", [id]);

            await connection.commit();
            res.json({ success: true, message: "Sole Agent PO created", poId });
        } catch (error) {
            await connection.rollback();
            res.status(500).json({ success: false, message: error.message });
        } finally {
            connection.release();
        }
    }

    static async createPOsFromRFQ(req, res) {
        const connection = await db.getConnection();
        await connection.beginTransaction();
        try {
            const { id } = req.params; // rfq_id
            const userId = req.user ? req.user.id : null;

            const [selections] = await connection.query("SELECT s.*, i.stock_item_id, i.quoted_price FROM procurement_rfq_selections s JOIN procurement_rfq_items i ON s.rfq_item_id = i.id WHERE s.rfq_id = ? AND s.po_created = false", [id]);
            
            if (selections.length === 0) throw new Error("No un-processed selections found for this RFQ");

            // Group by supplier
            const supplierGroups = {};
            selections.forEach(sel => {
                if (!supplierGroups[sel.supplier_id]) supplierGroups[sel.supplier_id] = [];
                supplierGroups[sel.supplier_id].push(sel);
            });

            for (const [supplierId, items] of Object.entries(supplierGroups)) {
                const poNumber = await NumberingService.generateNextNumber('purchase_order', 'PO', connection);
                const [poResult] = await connection.query(
                    "INSERT INTO srm2_purchase_orders (po_number, supplier_id, order_date, status, notes, created_by) VALUES (?, ?, CURDATE(), 'Draft', 'Generated from RFQ selections', ?)",
                    [poNumber, supplierId, userId]
                );
                const poId = poResult.insertId;

                for (const item of items) {
                    await connection.query(
                        "INSERT INTO srm2_purchase_order_items (po_id, item_id, quantity, unit_price, total_price) VALUES (?, ?, ?, ?, ?)",
                        [poId, item.stock_item_id, item.quantity, item.quoted_price || 0, (item.quoted_price || 0) * item.quantity]
                    );
                    
                    // Mark selection as po_created
                    await connection.query("UPDATE procurement_rfq_selections SET po_created = true, po_id = ? WHERE id = ?", [poId, item.id]);
                }
            }

            await connection.query("UPDATE procurement_rfqs SET status = 'PO Generated' WHERE id = ?", [id]);

            await connection.commit();
            res.json({ success: true, message: "POs generated successfully from RFQ" });
        } catch (error) {
            await connection.rollback();
            res.status(500).json({ success: false, message: error.message });
        } finally {
            connection.release();
        }
    }

    static async sendRFQEmail(req, res) {
        try {
            const { id } = req.params;
            await db.query("UPDATE procurement_rfqs SET status = 'Sent' WHERE id = ?", [id]);
            res.json({ success: true, message: 'RFQ sent via email successfully (Mock)' });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }
}

module.exports = ProcurementController;
