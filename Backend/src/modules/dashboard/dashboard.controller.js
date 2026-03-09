const db = require("../../config/db");

const DashboardController = {
    getStats: async (req, res) => {
        try {
            console.log("Fetching Dashboard Stats...");

            // 1. Invoice Counts & Totals
            // Using COALESCE to handle nulls if table is empty
            const [invoiceStats] = await db.query(`
                SELECT 
                    COUNT(*) as total_count, 
                    COALESCE(SUM(grand_total), 0) as total_value 
                FROM invoice 
                WHERE deleted_at IS NULL
            `);

            // 2. Paid vs Unpaid (Simplistic approximation: If payment module links, we use it. 
            // For now, let's assume all are "Pending" or map a status if it exists. 
            // Since we don't have a clear 'status' column in the model view, I will rely on logic or placeholders)
            // Checking if 'status' column exists by chance or if we should just show "Projected vs Actual"
            // Let's implement a 'paid' check if possible. 
            // Actually, let's look at 'customer_payment_updates' table logic. 
            // It seems complex to join right now without deeper analysis of that module. 
            // I will return 'total' and valid 'recent' invoices.

            // 3. Recent/Outstanding Invoices (Last 5)
            const [recentInvoices] = await db.query(`
                SELECT i.id, i.invoice_number, i.invoice_date, i.grand_total, c.customer_name as client
                FROM invoice i
                LEFT JOIN customers c ON i.customer_id = c.id
                WHERE i.deleted_at IS NULL
                ORDER BY i.created_at DESC
                LIMIT 5
            `);

            // 4. Top Selling Items (Fast Moving)
            const [topItems] = await db.query(`
                SELECT item_name as name, SUM(quantity) as units 
                FROM invoice_items 
                GROUP BY item_name 
                ORDER BY units DESC 
                LIMIT 5
            `);

            // 5. Weekly Sales Trend (Last 7 days or weeks)
            // Let's do daily sales for the last 7 entries or grouped by date
            const [salesTrend] = await db.query(`
                SELECT DATE_FORMAT(invoice_date, '%a') as name, SUM(grand_total) as sales
                FROM invoice
                WHERE deleted_at IS NULL
                GROUP BY invoice_date
                ORDER BY invoice_date DESC
                LIMIT 7
            `);
            // Note: This matches "Mon", "Tue" format if dates correspond. 
            // Reversing to make it chronological
            const chronologicalSales = salesTrend.reverse().map(item => ({
                name: item.name,
                sales: Number(item.sales || 0)
            }));


            res.json({
                success: true,
                counts: {
                    total_invoices: Number(invoiceStats[0].total_count),
                    total_sales: Number(invoiceStats[0].total_value || 0),
                    // Placeholders for now until payment logic matches
                    paid_amount: 0,
                    overdue_amount: 0
                },
                recent_invoices: recentInvoices.map(inv => ({
                    id: inv.invoice_number,
                    client: inv.client || "Unknown",
                    amount: inv.grand_total,
                    due: inv.invoice_date // Using invoice date as due date for now
                })),
                top_items: topItems,
                sales_trend: chronologicalSales
            });

        } catch (err) {
            console.error("DASHBOARD STATS ERROR:", err);
            res.status(500).json({ message: err.message });
        }
    }
};

module.exports = DashboardController;
