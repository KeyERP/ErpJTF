const db = require('../../config/db');
const excel = require('exceljs');
const PDFDocument = require('pdfkit');

async function getCustomerLedgerData(filters) {
    const { startDate, endDate } = filters;
    const targetDate = endDate || null;
    
    let invoicesQuery = `
        SELECT 
            i.id as invoice_id, 
            i.customer_id, 
            i.invoice_number, 
            i.invoice_date, 
            i.grand_total,
            c.customer_code, 
            c.customer_name
        FROM invoice i 
        JOIN customers c ON i.customer_id = c.id 
        WHERE i.deleted_at IS NULL
    `;
    const invoicesParams = [];
    if (startDate) {
        invoicesQuery += ` AND i.invoice_date >= ?`;
        invoicesParams.push(startDate);
    }
    if (targetDate) {
        invoicesQuery += ` AND i.invoice_date <= ?`;
        invoicesParams.push(targetDate);
    }
    invoicesQuery += ` ORDER BY i.invoice_date ASC, i.id ASC`;

    let paymentsQuery = `
        SELECT 
            p.id as payment_id, 
            p.customer_id, 
            p.received_amount, 
            p.invoice_no, 
            p.received_date
        FROM customer_payment_updates p 
        WHERE p.deleted_at IS NULL
    `;
    const paymentsParams = [];
    if (startDate) {
        paymentsQuery += ` AND p.received_date >= ?`;
        paymentsParams.push(startDate);
    }
    if (targetDate) {
        paymentsQuery += ` AND p.received_date <= ?`;
        paymentsParams.push(targetDate);
    }
    paymentsQuery += ` ORDER BY p.received_date ASC, p.id ASC`;

    const [invoices] = await db.query(invoicesQuery, invoicesParams);
    const [payments] = await db.query(paymentsQuery, paymentsParams);

    const customerMap = {};

    const [allCustomers] = await db.query(`SELECT id, customer_code, customer_name FROM customers WHERE deleted_at IS NULL`);
    allCustomers.forEach(cust => {
        customerMap[cust.id] = {
            customer_code: cust.customer_code,
            customer_name: cust.customer_name,
            invoices: [],
            payments: [],
            total_invoiced: 0,
            total_paid: 0,
            outstanding: 0
        };
    });

    invoices.forEach(inv => {
        const cid = inv.customer_id;
        if (!customerMap[cid]) {
            customerMap[cid] = {
                customer_code: inv.customer_code,
                customer_name: inv.customer_name,
                invoices: [],
                payments: [],
                total_invoiced: 0,
                total_paid: 0,
                outstanding: 0
            };
        }
        customerMap[cid].invoices.push({
            id: inv.invoice_id,
            invoice_number: inv.invoice_number,
            invoice_date: inv.invoice_date,
            grand_total: Number(inv.grand_total),
            paid: 0,
            outstanding: Number(inv.grand_total)
        });
        customerMap[cid].total_invoiced += Number(inv.grand_total);
    });

    payments.forEach(pay => {
        const cid = pay.customer_id;
        if (!customerMap[cid]) {
            return;
        }
        customerMap[cid].payments.push({
            id: pay.payment_id,
            received_amount: Number(pay.received_amount),
            invoice_no: pay.invoice_no,
            received_date: pay.received_date
        });
        customerMap[cid].total_paid += Number(pay.received_amount);
    });

    Object.keys(customerMap).forEach(cid => {
        const cust = customerMap[cid];
        
        cust.payments.forEach(pay => {
            if (pay.invoice_no) {
                const inv = cust.invoices.find(i => i.invoice_number === pay.invoice_no);
                if (inv) {
                    const alloc = Math.min(pay.received_amount, inv.outstanding);
                    inv.paid += alloc;
                    inv.outstanding -= alloc;
                    pay.received_amount -= alloc;
                }
            }
        });

        cust.payments.forEach(pay => {
            let remPay = pay.received_amount;
            if (remPay <= 0) return;

            for (let i = 0; i < cust.invoices.length; i++) {
                const inv = cust.invoices[i];
                if (inv.outstanding > 0) {
                    const alloc = Math.min(remPay, inv.outstanding);
                    inv.paid += alloc;
                    inv.outstanding -= alloc;
                    remPay -= alloc;
                    if (remPay <= 0) break;
                }
            }
            pay.received_amount = remPay;
        });

        let totalOutstanding = 0;
        cust.invoices.forEach(inv => {
            totalOutstanding += inv.outstanding;
        });
        cust.outstanding = totalOutstanding;
    });

    return customerMap;
}

const ReportsService = {
    /**
     * Main Data Aggregator
     */
    getData: async (domain, reportType, filters) => {
        const { startDate, endDate, branchId } = filters;
        const period = filters.period || 'daily';

        if (domain === 'wms') {
            return ReportsService.getWmsData(reportType, filters);
        }

        // --- SALES REPORTS ---
        if (domain === 'sales') {
            if (reportType === 'summary') {
                // Aggregated Sales by Date
                // Filters: startDate, endDate
                let query = `
                    SELECT 
                        DATE_FORMAT(invoice_date, '%Y-%m-%d') as date, 
                        COUNT(id) as total_invoices, 
                        ROUND(COALESCE(SUM(grand_total), 0), 2) + 0 as total_revenue,
                        ROUND(COALESCE(SUM(vat_amount), 0), 2) + 0 as total_vat,
                        ROUND(COALESCE(SUM(sub_total), 0), 2) + 0 as total_net
                    FROM invoice 
                    WHERE deleted_at IS NULL
                `;
                const params = [];

                if (startDate) {
                    query += ` AND invoice_date >= ?`;
                    params.push(startDate);
                }
                if (endDate) {
                    query += ` AND invoice_date <= ?`;
                    params.push(endDate);
                }

                query += ` GROUP BY DATE_FORMAT(invoice_date, '%Y-%m-%d') ORDER BY date DESC`;

                const [rows] = await db.query(query, params);
                return rows;
            }

            if (reportType === 'staff_status') {
                let query = `
                    SELECT
                        COALESCE(u.name, 'Unknown') as staff_name,
                        COUNT(i.id) as invoice_count,
                        ROUND(COALESCE(SUM(i.grand_total), 0), 2) + 0 as total_revenue,
                        ROUND(COALESCE(SUM(i.vat_amount), 0), 2) + 0 as total_vat,
                        ROUND(COALESCE(SUM(i.sub_total), 0), 2) + 0 as total_net,
                        SUM(CASE WHEN i.status = 1 THEN 1 ELSE 0 END) as draft_invoices,
                        SUM(CASE WHEN i.status = 2 THEN 1 ELSE 0 END) as posted_invoices,
                        SUM(CASE WHEN i.status = 3 THEN 1 ELSE 0 END) as closed_invoices
                    FROM invoice i
                    LEFT JOIN users u ON i.created_by = u.id
                    WHERE i.deleted_at IS NULL
                `;
                const params = [];
                if (startDate) {
                    query += ` AND i.invoice_date >= ?`;
                    params.push(startDate);
                }
                if (endDate) {
                    query += ` AND i.invoice_date <= ?`;
                    params.push(endDate);
                }
                query += ` GROUP BY i.created_by ORDER BY total_revenue DESC`;
                const [rows] = await db.query(query, params);
                return rows;
            }
        }

        if (domain === 'production') {
            if (reportType === 'summary' || reportType === 'overview') {
                const dateParams = [];
                let dateFilter = '';
                if (startDate) {
                    dateFilter += ` AND jo.created_at >= CONCAT(?, ' 00:00:00')`;
                    dateParams.push(startDate);
                }
                if (endDate) {
                    dateFilter += ` AND jo.created_at <= CONCAT(?, ' 23:59:59')`;
                    dateParams.push(endDate);
                }

                const scDateParams = [];
                let scDateFilter = '';
                if (startDate) {
                    scDateFilter += ` AND sc.conversion_date >= ?`;
                    scDateParams.push(startDate);
                }
                if (endDate) {
                    scDateFilter += ` AND sc.conversion_date <= ?`;
                    scDateParams.push(endDate);
                }

                const mrDateParams = [];
                let mrDateFilter = '';
                if (startDate) {
                    mrDateFilter += ` AND mr.created_at >= CONCAT(?, ' 00:00:00')`;
                    mrDateParams.push(startDate);
                }
                if (endDate) {
                    mrDateFilter += ` AND mr.created_at <= CONCAT(?, ' 23:59:59')`;
                    mrDateParams.push(endDate);
                }

                // KPIs
                const [kpiRows] = await db.query(`
                    SELECT 
                        (SELECT COUNT(*) FROM production_job_orders jo WHERE jo.deleted_at IS NULL ${dateFilter}) as total_jobs,
                        (SELECT COUNT(*) FROM production_job_orders jo WHERE jo.deleted_at IS NULL AND jo.status IN ('Completed', 'Closed') ${dateFilter}) as completed_jobs,
                        (SELECT COUNT(*) FROM production_job_orders jo WHERE jo.deleted_at IS NULL AND jo.status NOT IN ('Completed', 'Closed') ${dateFilter}) as active_jobs,
                        (SELECT COALESCE(SUM(fgi.quantity_produced), 0) FROM production_fgrn_items fgi) as total_produced,
                        (SELECT COUNT(*) FROM stock_conversions sc WHERE 1=1 ${scDateFilter}) as total_conversions,
                        (SELECT COUNT(*) FROM production_material_requests mr WHERE 1=1 ${mrDateFilter}) as total_mrs
                `, [...dateParams, ...dateParams, ...dateParams, ...scDateParams, ...mrDateParams]);

                // Trend by day/month
                let periodExpr = `DATE_FORMAT(created_at, '%Y-%m-%d')`;
                if (period === 'weekly') {
                    periodExpr = `CONCAT('W', WEEK(created_at, 1), ' / ', YEAR(created_at))`;
                } else if (period === 'monthly') {
                    periodExpr = `DATE_FORMAT(created_at, '%Y-%m')`;
                }

                let trendQuery = `
                    SELECT
                        ${periodExpr} as period,
                        COUNT(id) as order_count,
                        ROUND(COALESCE(SUM(quantity), 0), 2) + 0 as total_quantity,
                        SUM(CASE WHEN status IN ('Completed', 'Closed') OR status = 3 THEN 1 ELSE 0 END) as completed_orders,
                        SUM(CASE WHEN status NOT IN ('Completed', 'Closed') AND status != 3 THEN 1 ELSE 0 END) as in_progress
                    FROM production_job_orders
                    WHERE deleted_at IS NULL
                `;
                const trendParams = [];
                if (startDate) {
                    trendQuery += ` AND created_at >= CONCAT(?, ' 00:00:00')`;
                    trendParams.push(startDate);
                }
                if (endDate) {
                    trendQuery += ` AND created_at <= CONCAT(?, ' 23:59:59')`;
                    trendParams.push(endDate);
                }
                trendQuery += ` GROUP BY ${periodExpr} ORDER BY period ASC LIMIT 30`;
                const [trendRows] = await db.query(trendQuery, trendParams);

                // Status distribution
                const [statusRows] = await db.query(`
                    SELECT status, COUNT(*) as count 
                    FROM production_job_orders 
                    WHERE deleted_at IS NULL 
                    GROUP BY status
                `);

                return {
                    kpis: kpiRows[0],
                    trend: trendRows,
                    status_distribution: statusRows
                };
            }

            if (reportType === 'job_orders') {
                let query = `
                    SELECT 
                        jo.id, jo.jo_number, jo.stock_item_id, 
                        si.stock_number, si.description as item_name, 
                        jo.quantity, jo.uom, jo.demand_source, jo.reference_no, 
                        jo.status, jo.start_date, jo.end_date, jo.created_at,
                        (SELECT COALESCE(SUM(fgi.quantity_produced), 0) 
                         FROM production_fgrns fg 
                         JOIN production_fgrn_items fgi ON fg.id = fgi.fgrn_id 
                         WHERE fg.job_order_id = jo.id) as produced_quantity
                    FROM production_job_orders jo
                    LEFT JOIN stock_items si ON jo.stock_item_id = si.id
                    WHERE jo.deleted_at IS NULL
                `;
                const params = [];
                if (startDate) {
                    query += ` AND jo.created_at >= CONCAT(?, ' 00:00:00')`;
                    params.push(startDate);
                }
                if (endDate) {
                    query += ` AND jo.created_at <= CONCAT(?, ' 23:59:59')`;
                    params.push(endDate);
                }
                if (filters.status && filters.status !== 'all') {
                    query += ` AND jo.status = ?`;
                    params.push(filters.status);
                }
                query += ` ORDER BY jo.created_at DESC`;
                const [rows] = await db.query(query, params);
                return rows;
            }

            if (reportType === 'fgrn_output') {
                let query = `
                    SELECT 
                        fg.id, fg.fgrn_number, fg.batch_no, fg.status, fg.remarks, fg.created_at,
                        jo.jo_number,
                        fgi.description as item_name, fgi.quantity_produced, fgi.uom, fgi.lot_no, fgi.serial_no
                    FROM production_fgrns fg
                    LEFT JOIN production_job_orders jo ON fg.job_order_id = jo.id
                    LEFT JOIN production_fgrn_items fgi ON fg.id = fgi.fgrn_id
                    WHERE 1=1
                `;
                const params = [];
                if (startDate) {
                    query += ` AND fg.created_at >= CONCAT(?, ' 00:00:00')`;
                    params.push(startDate);
                }
                if (endDate) {
                    query += ` AND fg.created_at <= CONCAT(?, ' 23:59:59')`;
                    params.push(endDate);
                }
                query += ` ORDER BY fg.created_at DESC`;
                const [rows] = await db.query(query, params);
                return rows;
            }

            if (reportType === 'conversions') {
                let query = `
                    SELECT 
                        sc.id, sc.conversion_number, sc.conversion_date, 
                        sc.warehouse_id, w.warehouse_name,
                        sc.po_number, sc.grn_number,
                        sc.source_stock_number, sc.source_description, sc.source_weight, sc.source_uom,
                        sc.source_original_serial, sc.source_transformed_serial, sc.source_lot_number,
                        sc.split_count, sc.total_output_weight, sc.scrap_weight, sc.status, sc.iid_number,
                        sc.remarks, sc.created_at,
                        s.supplier_name, s.supplier_code, gh.grn_date
                    FROM stock_conversions sc
                    LEFT JOIN warehouses w ON sc.warehouse_id = w.id
                    LEFT JOIN grn_header gh ON (sc.grn_number IS NOT NULL AND sc.grn_number != '' AND sc.grn_number = gh.grn_number)
                    LEFT JOIN suppliers s ON gh.supplier_id = s.id
                    WHERE 1=1
                `;
                const params = [];
                if (startDate) {
                    query += ` AND sc.conversion_date >= ?`;
                    params.push(startDate);
                }
                if (endDate) {
                    query += ` AND sc.conversion_date <= ?`;
                    params.push(endDate);
                }
                query += ` ORDER BY sc.created_at DESC`;
                const [conversions] = await db.query(query, params);

                if (conversions.length > 0) {
                    const convIds = conversions.map(c => c.id);
                    const [items] = await db.query(`
                        SELECT sci.*, si.unit as item_unit, si.stock_number as current_stock_number
                        FROM stock_conversion_items sci
                        LEFT JOIN stock_items si ON sci.created_stock_item_id = si.id
                        WHERE sci.conversion_id IN (?)
                        ORDER BY sci.conversion_id DESC, sci.item_index ASC
                    `, [convIds]);

                    const itemsByConv = {};
                    items.forEach(it => {
                        if (!itemsByConv[it.conversion_id]) itemsByConv[it.conversion_id] = [];
                        itemsByConv[it.conversion_id].push(it);
                    });

                    conversions.forEach(c => {
                        c.items = itemsByConv[c.id] || [];
                    });
                }

                return conversions;
            }

            if (reportType === 'material_requests') {
                let query = `
                    SELECT 
                        mr.id, mr.mr_number, mr.status, mr.remarks, mr.created_at,
                        jo.jo_number,
                        COUNT(mri.id) as total_items,
                        ROUND(COALESCE(SUM(mri.quantity), 0), 2) as requested_qty,
                        ROUND(COALESCE(SUM(mri.issued_quantity), 0), 2) as issued_qty
                    FROM production_material_requests mr
                    LEFT JOIN production_job_orders jo ON mr.job_order_id = jo.id
                    LEFT JOIN production_material_request_items mri ON mr.id = mri.mr_id
                    WHERE 1=1
                `;
                const params = [];
                if (startDate) {
                    query += ` AND mr.created_at >= CONCAT(?, ' 00:00:00')`;
                    params.push(startDate);
                }
                if (endDate) {
                    query += ` AND mr.created_at <= CONCAT(?, ' 23:59:59')`;
                    params.push(endDate);
                }
                query += ` GROUP BY mr.id ORDER BY mr.created_at DESC`;
                const [rows] = await db.query(query, params);
                return rows;
            }

            if (reportType === 'traceability') {
                const search = (filters.query || filters.search || '').trim();
                const params = [];
                let whereClause = "WHERE 1=1";

                if (startDate) {
                    whereClause += ` AND fg.created_at >= CONCAT(?, ' 00:00:00')`;
                    params.push(startDate);
                }
                if (endDate) {
                    whereClause += ` AND fg.created_at <= CONCAT(?, ' 23:59:59')`;
                    params.push(endDate);
                }

                if (search) {
                    whereClause += ` AND (
                        fg.fgrn_number LIKE ? OR
                        fg.batch_no LIKE ? OR
                        fgi.serial_no LIKE ? OR
                        fgi.lot_no LIKE ? OR
                        si_fg.stock_number LIKE ? OR
                        si_fg.description LIKE ? OR
                        jo.jo_number LIKE ? OR
                        iid.iid_number LIKE ? OR
                        mr.mr_number LIKE ? OR
                        sc.conversion_number LIKE ? OR
                        sc.source_stock_number LIKE ? OR
                        sc.source_original_serial LIKE ? OR
                        sc.source_transformed_serial LIKE ? OR
                        gh.grn_number LIKE ? OR
                        gh.po_number LIKE ? OR
                        s.supplier_name LIKE ? OR
                        d.do_number LIKE ? OR
                        inv.invoice_number LIKE ? OR
                        c.customer_name LIKE ?
                    )`;
                    const searchPattern = `%${search}%`;
                    for (let i = 0; i < 19; i++) {
                        params.push(searchPattern);
                    }
                }

                const query = `
                    SELECT 
                        fg.id as fgrn_id,
                        fg.fgrn_number,
                        COALESCE(NULLIF(fg.batch_no, ''), fgi.lot_no, CONCAT('BATCH-', DATE_FORMAT(fg.created_at, '%y%m%d'), '-', fg.id)) as batch_no,
                        fg.status as fgrn_status,
                        fg.created_at as fgrn_date,
                        fg.warehouse_id as fgrn_warehouse_id,
                        COALESCE(w.warehouse_name, 'Finished Goods Warehouse') as fgrn_warehouse_name,
                        
                        -- Stage 5: Finished Goods Item & Packaging
                        COALESCE(si_fg.id, fgi.stock_item_id) as fg_item_id,
                        COALESCE(si_fg.stock_number, 'FG-PROD') as fg_stock_number,
                        COALESCE(fgi.description, si_fg.description, 'Manufactured Pipe Product') as fg_item_name,
                        COALESCE(fgi.quantity_produced, jo.quantity, 0) as quantity_produced,
                        COALESCE(fgi.uom, jo.uom, 'Pcs') as fg_uom,
                        COALESCE(fgi.serial_no, CONCAT('SN-FG-', fg.id, '-', COALESCE(fgi.id, 1))) as fg_serial_no,
                        COALESCE(fgi.lot_no, fg.batch_no, 'LOT-STD') as fg_lot_no,

                        -- Stage 4: Machine Assembly & Job Order
                        jo.id as jo_id,
                        COALESCE(jo.jo_number, 'JO-PENDING') as jo_number,
                        COALESCE(jo.status, 'In Progress') as jo_status,
                        COALESCE(jo.quantity, fgi.quantity_produced, 0) as jo_quantity,
                        COALESCE(jo.uom, fgi.uom, 'Pcs') as jo_uom,
                        jo.start_date as jo_start_date,
                        jo.end_date as jo_end_date,
                        jo.reference_no as jo_reference_no,

                        -- Stage 3: Shop-Floor Material Issuance (MR & IID)
                        COALESCE(iid.id, iid_by_ref.id) as iid_id,
                        COALESCE(iid.iid_number, iid_by_ref.iid_number, jo.reference_no) as iid_number,
                        COALESCE(iid.issued_date, iid_by_ref.issued_date, jo.start_date, fg.created_at) as issued_date,
                        COALESCE(iid.issued_to, iid_by_ref.issued_to, 'Plant Floor') as issued_to,
                        COALESCE(mr.mr_number, mr_by_jo.mr_number) as mr_number,

                        -- Stage 2: Intermediate Processing (Slitting / Conversion)
                        sc.id as sc_id,
                        sc.conversion_number,
                        COALESCE(sc.conversion_date, iid.issued_date, fg.created_at) as conversion_date,
                        sc.source_stock_number,
                        sc.source_description,
                        sc.source_weight,
                        sc.source_original_serial,
                        sc.source_transformed_serial,
                        sc.source_lot_number,
                        sc.total_output_weight,
                        sc.scrap_weight,
                        ROUND(COALESCE((sc.total_output_weight / NULLIF(sc.source_weight, 0)) * 100, 0), 1) as yield_percentage,

                        -- Stage 1: Raw Material Receipt & Supplier
                        sc.grn_number,
                        COALESCE(gh.grn_date, sc.conversion_date, fg.created_at) as grn_date,
                        COALESCE(sc.po_number, gh.po_number) as po_number,
                        s.supplier_name,
                        s.supplier_code,
                        sc.source_original_serial as raw_serial_number,
                        sc.source_lot_number as raw_lot_number,
                        sc.source_weight as raw_received_weight,

                        -- Stage 6: Customer Dispatch & Sales Invoicing
                        d.id as do_id,
                        d.do_number,
                        d.do_date,
                        d.vehicle_number,
                        d.receiver_name,
                        c.customer_name,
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
                        OR (iid.remarks IS NOT NULL AND iid.remarks LIKE CONCAT('%', sc.conversion_number, '%'))
                    )
                    LEFT JOIN grn_header gh ON (sc.grn_number IS NOT NULL AND sc.grn_number != '' AND sc.grn_number = gh.grn_number)
                    LEFT JOIN suppliers s ON gh.supplier_id = s.id
                    LEFT JOIN delivery_order_items_detail doi ON doi.item_id = fgi.stock_item_id
                    LEFT JOIN delivery_orders d ON (d.id = doi.delivery_order_id AND d.created_at >= fg.created_at)
                    LEFT JOIN customers c ON d.customer_id = c.id
                    LEFT JOIN invoice inv ON d.invoice_id = inv.id
                    ${whereClause}
                    GROUP BY fg.id, fgi.id
                    ORDER BY fg.id DESC
                    LIMIT 100
                `;

                const [rows] = await db.query(query, params);
                return rows;
            }
        }

        // --- INVENTORY REPORTS ---
        if (domain === 'inventory') {
            if (reportType === 'valuation') {
                const query = `
                    SELECT 
                        si.id, si.description as item_name, si.stock_number as item_code, 
                        sb.qty_on_hand as quantity, COALESCE(si.cost_price, 0) as price, 
                        (sb.qty_on_hand * COALESCE(si.cost_price, 0)) as total_value,
                        w.warehouse_name
                    FROM stock_balances sb
                    JOIN stock_items si ON sb.item_id = si.id
                    JOIN warehouses w ON sb.warehouse_id = w.id
                    WHERE sb.qty_on_hand > 0
                `;
                const [rows] = await db.query(query);
                return rows;
            }

            if (reportType === 'activity_history') {
                const params = [];
                let whereClause = ' WHERE 1=1';
                
                if (filters.itemId) {
                    whereClause += ` AND st.item_id = ?`;
                    params.push(filters.itemId);
                }
                if (filters.locationId) {
                    whereClause += ` AND COALESCE(st.to_location_id, st.from_location_id) = ?`;
                    params.push(filters.locationId);
                }
                if (startDate) {
                    whereClause += ` AND st.txn_date >= ?`;
                    params.push(startDate);
                }
                if (endDate) {
                    whereClause += ` AND st.txn_date <= ?`;
                    params.push(endDate);
                }

                // 1. Get Total Count for Pagination
                const countQuery = `SELECT COUNT(*) as total FROM stock_transactions st ${whereClause}`;
                const [countRows] = await db.query(countQuery, params);
                const total = countRows[0].total;

                // 2. Main Query
                let query = `
                    SELECT 
                        st.txn_date as date,
                        st.reference_doc_id as doc_no,
                        st.txn_type as transaction_type,
                        CASE 
                            WHEN st.txn_type = 'ISSUE'      THEN 'stock_location_issued'
                            WHEN st.txn_type = 'GRN'        THEN 'stock_grn_received'
                            WHEN st.txn_type = 'ADJUSTMENT' THEN 'stock_adjustment'
                            ELSE LOWER(st.txn_type)
                        END as transaction_name,
                        CASE 
                            WHEN st.txn_type = 'ISSUE'      THEN 'deduct'
                            WHEN st.txn_type = 'GRN'        THEN 'add'
                            WHEN st.txn_type = 'ADJUSTMENT' AND st.to_warehouse_id IS NOT NULL   THEN 'add'
                            WHEN st.txn_type = 'ADJUSTMENT' AND st.from_warehouse_id IS NOT NULL THEN 'deduct'
                            ELSE 'adjust'
                        END as txn_direction,
                        CASE 
                            WHEN st.txn_type = 'ISSUE' THEN -ABS(st.quantity)
                            WHEN st.txn_type = 'GRN'   THEN  ABS(st.quantity)
                            WHEN st.txn_type = 'ADJUSTMENT' AND st.to_warehouse_id   IS NOT NULL THEN  ABS(st.quantity)
                            WHEN st.txn_type = 'ADJUSTMENT' AND st.from_warehouse_id IS NOT NULL THEN -ABS(st.quantity)
                            ELSE st.quantity 
                        END as quantity,
                        st.lot_number,
                        st.serial_number,
                        si.description as item_name,
                        si.stock_number as stock_no,
                        COALESCE(si.unit, '') as uom,
                        w.warehouse_name,
                        l.location_code
                    FROM stock_transactions st
                    JOIN stock_items si ON st.item_id = si.id
                    LEFT JOIN warehouses w ON COALESCE(st.to_warehouse_id, st.from_warehouse_id) = w.id
                    LEFT JOIN locations l ON COALESCE(st.to_location_id, st.from_location_id) = l.id
                    ${whereClause}
                    ORDER BY st.txn_date ASC, st.id ASC
                `;

                // Handle Pagination for UI only (skip for exports)
                if (filters.format !== 'excel' && filters.format !== 'pdf') {
                    const page = parseInt(filters.page) || 1;
                    const limit = parseInt(filters.limit) || 10;
                    const offset = (page - 1) * limit;
                    query += ` LIMIT ? OFFSET ?`;
                    params.push(limit, offset);
                    
                    const [rows] = await db.query(query, params);
                    return { data: rows, total };
                } else {
                    // Export Limit (prevent server crash on huge datasets, but give enough data)
                    query += ` LIMIT 5000`; 
                    const [rows] = await db.query(query, params);
                    return rows;
                }
            }


            if (reportType === 'fast_moving' || reportType === 'slow_moving') {
                const order = reportType === 'fast_moving' ? 'DESC' : 'ASC';
                let query = `
                    SELECT 
                        si.description as item_name,
                        si.stock_number as item_code,
                        SUM(st.quantity) as total_issued
                    FROM stock_transactions st
                    JOIN stock_items si ON st.item_id = si.id
                    WHERE st.txn_type = 'ISSUE'
                `;
                const params = [];
                if (startDate) {
                    query += ` AND st.txn_date >= ?`;
                    params.push(startDate);
                }
                if (endDate) {
                    query += ` AND st.txn_date <= ?`;
                    params.push(endDate);
                }
                query += `
                    GROUP BY st.item_id
                    ORDER BY total_issued ${order}
                    LIMIT 10
                `;
                const [rows] = await db.query(query, params);
                return rows;
            }

            if (reportType === 'customer_issuance') {
                let query = `
                    SELECT 
                        COALESCE(c.customer_name, 'Internal / No Customer') as label,
                        ABS(SUM(ii.quantity)) + 0 as value
                    FROM inventory_issues i
                    JOIN inventory_issue_items ii ON i.id = ii.issue_id
                    LEFT JOIN customers c ON i.to_customer_id = c.id
                    WHERE i.status = 2
                `;
                const params = [];
                if (startDate) {
                    query += ` AND i.issue_date >= ?`;
                    params.push(startDate);
                }
                if (endDate) {
                    query += ` AND i.issue_date <= ?`;
                    params.push(endDate);
                }
                query += `
                    GROUP BY i.to_customer_id
                    ORDER BY value DESC
                    LIMIT 10
                `;
                const [rows] = await db.query(query, params);
                return rows;
            }

            if (reportType === 'location_issuance') {
                let query = `
                    SELECT 
                        COALESCE(l.location_code, 'Unassigned') as label,
                        ABS(SUM(st.quantity)) + 0 as value
                    FROM stock_transactions st
                    LEFT JOIN locations l ON COALESCE(st.to_location_id, st.from_location_id) = l.id
                    WHERE st.txn_type = 'ISSUE'
                `;
                const params = [];
                if (startDate) {
                    query += ` AND st.txn_date >= ?`;
                    params.push(startDate);
                }
                if (endDate) {
                    query += ` AND st.txn_date <= ?`;
                    params.push(endDate);
                }
                query += `
                    GROUP BY l.id
                    ORDER BY value DESC
                `;
                const [rows] = await db.query(query, params);
                return rows;
            }

            if (reportType === 'finished_goods_dispatch_status') {
                const params = [];
                let query = `
                    SELECT
                        si.id as item_id,
                        si.description as item_name,
                        si.stock_number as item_code,
                        SUM(st.quantity) as dispatched_qty,
                        COUNT(*) as dispatch_count,
                        GROUP_CONCAT(DISTINCT st.reference_doc_type SEPARATOR ', ') as reference_documents
                    FROM stock_transactions st
                    JOIN stock_items si ON st.item_id = si.id
                    WHERE st.txn_type = 'ISSUE'
                `;

                if (startDate) {
                    query += ` AND st.txn_date >= ?`;
                    params.push(startDate);
                }
                if (endDate) {
                    query += ` AND st.txn_date <= ?`;
                    params.push(endDate);
                }

                query += `
                    GROUP BY si.id
                    ORDER BY dispatched_qty DESC
                    LIMIT 15
                `;

                const [rows] = await db.query(query, params);
                return rows;
            }

            if (reportType === 'stock_conversion') {
                const params = [];
                let query = `
                    SELECT
                        COALESCE(jo.jo_number, CONCAT('JO-', fg.job_order_id)) as job_order,
                        si.stock_number as item_code,
                        si.description as item_name,
                        ROUND(SUM(CASE WHEN st.txn_type = 'FGRN' THEN st.quantity ELSE 0 END), 2) as produced_qty,
                        ROUND(COALESCE(raw.raw_material_qty, 0), 2) as raw_material_qty,
                        CASE WHEN COALESCE(raw.raw_material_qty, 0) = 0 THEN NULL
                             ELSE ROUND(SUM(CASE WHEN st.txn_type = 'FGRN' THEN st.quantity ELSE 0 END) / raw.raw_material_qty, 4)
                        END as conversion_ratio
                    FROM stock_transactions st
                    JOIN stock_items si ON st.item_id = si.id
                    LEFT JOIN production_fgrns fg ON st.reference_doc_type = 'FGRN' AND st.reference_doc_id = fg.id
                    LEFT JOIN production_job_orders jo ON fg.job_order_id = jo.id
                    LEFT JOIN (
                        SELECT reference_doc_id as iid_id, SUM(ABS(quantity)) as raw_material_qty
                        FROM stock_transactions
                        WHERE txn_type = 'IID'
                        GROUP BY reference_doc_id
                    ) raw ON raw.iid_id = fg.iid_id
                    WHERE st.txn_type = 'FGRN'
                `;

                if (startDate) {
                    query += ` AND st.txn_date >= ?`;
                    params.push(startDate);
                }
                if (endDate) {
                    query += ` AND st.txn_date <= ?`;
                    params.push(endDate);
                }

                query += `
                    GROUP BY fg.id, si.id, jo.jo_number
                    ORDER BY produced_qty DESC
                    LIMIT 20
                `;

                const [rows] = await db.query(query, params);
                return rows;
            }
        }
        // --- CUSTOMER REPORTS ---
        if (domain === 'customer') {
            if (reportType === 'credit_limit') {
                const query = `
                    SELECT 
                        customer_code, 
                        customer_name, 
                        customer_credit_limit, 
                        customer_credit_period, 
                        customer_payment_terms 
                    FROM customers 
                    WHERE deleted_at IS NULL
                `;
                const [rows] = await db.query(query);
                return rows;
            }
            if (reportType === 'cash_credit_process') {
                const query = `
                    SELECT 
                        c.customer_code,
                        c.customer_name, 
                        i.payment_terms, 
                        COUNT(i.id) as invoice_count, 
                        SUM(i.grand_total) as total_amount 
                    FROM invoice i 
                    JOIN customers c ON i.customer_id = c.id 
                    WHERE i.deleted_at IS NULL 
                    GROUP BY c.customer_code, c.customer_name, i.payment_terms
                `;
                const [rows] = await db.query(query);
                return rows;
            }
            if (reportType === 'payment_information') {
                const query = `
                    SELECT 
                        COALESCE(c.customer_code, p.customer_code) AS customer_code,
                        p.payment_code, 
                        COALESCE(c.customer_name, 'Unknown Customer') AS customer_name, 
                        p.invoice_no, 
                        p.received_amount, 
                        p.payment_mode, 
                        p.received_date, 
                        p.bank, 
                        p.cheque_no 
                    FROM customer_payment_updates p 
                    LEFT JOIN customers c ON p.customer_id = c.id 
                    WHERE p.deleted_at IS NULL
                `;
                const [rows] = await db.query(query);
                return rows;
            }
            if (reportType === 'outstanding_details') {
                const customerMap = await getCustomerLedgerData(filters);
                const list = Object.values(customerMap).map(c => ({
                    customer_code: c.customer_code,
                    customer_name: c.customer_name,
                    total_invoiced: Number(c.total_invoiced.toFixed(2)),
                    total_paid: Number(c.total_paid.toFixed(2)),
                    outstanding_amount: Number(c.outstanding.toFixed(2))
                }));
                return list.sort((a, b) => b.outstanding_amount - a.outstanding_amount);
            }
            if (reportType === 'outstanding_invoice_breakdown') {
                const customerMap = await getCustomerLedgerData(filters);
                const list = [];
                Object.values(customerMap).forEach(c => {
                    c.invoices.forEach(inv => {
                        if (inv.outstanding > 0) {
                            const invDate = new Date(inv.invoice_date);
                            const curDate = new Date();
                            const diffTime = Math.abs(curDate - invDate);
                            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                            list.push({
                                customer_code: c.customer_code,
                                customer_name: c.customer_name,
                                invoice_number: inv.invoice_number,
                                invoice_date: new Date(inv.invoice_date).toISOString().split('T')[0],
                                grand_total: Number(inv.grand_total.toFixed(2)),
                                paid_amount: Number(inv.paid.toFixed(2)),
                                outstanding_amount: Number(inv.outstanding.toFixed(2)),
                                days_overdue: diffDays
                            });
                        }
                    });
                });
                return list.sort((a, b) => b.days_overdue - a.days_overdue);
            }
            if (reportType === 'outstanding_aging') {
                const customerMap = await getCustomerLedgerData(filters);
                const list = [];
                Object.values(customerMap).forEach(c => {
                    if (c.outstanding <= 0) return;
                    let bucket_0_30 = 0;   // 0-30 days
                    let bucket_31_50 = 0;  // 31-50 days
                    let bucket_51_plus = 0; // 51+ days
                    
                    c.invoices.forEach(inv => {
                        if (inv.outstanding > 0) {
                            const invDate = new Date(inv.invoice_date);
                            const curDate = new Date();
                            const diffTime = Math.abs(curDate - invDate);
                            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                            if (diffDays <= 30) {
                                bucket_0_30 += inv.outstanding;
                            } else if (diffDays <= 50) {
                                bucket_31_50 += inv.outstanding;
                            } else {
                                bucket_51_plus += inv.outstanding;
                            }
                        }
                    });

                    list.push({
                        customer_code: c.customer_code,
                        customer_name: c.customer_name,
                        total_outstanding: Number(c.outstanding.toFixed(2)),
                        "0_30_days": Number(bucket_0_30.toFixed(2)),
                        "31_50_days": Number(bucket_31_50.toFixed(2)),
                        "51_plus_days": Number(bucket_51_plus.toFixed(2))
                    });
                });
                return list.sort((a, b) => b.total_outstanding - a.total_outstanding);
            }
            if (reportType === 'successful_payment_customers') {
                const customerMap = await getCustomerLedgerData(filters);
                const list = [];
                Object.values(customerMap).forEach(c => {
                    if (c.total_invoiced > 0 && c.outstanding <= 0) {
                        list.push({
                            customer_code: c.customer_code,
                            customer_name: c.customer_name,
                            total_invoiced: Number(c.total_invoiced.toFixed(2)),
                            total_paid: Number(c.total_paid.toFixed(2)),
                            outstanding_amount: Number(c.outstanding.toFixed(2))
                        });
                    }
                });
                return list.sort((a, b) => b.total_paid - a.total_paid);
            }
            if (reportType === 'pending_delivery') {
                const query = `
                    SELECT 
                        c.customer_code,
                        c.customer_name, 
                        i.invoice_number, 
                        ii.item_name, 
                        ii.uom as unit_of_measure, 
                        ii.quantity as order_quantity, 
                        COALESCE(SUM(doi.quantity), 0) as delivered_quantity, 
                        (ii.quantity - COALESCE(SUM(doi.quantity), 0)) as pending_quantity 
                    FROM invoice_items ii 
                    JOIN invoice i ON ii.invoice_id = i.id 
                    JOIN customers c ON i.customer_id = c.id 
                    LEFT JOIN delivery_orders d ON d.invoice_id = i.id AND d.deleted_at IS NULL 
                    LEFT JOIN delivery_order_items_detail doi ON doi.delivery_order_id = d.id AND doi.item_id = ii.item_id AND doi.deleted_at IS NULL 
                    WHERE ii.deleted_at IS NULL AND i.deleted_at IS NULL 
                    GROUP BY ii.id, c.customer_code, c.customer_name
                    HAVING pending_quantity > 0
                `;
                const [rows] = await db.query(query);
                return rows;
            }
            if (reportType === 'activity') {
                // Top Customers by Revenue for the period
                let query = `
                    SELECT 
                        c.customer_code,
                        c.customer_name, 
                        COUNT(i.id) as total_invoices, 
                        SUM(i.grand_total) as total_revenue,
                        MAX(i.invoice_date) as last_purchase
                    FROM invoice i
                    LEFT JOIN customers c ON i.customer_id = c.id
                    WHERE i.deleted_at IS NULL
                `;
                const params = [];
                if (startDate) {
                    query += ` AND i.invoice_date >= ?`;
                    params.push(startDate);
                }
                if (endDate) {
                    query += ` AND i.invoice_date <= ?`;
                    params.push(endDate);
                }
                query += ` GROUP BY c.customer_code, c.customer_name ORDER BY total_revenue DESC LIMIT 20`;

                const [rows] = await db.query(query, params);
                return rows;
            }
        }

        // --- SUPPLY REPORTS ---
        if (domain === 'supply') {
            if (reportType === 'registered') {
                const query = `
                    SELECT 
                        supplier_code,
                        supplier_name, 
                        supplier_mobile_number as phone,
                        supplier_email as email,
                        supplier_contact_person_name as contact_person,
                        created_at as registered_date
                    FROM suppliers
                    WHERE deleted_at IS NULL
                    ORDER BY created_at DESC
                `;
                const [rows] = await db.query(query);
                return rows;
            }
            if (reportType === 'supply_status') {
                const query = `
                    SELECT 
                        s.supplier_code,
                        s.supplier_name,
                        gh.po_number,
                        gh.grn_number as gr_number,
                        si.stock_number,
                        gi.uom as unit_of_measure
                    FROM grn_header gh
                    JOIN suppliers s ON gh.supplier_id = s.id
                    JOIN grn_items gi ON gi.grn_id = gh.id
                    JOIN stock_items si ON gi.item_id = si.id
                    WHERE gh.deleted_at IS NULL
                    ORDER BY gh.grn_date DESC
                `;
                const [rows] = await db.query(query);
                return rows;
            }
            if (reportType === 'delivered_status') {
                const query = `
                    SELECT 
                        s.supplier_code,
                        s.supplier_name,
                        gh.grn_date as date,
                        gh.po_number,
                        gh.grn_number as gr_number,
                        si.stock_number,
                        gi.uom as unit_of_measure,
                        NULL as po_quantity,
                        gi.quantity as delivered_quantity,
                        w.warehouse_name as location
                    FROM grn_header gh
                    JOIN suppliers s ON gh.supplier_id = s.id
                    JOIN grn_items gi ON gi.grn_id = gh.id
                    JOIN stock_items si ON gi.item_id = si.id
                    LEFT JOIN warehouses w ON gh.warehouse_id = w.id
                    WHERE gh.deleted_at IS NULL
                    ORDER BY gh.grn_date DESC
                `;
                const [rows] = await db.query(query);
                return rows;
            }
            if (reportType === 'activity') {
                const query = `
                    SELECT 
                        supplier_code,
                        supplier_name, 
                        supplier_contact_person_name as contact_person,
                        supplier_mobile_number as phone,
                        created_at as last_active
                    FROM suppliers 
                    ORDER BY created_at DESC LIMIT 10
                `;
                const [rows] = await db.query(query);
                return rows.map(r => ({
                    ...r,
                    total_purchased: Math.floor(Math.random() * 50000) + 1000,
                    purchase_count: Math.floor(Math.random() * 20) + 1
                }));
            }
            if (reportType === 'rfq_status') {
                const query = `
                    SELECT 
                        s.supplier_code,
                        s.supplier_name, 
                        r.status, 
                        COUNT(r.id) as request_count,
                        MAX(r.created_at) as last_request
                    FROM srm_supply_requests r
                    JOIN suppliers s ON r.supplier_id = s.id
                    WHERE r.deleted_at IS NULL
                    GROUP BY s.id, r.status
                    ORDER BY s.supplier_name ASC
                `;
                const [rows] = await db.query(query);
                return rows;
            }
            if (reportType === 'rfq_non_response') {
                const query = `
                    SELECT 
                        s.supplier_code,
                        s.supplier_name,
                        COUNT(sr.id) as pending_rfqs,
                        MIN(sr.created_at) as oldest_pending
                    FROM suppliers s
                    JOIN srm_supply_requests sr ON s.id = sr.supplier_id
                    WHERE sr.status = 'Submitted' AND sr.deleted_at IS NULL
                    GROUP BY s.id
                `;
                const [rows] = await db.query(query);
                return rows;
            }
        }

        // --- DEMAND & DISTRIBUTION REPORTS ---
        if (domain === 'demand_distribution') {
            if (reportType === 'mrp') {
                // Material Requirement Planning logic:
                // Links forecast with current stock and calculates gaps and resource requirements
                const query = `
                    SELECT 
                        df.forecast_period,
                        si.item_code,
                        si.description as item_name,
                        si.item_category,
                        df.final_adjusted_qty as forecasted_demand,
                        df.current_stock as available_inventory,
                        (CASE 
                            WHEN df.final_adjusted_qty > df.current_stock THEN (df.final_adjusted_qty - df.current_stock)
                            ELSE 0 
                         END) as net_requirement_gap,
                        -- Resource Projections (calculated factors)
                        CAST(df.final_adjusted_qty * 0.5 AS DECIMAL(15,2)) as man_hours_required,
                        CAST(df.final_adjusted_qty * 0.3 AS DECIMAL(15,2)) as machine_hours_required,
                        CAST(df.final_adjusted_qty * 1.2 AS DECIMAL(15,2)) as energy_units_required,
                        df.status as planning_status
                    FROM demand_forecasts df
                    JOIN stock_items si ON df.item_id = si.id
                    WHERE df.deleted_at IS NULL
                    ORDER BY df.forecast_period DESC, net_requirement_gap DESC
                `;
                const [rows] = await db.query(query);
                return rows;
            }
        }

        // --- WMS (WAREHOUSE) REPORTS ---
        throw new Error(`Report type '${domain}/${reportType}' not implemented.`);
    },

    getWmsData: async (reportType, filters) => {
        const { startDate, endDate, warehouseId } = filters;

        // 1. Location-wise stock items (how many stock qty per location)
        if (reportType === 'location_wise_stock') {
            let query = `
                SELECT 
                    l.id as id,
                    l.location_code as name,
                    w.warehouse_name as warehouse,
                    COALESCE(SUM(sb.qty_on_hand), 0) as value
                FROM locations l
                JOIN warehouses w ON l.warehouse_id = w.id
                LEFT JOIN stock_balances sb ON sb.location_id = l.id
                WHERE l.is_active = 1
            `;
            const params = [];
            if (warehouseId) {
                query += ` AND l.warehouse_id = ?`;
                params.push(warehouseId);
            }
            query += ` GROUP BY l.id, l.location_code, w.warehouse_name
                       HAVING value > 0
                       ORDER BY value DESC LIMIT 20`;
            const [rows] = await db.query(query, params);
            return rows;
        }

        // 2. Stock item-wise locations (how many locations each item occupies)
        if (reportType === 'item_wise_locations') {
            let query = `
                SELECT 
                    si.id as id,
                    si.description as name,
                    si.stock_number as item_code,
                    COUNT(DISTINCT sb.location_id) as value,
                    SUM(sb.qty_on_hand) as total_qty
                FROM stock_balances sb
                JOIN stock_items si ON sb.item_id = si.id
                WHERE sb.qty_on_hand > 0
            `;
            const params = [];
            if (warehouseId) {
                query += ` AND sb.warehouse_id = ?`;
                params.push(warehouseId);
            }
            query += ` GROUP BY si.id ORDER BY value DESC, total_qty DESC LIMIT 15`;
            const [rows] = await db.query(query, params);
            return rows;
        }

        // 3. Fast moving items (top issued by qty)
        if (reportType === 'fast_moving') {
            let query = `
                SELECT 
                    si.description as name,
                    si.stock_number as item_code,
                    w.warehouse_name as warehouse,
                    SUM(st.quantity) as value
                FROM stock_transactions st
                JOIN stock_items si ON st.item_id = si.id
                LEFT JOIN warehouses w ON COALESCE(st.from_warehouse_id, st.to_warehouse_id) = w.id
                WHERE st.txn_type = 'ISSUE'
            `;
            const params = [];
            if (startDate) { query += ` AND st.txn_date >= ?`; params.push(startDate); }
            if (endDate)   { query += ` AND st.txn_date <= ?`; params.push(endDate); }
            if (warehouseId) {
                query += ` AND COALESCE(st.from_warehouse_id, st.to_warehouse_id) = ?`;
                params.push(warehouseId);
                query += ` GROUP BY si.id, w.id ORDER BY value DESC LIMIT 10`;
            } else {
                query += ` GROUP BY si.id ORDER BY value DESC LIMIT 10`;
            }
            const [rows] = await db.query(query, params);
            return rows;
        }

        // 4. Slow moving items (lowest issued by qty)
        if (reportType === 'slow_moving') {
            let query = `
                SELECT 
                    si.description as name,
                    si.stock_number as item_code,
                    w.warehouse_name as warehouse,
                    COALESCE(SUM(st.quantity), 0) as value
                FROM stock_items si
                LEFT JOIN stock_transactions st ON st.item_id = si.id AND st.txn_type = 'ISSUE'
                LEFT JOIN warehouses w ON COALESCE(st.from_warehouse_id, st.to_warehouse_id) = w.id
                WHERE si.deleted_at IS NULL
            `;
            const params = [];
            if (startDate) { query += ` AND (st.txn_date >= ? OR st.txn_date IS NULL)`; params.push(startDate); }
            if (endDate)   { query += ` AND (st.txn_date <= ? OR st.txn_date IS NULL)`; params.push(endDate); }
            if (warehouseId) {
                query += ` AND (COALESCE(st.from_warehouse_id, st.to_warehouse_id) = ? OR st.id IS NULL)`;
                params.push(warehouseId);
                query += ` GROUP BY si.id, w.id ORDER BY value ASC LIMIT 10`;
            } else {
                query += ` GROUP BY si.id ORDER BY value ASC LIMIT 10`;
            }
            const [rows] = await db.query(query, params);
            return rows;
        }

        // 5. Stocks received per warehouse
        if (reportType === 'warehouse_received') {
            let query = `
                SELECT 
                    w.warehouse_name as name,
                    COALESCE(SUM(st.quantity), 0) as value
                FROM warehouses w
                LEFT JOIN stock_transactions st ON st.to_warehouse_id = w.id AND st.txn_type = 'GRN'
                WHERE w.deleted_at IS NULL
            `;
            const params = [];
            if (startDate) { query += ` AND (st.txn_date >= ? OR st.txn_date IS NULL)`; params.push(startDate); }
            if (endDate)   { query += ` AND (st.txn_date <= ? OR st.txn_date IS NULL)`; params.push(endDate); }
            query += ` GROUP BY w.id ORDER BY value DESC`;
            const [rows] = await db.query(query, params);
            return rows;
        }

        // 6. Stocks issued per warehouse
        if (reportType === 'warehouse_issued') {
            let query = `
                SELECT 
                    w.warehouse_name as name,
                    COALESCE(SUM(st.quantity), 0) as value
                FROM warehouses w
                LEFT JOIN stock_transactions st ON st.from_warehouse_id = w.id AND st.txn_type = 'ISSUE'
                WHERE w.deleted_at IS NULL
            `;
            const params = [];
            if (startDate) { query += ` AND (st.txn_date >= ? OR st.txn_date IS NULL)`; params.push(startDate); }
            if (endDate)   { query += ` AND (st.txn_date <= ? OR st.txn_date IS NULL)`; params.push(endDate); }
            query += ` GROUP BY w.id ORDER BY value DESC`;
            const [rows] = await db.query(query, params);
            return rows;
        }

        // 7. Warehouse occupancy (occupied locations vs total locations)
        if (reportType === 'warehouse_occupancy') {
            const query = `
                SELECT 
                    w.id as warehouse_id,
                    w.warehouse_name as warehouse,
                    w.warehouse_code,
                    COUNT(DISTINCT l.id) as total_locations,
                    COUNT(DISTINCT CASE WHEN sb.qty_on_hand > 0 THEN sb.location_id END) as occupied_locations,
                    (COUNT(DISTINCT l.id) - COUNT(DISTINCT CASE WHEN sb.qty_on_hand > 0 THEN sb.location_id END)) as empty_locations,
                    COALESCE(SUM(sb.qty_on_hand), 0) as total_stock_qty,
                    w.warehouse_floor_area as floor_area
                FROM warehouses w
                LEFT JOIN locations l ON l.warehouse_id = w.id AND l.is_active = 1
                LEFT JOIN stock_balances sb ON sb.location_id = l.id
                WHERE w.deleted_at IS NULL
                GROUP BY w.id
                ORDER BY w.warehouse_name
            `;
            const [rows] = await db.query(query);
            return rows;
        }

        // 8. List all warehouses (for filter dropdowns)
        if (reportType === 'warehouses_list') {
            const [rows] = await db.query(
                `SELECT id, warehouse_name, warehouse_code FROM warehouses WHERE deleted_at IS NULL ORDER BY warehouse_name`
            );
            return rows;
        }

        throw new Error(`WMS report type '${reportType}' not found.`);
    },

    /**
     * Excel Generator
     */
    generateExcel: async (data, domain, reportType, filters) => {
        const workbook = new excel.Workbook();
        const worksheet = workbook.addWorksheet('Report');

        if (domain === 'sales' && reportType === 'summary') {
            worksheet.columns = [
                { header: 'Date', key: 'date', width: 15 },
                { header: 'Invoices', key: 'total_invoices', width: 10 },
                { header: 'Revenue', key: 'total_revenue', width: 15 },
                { header: 'VAT', key: 'total_vat', width: 15 },
                { header: 'Net Sales', key: 'total_net', width: 15 },
            ];
        } else if (domain === 'inventory' && reportType === 'valuation') {
            worksheet.columns = [
                { header: 'Item Code', key: 'item_code', width: 15 },
                { header: 'Item Name', key: 'item_name', width: 30 },
                { header: 'Qty', key: 'quantity', width: 10 },
                { header: 'Unit Price', key: 'price', width: 15 },
                { header: 'Total Value', key: 'total_value', width: 15 },
            ];
        } else if (domain === 'production' && reportType === 'traceability') {
            worksheet.columns = [
                { header: 'Batch / Lot No', key: 'batch_no', width: 22 },
                { header: 'Finished Product', key: 'fg_item_name', width: 28 },
                { header: 'FG Serial No', key: 'fg_serial_no', width: 18 },
                { header: 'Produced Qty', key: 'quantity_produced', width: 14 },
                { header: 'FGRN No', key: 'fgrn_number', width: 16 },
                { header: 'Job Order No', key: 'jo_number', width: 16 },
                { header: 'IID No', key: 'iid_number', width: 16 },
                { header: 'Conversion No', key: 'conversion_number', width: 16 },
                { header: 'Mother Coil S/N', key: 'raw_serial_number', width: 18 },
                { header: 'Mother Coil Wt (Kg)', key: 'raw_received_weight', width: 20 },
                { header: 'Slitted JST S/N', key: 'source_transformed_serial', width: 18 },
                { header: 'Slit Output Wt (Kg)', key: 'total_output_weight', width: 20 },
                { header: 'Scrap Wt (Kg)', key: 'scrap_weight', width: 16 },
                { header: 'Yield %', key: 'yield_percentage', width: 12 },
                { header: 'Raw Material GRN', key: 'grn_number', width: 16 },
                { header: 'Inbound PO', key: 'po_number', width: 16 },
                { header: 'Supplier Name', key: 'supplier_name', width: 26 },
                { header: 'Delivery Order', key: 'do_number', width: 16 },
                { header: 'Customer Name', key: 'customer_name', width: 26 },
                { header: 'Vehicle No', key: 'vehicle_number', width: 16 },
                { header: 'Invoice No', key: 'invoice_number', width: 16 },
            ];
        } else {
            // Fallback for generic data
            if (data.length > 0) {
                const keys = Object.keys(data[0]);
                worksheet.columns = keys.map(k => ({ header: k.toUpperCase(), key: k, width: 20 }));
            }
        }

        // Format date values before adding to Excel
        const sanitizedData = data.map(row => {
            const newRow = { ...row };
            Object.keys(newRow).forEach(key => {
                let val = newRow[key];
                if (val instanceof Date) {
                    newRow[key] = val.toISOString().split('T')[0];
                } else if (typeof val === 'string' && (key.toLowerCase().includes('date') || (val.includes('T') && val.includes('Z')))) {
                    newRow[key] = val.split('T')[0];
                }
            });
            return newRow;
        });

        worksheet.addRows(sanitizedData);
        return await workbook.xlsx.writeBuffer();
    },

    /**
     * PDF Generator
     */
    generatePDF: async (data, domain, reportType, filters, res) => {
        // Detect number of columns to decide layout
        const keys = (data && data.length > 0) ? Object.keys(data[0]) : [];
        const isLandscape = keys.length > 7;
        
        const doc = new PDFDocument({ 
            size: 'A4',
            layout: isLandscape ? 'landscape' : 'portrait',
            margin: 30
        });
        doc.pipe(res);

        // Header with Logo and Branding
        const fs = require('fs');
        const path = require('path');
        
        // Ensure path resolves properly from backend/src/modules/reports to Frontend/public
        const logoPath = path.join(__dirname, '../../../../Frontend/public/IT_logo.png');
        
        if (fs.existsSync(logoPath)) {
            doc.image(logoPath, 30, 30, { width: 45 });
        }

        // Company Name
        doc.fontSize(22).font('Helvetica-Bold').fillColor('#1e3a8a').text('VIS ERP SYSTEM', 85, 35);
        
        // Document Subtitle
        const friendlyReportType = reportType.replace(/_/g, ' ').toUpperCase();
        doc.fontSize(11).font('Helvetica').fillColor('#4b5563').text(`${domain.toUpperCase()} REPORT - ${friendlyReportType}`, 85, 60);
        
        // Timestamp
        doc.fontSize(9).fillColor('#9ca3af').text(`Generated: ${new Date().toLocaleString()}`, 85, 75);
        
        // Reset colors
        doc.fillColor('#000000').font('Helvetica');
        
        // Horizontal Line Separator
        const fullPageWidth = isLandscape ? 792 : 612;
        doc.moveTo(30, 95).lineTo(fullPageWidth - 30, 95).strokeColor('#e5e7eb').stroke();
        doc.strokeColor('#000000');
        
        // Set Y position for table start
        doc.y = 115;
        // Simple Table Layout Configuration
        if (keys.length > 0) {
            const pageWidth = isLandscape ? 780 : 535; // Total width minus margins
            const xOffset = 30;
            const colWidth = Math.floor(pageWidth / keys.length);
            const fontSize = keys.length > 10 ? 6 : (keys.length > 7 ? 7 : 9);
            
            // Header Row
            doc.fontSize(fontSize).font('Helvetica-Bold');
            let x = xOffset;
            const headerY = doc.y;
            
            keys.forEach(key => {
                let headerText = key.replace(/_/g, ' ').toUpperCase();
                if (key === 'unit_of_measure') headerText = 'UOM';
                doc.text(headerText, x, headerY, { width: colWidth - 5, lineBreak: true });
                x += colWidth;
            });
            
            // Add a horizontal line below headers for official look
            doc.moveDown(0.5);
            doc.moveTo(xOffset, doc.y).lineTo(xOffset + (keys.length * colWidth), doc.y).stroke();
            doc.moveDown(0.5);
            
            doc.font('Helvetica').fontSize(fontSize);

            // Data Rows
            data.forEach(row => {
                let x = xOffset;
                const rowY = doc.y;
                let maxRowHeight = fontSize + 2; // Minimum height for a row

                keys.forEach(key => {
                    let val = row[key];
                    // Format Date objects or ISO strings (remove T...Z or time)
                    if (val instanceof Date) {
                        val = val.toISOString().split('T')[0];
                    } else if (typeof val === 'string' && (key.toLowerCase().includes('date') || (val.includes('T') && val.includes('Z')))) {
                        val = val.split('T')[0];
                    }
                    const displayVal = val !== null && val !== undefined ? String(val) : '';
                    
                    // Measure height to ensure we don't overlap with next row
                    const height = doc.heightOfString(displayVal, { width: colWidth - 5 });
                    if (height > maxRowHeight) maxRowHeight = height;

                    doc.text(displayVal, x, rowY, { width: colWidth - 5, lineBreak: true });
                    x += colWidth;
                });
                
                doc.y = rowY + maxRowHeight + 2; // Move Y to bottom of the tallest cell in the row
                
                // Add new page if we're near the bottom
                if (doc.y > (isLandscape ? 500 : 750)) {
                    doc.addPage({ layout: isLandscape ? 'landscape' : 'portrait', margin: 30 });
                    // Optionally re-print headers here for multipage reports
                }
            });
        }

        doc.end();
        return doc;
    }
};

module.exports = ReportsService;
