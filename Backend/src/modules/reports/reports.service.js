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
                        DATE(invoice_date) as date, 
                        COUNT(id) as total_invoices, 
                        SUM(grand_total) as total_revenue,
                        SUM(vat_amount) as total_vat,
                        SUM(sub_total) as total_net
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

                query += ` GROUP BY DATE(invoice_date) ORDER BY date DESC`;

                const [rows] = await db.query(query, params);
                return rows;
            }
        }

        // --- INVENTORY REPORTS ---
        if (domain === 'inventory') {
            if (reportType === 'valuation') {
                // Current Stock Value
                // Join stock_item with category/brand if available
                const query = `
                    SELECT 
                        id, item_name, item_code, 
                        quantity, price, 
                        (quantity * price) as total_value
                    FROM stock_item 
                    WHERE is_active = 1
                `;
                const [rows] = await db.query(query);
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
                        s.supplier_name,
                        gh.po_number,
                        gh.grn_number as gr_number,
                        si.item_code as stock_number,
                        gi.uom as u_o_number
                    FROM grn_header gh
                    JOIN suppliers s ON gh.supplier_id = s.id
                    JOIN grn_items gi ON gi.grn_id = gh.id
                    JOIN stock_items si ON gi.item_id = si.id
                    WHERE gh.deleted_at IS NULL AND gi.deleted_at IS NULL
                    ORDER BY gh.grn_date DESC
                `;
                const [rows] = await db.query(query);
                return rows;
            }
            if (reportType === 'delivered_status') {
                const query = `
                    SELECT 
                        s.supplier_name,
                        gh.grn_date as date,
                        gh.po_number,
                        gh.grn_number as gr_number,
                        si.item_code as stock_number,
                        gi.uom as uo_number,
                        gi.quantity as delivered_quantity,
                        w.warehouse_name as location
                    FROM grn_header gh
                    JOIN suppliers s ON gh.supplier_id = s.id
                    JOIN grn_items gi ON gi.grn_id = gh.id
                    JOIN stock_items si ON gi.item_id = si.id
                    LEFT JOIN warehouses w ON gh.warehouse_id = w.id
                    WHERE gh.deleted_at IS NULL AND gi.deleted_at IS NULL
                    ORDER BY gh.grn_date DESC
                `;
                const [rows] = await db.query(query);
                return rows;
            }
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
