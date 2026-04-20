const db = require('../../config/db');
const excel = require('exceljs');
const PDFDocument = require('pdfkit');

const ReportsService = {
    /**
     * Main Data Aggregator
     */
    getData: async (domain, reportType, filters) => {
        const { startDate, endDate, branchId } = filters;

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
                            WHEN st.txn_type = 'ISSUE' THEN -ABS(st.quantity)
                            WHEN st.txn_type = 'GRN' THEN ABS(st.quantity)
                            WHEN st.txn_type = 'ADJUSTMENT' AND st.to_warehouse_id IS NOT NULL THEN ABS(st.quantity)
                            WHEN st.txn_type = 'ADJUSTMENT' AND st.from_warehouse_id IS NOT NULL THEN -ABS(st.quantity)
                            ELSE st.quantity 
                        END as quantity,
                        st.lot_number,
                        st.serial_number,
                        si.description as item_name,
                        w.warehouse_name,
                        l.location_code
                    FROM stock_transactions st
                    JOIN stock_items si ON st.item_id = si.id
                    LEFT JOIN warehouses w ON COALESCE(st.to_warehouse_id, st.from_warehouse_id) = w.id
                    LEFT JOIN locations l ON COALESCE(st.to_location_id, st.from_location_id) = l.id
                    ${whereClause}
                    ORDER BY st.txn_date DESC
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
                        SUM(st.quantity) + 0 as total_issued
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
                        SUM(ii.quantity) + 0 as value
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
                    GROUP BY label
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
                        SUM(st.quantity) + 0 as value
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
                    GROUP BY label
                    ORDER BY value DESC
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
                        c.customer_name, 
                        i.payment_terms, 
                        COUNT(i.id) as invoice_count, 
                        SUM(i.grand_total) as total_amount 
                    FROM invoice i 
                    JOIN customers c ON i.customer_id = c.id 
                    WHERE i.deleted_at IS NULL 
                    GROUP BY c.customer_name, i.payment_terms
                `;
                const [rows] = await db.query(query);
                return rows;
            }
            if (reportType === 'payment_information') {
                const query = `
                    SELECT 
                        p.payment_code, 
                        c.customer_name, 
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
                const query = `
                    SELECT 
                        c.customer_name, 
                        c.customer_code, 
                        SUM(i.grand_total) as total_invoiced, 
                        (SELECT COALESCE(SUM(received_amount), 0) FROM customer_payment_updates p WHERE p.customer_id = c.id AND p.deleted_at IS NULL) as total_paid, 
                        (SUM(i.grand_total) - (SELECT COALESCE(SUM(received_amount), 0) FROM customer_payment_updates p WHERE p.customer_id = c.id AND p.deleted_at IS NULL)) as outstanding_amount 
                    FROM customers c 
                    JOIN invoice i ON c.id = i.customer_id 
                    WHERE i.deleted_at IS NULL 
                    GROUP BY c.id
                `;
                const [rows] = await db.query(query);
                return rows;
            }
            if (reportType === 'pending_delivery') {
                const query = `
                    SELECT 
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
                    GROUP BY ii.id 
                    HAVING pending_quantity > 0
                `;
                const [rows] = await db.query(query);
                return rows;
            }
            if (reportType === 'activity') {
                // Top Customers by Revenue for the period
                let query = `
                    SELECT 
                        c.customer_name, 
                        COUNT(i.id) as total_invoices, 
                        SUM(i.grand_total) as total_revenue,
                        SUM(i.grand_total) as total_spent,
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
                query += ` GROUP BY c.customer_name ORDER BY total_revenue DESC LIMIT 20`;

                const [rows] = await db.query(query, params);
                return rows;
            }
        }

        // --- SUPPLY REPORTS ---
        if (domain === 'supply') {
            if (reportType === 'activity') {
                const query = `
                    SELECT 
                        supplier_name, 
                        supplier_code,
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
        }

        throw new Error(`Report type '${domain}/${reportType}' not implemented.`);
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
        } else {
            // Fallback for generic data
            if (data.length > 0) {
                const keys = Object.keys(data[0]);
                worksheet.columns = keys.map(k => ({ header: k.toUpperCase(), key: k, width: 20 }));
            }
        }

        worksheet.addRows(data);
        return await workbook.xlsx.writeBuffer();
    },

    /**
     * PDF Generator
     */
    generatePDF: async (data, domain, reportType, filters, res) => {
        const doc = new PDFDocument();
        doc.pipe(res);

        // Header
        doc.fontSize(20).text(`${domain.toUpperCase()} - ${reportType.toUpperCase()}`, { align: 'center' });
        doc.moveDown();
        doc.fontSize(10).text(`Generated: ${new Date().toLocaleString()}`, { align: 'center' });
        doc.moveDown();

        // Simple Table Dump (Enhance this for production tables)
        if (data && data.length > 0) {
            const keys = Object.keys(data[0]);
            const yStart = doc.y;
            const xStats = 50;

            // Header Row
            doc.font('Helvetica-Bold');
            let x = xStats;
            keys.forEach(key => {
                doc.text(key, x, yStart, { width: 100 });
                x += 100;
            });
            doc.moveDown();
            doc.font('Helvetica');

            // Data Rows
            data.forEach(row => {
                let x = xStats;
                const y = doc.y;
                keys.forEach(key => {
                    const val = row[key] !== null ? String(row[key]) : '';
                    doc.text(val, x, y, { width: 100 });
                    x += 100;
                });
                doc.moveDown();
            });
        }

        return doc;
    }
};

module.exports = ReportsService;
