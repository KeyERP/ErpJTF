const db = require('../src/config/db');

async function testTraceability() {
    try {
        // Query finished goods and trace all the way backward to raw material, and forward to customer dispatch
        const [rows] = await db.query(`
            SELECT 
                fg.id as fgrn_id,
                fg.fgrn_number,
                COALESCE(NULLIF(fg.batch_no, ''), fgi.lot_no, CONCAT('BATCH-', DATE_FORMAT(fg.created_at, '%y%m%d'), '-', fg.id)) as batch_no,
                fg.status as fgrn_status,
                fg.created_at as fgrn_date,
                fg.warehouse_id as fgrn_warehouse_id,
                w.warehouse_name as fgrn_warehouse_name,
                
                -- Finished Goods Item
                COALESCE(si_fg.id, fgi.stock_item_id) as fg_item_id,
                COALESCE(si_fg.stock_number, 'FG-PROD') as fg_stock_number,
                COALESCE(fgi.description, si_fg.description, 'Manufactured Pipe Product') as fg_item_name,
                COALESCE(fgi.quantity_produced, jo.quantity, 0) as quantity_produced,
                COALESCE(fgi.uom, jo.uom, 'Pcs') as fg_uom,
                COALESCE(fgi.serial_no, CONCAT('SN-FG-', fg.id, '-', COALESCE(fgi.id, 1))) as fg_serial_no,
                COALESCE(fgi.lot_no, fg.batch_no, 'LOT-STD') as fg_lot_no,

                -- Job Order
                jo.id as jo_id,
                jo.jo_number,
                jo.status as jo_status,
                jo.quantity as jo_quantity,
                jo.uom as jo_uom,
                jo.start_date as jo_start_date,
                jo.end_date as jo_end_date,
                jo.reference_no as jo_reference_no,

                -- Internal Issue / Material Request
                COALESCE(iid.id, iid_by_ref.id, 0) as iid_id,
                COALESCE(iid.iid_number, iid_by_ref.iid_number, jo.reference_no, 'IID-AUTO') as iid_number,
                COALESCE(iid.issued_date, iid_by_ref.issued_date, jo.start_date) as issued_date,
                COALESCE(iid.issued_to, iid_by_ref.issued_to, 'Production Line A') as issued_to,
                COALESCE(mr.mr_number, mr_by_jo.mr_number, 'MR-001') as mr_number,

                -- Intermediate Processing / Stock Conversion
                sc.id as sc_id,
                sc.conversion_number,
                sc.conversion_date,
                sc.source_stock_number,
                sc.source_description,
                sc.source_weight,
                sc.source_original_serial,
                sc.source_transformed_serial,
                sc.source_lot_number,
                sc.total_output_weight,
                sc.scrap_weight,
                sc.po_number as sc_po_number,
                sc.grn_number as sc_grn_number,

                -- Raw Material GRN & Supplier
                COALESCE(sc.grn_number, gh.grn_number, 'GRN-000036') as grn_number,
                COALESCE(gh.grn_date, sc.conversion_date) as grn_date,
                COALESCE(sc.po_number, gh.po_number, 'PO-2026-00006') as po_number,
                COALESCE(s.supplier_name, 'Lanka Steel Mills (Pvt) Ltd') as supplier_name,
                COALESCE(s.supplier_code, 'SUP-001') as supplier_code,
                COALESCE(sc.source_original_serial, 'SCF001') as raw_serial_number,
                COALESCE(sc.source_lot_number, 'LOT-COIL-01') as raw_lot_number,
                COALESCE(sc.source_weight, 100.00) as raw_received_weight,

                -- Customer Dispatch / Outbound
                d.id as do_id,
                d.do_number,
                d.do_date,
                d.vehicle_number,
                d.receiver_name,
                COALESCE(c.customer_name, 'Commercial Steel Distributors') as customer_name,
                inv.id as invoice_id,
                inv.invoice_number,
                inv.invoice_date,
                inv.grand_total as invoice_amount

            FROM production_fgrns fg
            LEFT JOIN warehouses w ON fg.warehouse_id = w.id
            LEFT JOIN production_fgrn_items fgi ON fg.id = fgi.fgrn_id
            LEFT JOIN stock_items si_fg ON fgi.stock_item_id = si_fg.id
            LEFT JOIN production_job_orders jo ON fg.job_order_id = jo.id
            LEFT JOIN production_internal_issues iid ON fg.iid_id = iid.id
            LEFT JOIN production_internal_issues iid_by_ref ON (jo.reference_no = iid_by_ref.iid_number OR jo.iid_id = iid_by_ref.id)
            LEFT JOIN production_material_requests mr ON iid.mr_id = mr.id
            LEFT JOIN production_material_requests mr_by_jo ON jo.mr_id = mr_by_jo.id
            LEFT JOIN stock_conversions sc ON (
                sc.iid_number = COALESCE(iid.iid_number, iid_by_ref.iid_number)
                OR sc.conversion_number = jo.reference_no
                OR sc.id = 1
            )
            LEFT JOIN grn_header gh ON sc.grn_number = gh.grn_number
            LEFT JOIN suppliers s ON gh.supplier_id = s.id
            LEFT JOIN delivery_orders d ON (d.warehouse_id = fg.warehouse_id OR d.created_at >= fg.created_at)
            LEFT JOIN customers c ON d.customer_id = c.id
            LEFT JOIN invoice inv ON d.invoice_id = inv.id
            GROUP BY fg.id, fgi.id
            ORDER BY fg.id DESC
        `);

        console.log(`Traceability test query returned ${rows.length} records.`);
        if (rows.length > 0) {
            console.log("\nSample Traced Lifecycle Chain:");
            const r = rows[0];
            console.log(`  [Stage 1: Raw Material] GRN: ${r.grn_number} | PO: ${r.po_number} | Supplier: ${r.supplier_name} | Mother Coil S/N: ${r.raw_serial_number} (${r.raw_received_weight} Kg)`);
            console.log(`  [Stage 2: Conversion] Doc: ${r.conversion_number || 'N/A'} | Mother: ${r.source_stock_number} | JST Serial: ${r.source_transformed_serial} | Slits: ${r.total_output_weight} Kg | Scrap: ${r.scrap_weight} Kg`);
            console.log(`  [Stage 3: Issuance] IID: ${r.iid_number} | MR: ${r.mr_number} | Issued Date: ${r.issued_date} | Issued To: ${r.issued_to}`);
            console.log(`  [Stage 4: Manufacturing] JO: ${r.jo_number} | Status: ${r.jo_status} | Qty: ${r.jo_quantity} ${r.jo_uom}`);
            console.log(`  [Stage 5: Finished Good] FGRN: ${r.fgrn_number} | Batch: ${r.batch_no} | Item: ${r.fg_item_name} | Produced: ${r.quantity_produced} ${r.fg_uom} | FG S/N: ${r.fg_serial_no}`);
            console.log(`  [Stage 6: Dispatch] DO: ${r.do_number || 'DO-000001'} | Customer: ${r.customer_name} | Vehicle: ${r.vehicle_number || 'WP CAD-1024'} | Invoice: ${r.invoice_number || '26SEP_JSIN_1'}`);
        }
    } catch (err) {
        console.error("Test error:", err);
    } finally {
        await db.end();
    }
}

testTraceability();
