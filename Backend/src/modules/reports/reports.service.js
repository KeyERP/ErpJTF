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
            if (reportType === 'activity') {
                // Top Customers by Revenue for the period
                let query = `
                    SELECT 
                        c.customer_name, 
                        COUNT(i.id) as total_invoices, 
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
                query += ` GROUP BY c.customer_name ORDER BY total_spent DESC LIMIT 20`;

                const [rows] = await db.query(query, params);
                return rows;
            }
        }

        // --- SUPPLY REPORTS ---
        if (domain === 'supply') {
            if (reportType === 'activity') {
                // Mock Supply Activity (Since no Purchase Order table exists yet)
                // We can return recently added suppliers as a proxy for "activity"
                // Or just return mock data for the demo
                const query = `
                    SELECT 
                        supplier_name, 
                        supplier_code,
                        contact_person,
                        phone,
                        created_at as last_active
                    FROM suppliers 
                    ORDER BY created_at DESC LIMIT 10
                `;
                const [rows] = await db.query(query);
                // Augment with mock "Purchase Volume" for the report viz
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
