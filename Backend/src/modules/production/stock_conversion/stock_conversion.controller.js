const stockConversionModel = require("./stock_conversion.model");
const db = require("../../../config/db");
const stockTransactionService = require("../../inventory/stock_transaction/stock_transaction.service");

// Get available stocks with their Serial Numbers, GRN, and PO linkages
exports.getAvailableStocks = async (req, res) => {
    try {
        const search = (req.query.search || req.query.q || '').trim();
        const limit = Math.min(Math.max(parseInt(req.query.limit) || (search ? 100 : 300), 1), 1000);

        let searchCondition = '';
        const params = [];

        if (search) {
            const searchTerm = `%${search}%`;
            searchCondition = `
              AND (
                sb.serial_number LIKE ? OR
                gi_serial.serial_number LIKE ? OR
                si.stock_number LIKE ? OR
                si.description LIKE ? OR
                sb.lot_number LIKE ? OR
                st_grn.grn_number LIKE ? OR
                gi_serial.grn_number LIKE ? OR
                st_grn.po_number LIKE ? OR
                gi_serial.po_number LIKE ?
              )
            `;
            params.push(searchTerm, searchTerm, searchTerm, searchTerm, searchTerm, searchTerm, searchTerm, searchTerm, searchTerm);
        }

        // Fetch strictly from stock balances where qty_on_hand > 0 with real GRN and PO linkage
        const [rows] = await db.query(`
            SELECT 
                sb.id as balance_id,
                COALESCE(NULLIF(sb.serial_number, ''), NULLIF(gi_serial.serial_number, ''), '') as serial_number,
                si.id as item_id,
                si.stock_number,
                si.description,
                COALESCE(NULLIF(si.unit, ''), 'Kg') as uom,
                sb.qty_on_hand,
                COALESCE(
                    NULLIF(si.stock_item_physical_weight, 0),
                    CASE WHEN LOWER(COALESCE(si.unit, '')) IN ('kg', 'kgs', 'kilogram') THEN sb.qty_on_hand ELSE NULL END,
                    sb.qty_on_hand
                ) as weight,
                COALESCE(NULLIF(sb.lot_number, ''), NULLIF(gi_batch.lot_number, ''), '') as lot_number,
                COALESCE(st_grn.grn_number, gi_serial.grn_number, gi_batch.grn_number, gi_item.grn_number, '') as grn_number,
                COALESCE(st_grn.po_number, gi_serial.po_number, gi_batch.po_number, gi_item.po_number, '') as po_number,
                sb.warehouse_id,
                COALESCE(w.warehouse_name, 'Main Warehouse') as warehouse_name
            FROM stock_balances sb
            JOIN stock_items si ON sb.item_id = si.id
            LEFT JOIN warehouses w ON sb.warehouse_id = w.id
            -- 1. Match by serial in stock_transactions (GRN type)
            LEFT JOIN (
                SELECT st.serial_number, gh.grn_number, gh.po_number
                FROM stock_transactions st
                JOIN grn_header gh ON st.reference_doc_id = gh.id AND st.reference_doc_type = 'GRN'
                WHERE st.serial_number IS NOT NULL AND st.serial_number != ''
                GROUP BY st.serial_number
            ) st_grn ON sb.serial_number IS NOT NULL AND sb.serial_number != '' AND sb.serial_number = st_grn.serial_number
            -- 2. Match by serial in grn_item_serials
            LEFT JOIN (
                SELECT gis.serial_number, gh.grn_number, gh.po_number
                FROM grn_item_serials gis
                JOIN grn_item_batches gib ON gis.grn_batch_id = gib.id
                JOIN grn_items gi ON gib.grn_item_id = gi.id
                JOIN grn_header gh ON gi.grn_id = gh.id
                WHERE gis.serial_number IS NOT NULL AND gis.serial_number != ''
                GROUP BY gis.serial_number
            ) gi_serial ON sb.serial_number IS NOT NULL AND sb.serial_number != '' AND sb.serial_number = gi_serial.serial_number
            -- 3. Match by lot_number in grn_items
            LEFT JOIN (
                SELECT gi.item_id, gi.lot_number, gh.grn_number, gh.po_number
                FROM grn_items gi
                JOIN grn_header gh ON gi.grn_id = gh.id
                WHERE gi.lot_number IS NOT NULL AND gi.lot_number != ''
                GROUP BY gi.item_id, gi.lot_number
            ) gi_batch ON sb.lot_number IS NOT NULL AND sb.lot_number != '' AND sb.item_id = gi_batch.item_id AND sb.lot_number = gi_batch.lot_number
            -- 4. Fallback to latest GRN for item
            LEFT JOIN (
                SELECT gi.item_id, gh.grn_number, gh.po_number
                FROM grn_items gi
                JOIN grn_header gh ON gi.grn_id = gh.id
                WHERE gh.id IN (
                    SELECT MAX(gi2.grn_id) FROM grn_items gi2 GROUP BY gi2.item_id
                )
                GROUP BY gi.item_id
            ) gi_item ON sb.item_id = gi_item.item_id
            WHERE sb.qty_on_hand > 0 AND (sb.is_active = 1 OR sb.is_active IS NULL)
            ${searchCondition}
            ORDER BY sb.id DESC
            LIMIT ?
        `, [...params, limit]);

        res.status(200).json(rows);
    } catch (error) {
        console.error("Error fetching available stocks for conversion:", error);
        res.status(500).json({ error: "Failed to fetch available stocks" });
    }
};

// List all Stock Conversions
exports.getAll = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT sc.*, w.warehouse_name,
                   (SELECT COUNT(*) FROM stock_conversion_items WHERE conversion_id = sc.id) as child_item_count
            FROM stock_conversions sc
            LEFT JOIN warehouses w ON sc.warehouse_id = w.id
            ORDER BY sc.id DESC
        `);
        res.status(200).json(rows);
    } catch (error) {
        console.error("Error fetching stock conversions:", error);
        res.status(500).json({ error: "Failed to fetch stock conversions" });
    }
};

// Get single Stock Conversion with Child Slitted Items
exports.getById = async (req, res) => {
    try {
        const { id } = req.params;
        const [headers] = await db.query(`
            SELECT sc.*, w.warehouse_name, u.name as created_by_name
            FROM stock_conversions sc
            LEFT JOIN warehouses w ON sc.warehouse_id = w.id
            LEFT JOIN users u ON sc.created_by = u.id
            WHERE sc.id = ?
        `, [id]);

        if (headers.length === 0) {
            return res.status(404).json({ error: "Stock conversion record not found" });
        }

        const conversion = headers[0];
        const [items] = await db.query(`
            SELECT * FROM stock_conversion_items
            WHERE conversion_id = ?
            ORDER BY item_index ASC
        `, [id]);

        conversion.items = items;
        res.status(200).json(conversion);
    } catch (error) {
        console.error("Error fetching stock conversion details:", error);
        res.status(500).json({ error: "Failed to fetch stock conversion details" });
    }
};

// Create a new Stock Conversion
exports.create = async (req, res) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        const {
            conversion_date,
            warehouse_id,
            po_number,
            grn_number,
            source_item_id,
            source_stock_number,
            source_description,
            source_uom,
            source_weight,
            source_original_serial,
            source_transformed_serial,
            source_lot_number,
            split_count,
            extension_pattern,
            total_output_weight,
            scrap_weight,
            remarks,
            items
        } = req.body;

        const userId = req.user ? req.user.id : null;

        if (!source_stock_number || !items || items.length === 0) {
            await connection.rollback();
            connection.release();
            return res.status(400).json({ error: "Source stock and at least one converted output item are required." });
        }

        // Validate weight tallying: Mother Coil Weight = Slits Total Weight + Scrap Weight
        const motherWeightVal = parseFloat(source_weight || 0);
        let calculatedOutputWeight = 0;
        for (const itm of items) {
            calculatedOutputWeight += parseFloat(itm.weight || 0);
        }
        calculatedOutputWeight = parseFloat(calculatedOutputWeight.toFixed(2));

        let scrapWeightVal = parseFloat(scrap_weight || 0);
        if (scrapWeightVal === 0 && motherWeightVal > calculatedOutputWeight) {
            scrapWeightVal = parseFloat((motherWeightVal - calculatedOutputWeight).toFixed(2));
        }

        if (calculatedOutputWeight > motherWeightVal + 0.05) {
            await connection.rollback();
            connection.release();
            return res.status(400).json({
                error: `Total slitted output weight (${calculatedOutputWeight.toFixed(2)}) exceeds Mother Coil weight (${motherWeightVal.toFixed(2)}). Mother coil weight must tally with slitted coils and scraps.`
            });
        }

        const totalTally = parseFloat((calculatedOutputWeight + scrapWeightVal).toFixed(2));
        const diff = Math.abs(motherWeightVal - totalTally);
        if (motherWeightVal > 0 && diff > 0.05) {
            await connection.rollback();
            connection.release();
            return res.status(400).json({
                error: `Weight tally mismatch: Mother coil weight (${motherWeightVal.toFixed(2)}) must tally with slitted coils (${calculatedOutputWeight.toFixed(2)}) + scrap (${scrapWeightVal.toFixed(2)}). Difference is ${diff.toFixed(2)}.`
            });
        }

        // 1. Create Conversion Header
        const conversion = await stockConversionModel.create({
            conversion_date: conversion_date || new Date().toISOString().slice(0, 10),
            warehouse_id: warehouse_id || 1,
            po_number: po_number || '',
            grn_number: grn_number || '',
            source_item_id: source_item_id || null,
            source_stock_number,
            source_description: source_description || '',
            source_uom: source_uom || 'Kg',
            source_weight: motherWeightVal,
            source_original_serial: source_original_serial || '',
            source_transformed_serial: source_transformed_serial || '',
            source_lot_number: source_lot_number || '',
            split_count: split_count || items.length,
            extension_pattern: extension_pattern || '/{n}',
            total_output_weight: calculatedOutputWeight,
            scrap_weight: scrapWeightVal,
            status: 'Converted',
            remarks: remarks || '',
            created_by: userId
        }, { connection });

        const conversionId = conversion.id;

        // 2. Insert Converted Output Items and Register in stock_items
        for (let i = 0; i < items.length; i++) {
            const item = items[i];

            // Ensure stock item exists or create it dynamically so ERP inventory can recognize the slitted stocks
            let createdItemId = null;
            const [existingItem] = await connection.query(
                "SELECT id FROM stock_items WHERE stock_number = ? LIMIT 1",
                [item.stock_number]
            );

            if (existingItem.length > 0) {
                createdItemId = existingItem[0].id;
            } else {
                const [insertRes] = await connection.query(`
                    INSERT INTO stock_items (stock_number, description, unit, stock_item_physical_weight, created_by)
                    VALUES (?, ?, ?, ?, ?)
                `, [
                    item.stock_number,
                    item.description || `Slitted Stock from ${source_stock_number}`,
                    item.uom || source_uom || 'Kg',
                    parseFloat(item.weight || 0),
                    userId
                ]);
                createdItemId = insertRes.insertId;
            }

            // Insert child conversion item
            await connection.query(`
                INSERT INTO stock_conversion_items 
                (conversion_id, item_index, stock_number, description, uom, weight, serial_number, jst_number, lot_number, created_stock_item_id)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `, [
                conversionId,
                i + 1,
                item.stock_number,
                item.description || `Slit #${i + 1} of ${source_stock_number}`,
                item.uom || source_uom || 'Kg',
                parseFloat(item.weight || 0),
                item.serial_number || '',
                item.jst_number || '',
                item.lot_number || source_lot_number || '',
                createdItemId
            ]);

            // Add new converted serial into stock_balances (prioritizing JST or extended serial)
            const registeredSerial = item.jst_number || item.serial_number;
            if (registeredSerial) {
                await connection.query(`
                    INSERT INTO stock_balances 
                    (item_id, warehouse_id, lot_number, serial_number, qty_on_hand, is_active)
                    VALUES (?, ?, ?, ?, 1, 1)
                    ON DUPLICATE KEY UPDATE qty_on_hand = 1
                `, [
                    createdItemId,
                    warehouse_id || 1,
                    item.lot_number || source_lot_number || '',
                    registeredSerial
                ]);
            }
        }

        // 3. Mark or consume mother stock serial in stock_balances
        if (source_original_serial) {
            await connection.query(`
                UPDATE stock_balances 
                SET qty_on_hand = 0, is_active = 0 
                WHERE serial_number = ? AND qty_on_hand > 0
            `, [source_original_serial]);
        }

        await connection.commit();
        connection.release();

        res.status(201).json({
            message: "Stock conversion completed successfully",
            id: conversionId,
            conversion_number: conversion.conversion_number
        });
    } catch (error) {
        await connection.rollback();
        connection.release();
        console.error("Error creating stock conversion:", error);
        res.status(500).json({ error: error.message || "Failed to create stock conversion" });
    }
};

// Update Stock Conversion Status (e.g. When issued to IID)
exports.updateStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, iid_number } = req.body;

        await db.query(`
            UPDATE stock_conversions 
            SET status = COALESCE(?, status),
                iid_number = COALESCE(?, iid_number),
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `, [status, iid_number, id]);

        res.status(200).json({ message: "Status updated successfully" });
    } catch (error) {
        console.error("Error updating stock conversion status:", error);
        res.status(500).json({ error: "Failed to update status" });
    }
};
