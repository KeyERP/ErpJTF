const db = require("../../config/db");

function formatActivityTime(dateStr) {
    if (!dateStr) return "Just now";
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return "Just now";
    
    let hours = date.getHours();
    const minutes = date.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12; // the hour '0' should be '12'
    const minutesStr = minutes < 10 ? '0' + minutes : minutes;
    const timeStr = `${hours}:${minutesStr} ${ampm}`;

    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (date.toDateString() === now.toDateString()) {
        return timeStr;
    } else if (diffDays <= 1) {
        return `Yesterday, ${timeStr}`;
    } else {
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return `${months[date.getMonth()]} ${date.getDate()}, ${timeStr}`;
    }
}

const DashboardController = {
    getStats: async (req, res) => {
        try {
            console.log("Fetching Dashboard Stats...");

            // 1. Invoice Counts & Totals — ALL TIME (for display on card)
            const [invoiceStats] = await db.query(`
                SELECT 
                    COUNT(*) as total_count, 
                    COALESCE(SUM(grand_total), 0) as total_value 
                FROM invoice 
                WHERE deleted_at IS NULL
            `);

            // 1a. Current-week invoice count (for % increment calculation)
            const [currentWeekInvoice] = await db.query(`
                SELECT COUNT(*) as total_count
                FROM invoice 
                WHERE deleted_at IS NULL
                AND invoice_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
            `);

            // 1a. Invoice Counts for Previous Week (for percentage calculations)
            const [prevInvoiceStats] = await db.query(`
                SELECT 
                    COUNT(*) as total_count, 
                    COALESCE(SUM(grand_total), 0) as total_value 
                FROM invoice 
                WHERE deleted_at IS NULL
                AND invoice_date BETWEEN DATE_SUB(CURDATE(), INTERVAL 14 DAY) AND DATE_SUB(CURDATE(), INTERVAL 7 DAY)
            `);

            // 2. Paid amounts — ALL TIME (for display on card)
            const [paymentStats] = await db.query(`
                SELECT COALESCE(SUM(received_amount), 0) as paid_val
                FROM customer_payment_updates
                WHERE deleted_at IS NULL
            `);

            // 2b. Current-week paid amount (for % growth calculation)
            const [currentWeekPayment] = await db.query(`
                SELECT COALESCE(SUM(received_amount), 0) as paid_val
                FROM customer_payment_updates
                WHERE deleted_at IS NULL
                AND created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
            `);

            // 2a. Paid amounts for Previous Week (for percentage calculations)
            const [prevPaymentStats] = await db.query(`
                SELECT COALESCE(SUM(received_amount), 0) as paid_val
                FROM customer_payment_updates
                WHERE deleted_at IS NULL
                AND created_at BETWEEN DATE_SUB(CURDATE(), INTERVAL 14 DAY) AND DATE_SUB(CURDATE(), INTERVAL 7 DAY)
            `);
            const paidAmount = Number(paymentStats[0].paid_val || 0);

            // Overdue amounts (Current Week)
            const [overdueStats] = await db.query(`
                SELECT COALESCE(SUM(grand_total), 0) as overdue_val
                FROM invoice
                WHERE deleted_at IS NULL
                  AND invoice_date < DATE_SUB(CURDATE(), INTERVAL 30 DAY)
            `);

            // Overdue amounts for Previous Week (for reduction calculation)
            const [prevOverdueStats] = await db.query(`
                SELECT COALESCE(SUM(grand_total), 0) as overdue_val
                FROM invoice
                WHERE deleted_at IS NULL
                  AND invoice_date BETWEEN DATE_SUB(CURDATE(), INTERVAL 60 DAY) AND DATE_SUB(CURDATE(), INTERVAL 30 DAY)
            `);
            const overdueAmount = Number(overdueStats[0].overdue_val || 0);

            // ── Sparkline trends (last 7 days) for the 3 summary cards ──

            // Total Invoice count per day
            const [totalInvoiceTrend] = await db.query(`
                SELECT DATE_FORMAT(invoice_date, '%a') as name, COUNT(*) as value
                FROM invoice
                WHERE deleted_at IS NULL
                  AND invoice_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
                GROUP BY DATE(invoice_date)
                ORDER BY DATE(invoice_date) ASC
            `);

            // Paid amount per day
            const [paidInvoiceTrend] = await db.query(`
                SELECT DATE_FORMAT(DATE(created_at), '%a') as name, COALESCE(SUM(received_amount), 0) as value
                FROM customer_payment_updates
                WHERE deleted_at IS NULL
                  AND created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
                GROUP BY DATE(created_at)
                ORDER BY DATE(created_at) ASC
            `);

            // Overdue invoice total per day (invoices older than 30 days, grouped by date)
            const [overdueInvoiceTrend] = await db.query(`
                SELECT DATE_FORMAT(invoice_date, '%a') as name, COALESCE(SUM(grand_total), 0) as value
                FROM invoice
                WHERE deleted_at IS NULL
                  AND invoice_date < DATE_SUB(CURDATE(), INTERVAL 30 DAY)
                  AND invoice_date >= DATE_SUB(CURDATE(), INTERVAL 37 DAY)
                GROUP BY DATE(invoice_date)
                ORDER BY DATE(invoice_date) ASC
            `);


            const [recentInvoices] = await db.query(`
                SELECT i.id, i.invoice_number, i.invoice_date, i.grand_total, i.created_at, c.customer_name as client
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

            // 4.1 Slow Moving Items
            const [slowItems] = await db.query(`
                SELECT item_name as name, SUM(quantity) as units 
                FROM invoice_items 
                GROUP BY item_name 
                ORDER BY units ASC 
                LIMIT 5
            `);

            // 5. Weekly Sales Trend (last 7 days, rolling window, Mon-Sun labels)
            const [salesTrend] = await db.query(`
                SELECT 
                    WEEKDAY(invoice_date) as day_index,
                    DATE_FORMAT(invoice_date, '%a') as day_label,
                    COALESCE(SUM(grand_total), 0) as sales
                FROM invoice
                WHERE deleted_at IS NULL
                  AND DATE(invoice_date) >= CURDATE() - INTERVAL 6 DAY
                  AND DATE(invoice_date) <= CURDATE()
                GROUP BY WEEKDAY(invoice_date), DATE_FORMAT(invoice_date, '%a')
                ORDER BY WEEKDAY(invoice_date) ASC
            `);
            const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
            const salesByDay = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
            salesTrend.forEach(row => {
                salesByDay[row.day_index] = Number(row.sales || 0);
            });
            const chronologicalSales = daysOfWeek.map((name, index) => ({
                name,
                sales: salesByDay[index]
            }));

            // 6. Monthly Sales Trend (Last 6 active months)
            const [monthlyTrend] = await db.query(`
                SELECT DATE_FORMAT(invoice_date, '%b %y') as name, SUM(grand_total) as sales
                FROM invoice
                WHERE deleted_at IS NULL
                GROUP BY DATE_FORMAT(invoice_date, '%Y-%m')
                ORDER BY MIN(invoice_date) DESC
                LIMIT 6
            `);
            const chronologicalMonthly = monthlyTrend.reverse().map(item => ({
                name: item.name,
                sales: Number(item.sales || 0)
            }));

            // 6.1 Dynamic Customer Stats
            const [customerStats] = await db.query(`
                SELECT 
                    COALESCE(SUM(CASE WHEN is_active = 1 AND created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY) THEN 1 ELSE 0 END), 0) as new_customers,
                    COALESCE(SUM(CASE WHEN is_active = 1 AND (created_at < DATE_SUB(CURDATE(), INTERVAL 30 DAY) OR created_at IS NULL) THEN 1 ELSE 0 END), 0) as returning_customers,
                    COALESCE(SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END), 0) as inactive_customers
                FROM customers
                WHERE deleted_at IS NULL
            `);
            const customerStatsData = [
                { name: 'New Customers', value: Number(customerStats[0].new_customers || 0) },
                { name: 'Returning', value: Number(customerStats[0].returning_customers || 0) },
                { name: 'Inactive', value: Number(customerStats[0].inactive_customers || 0) }
            ];

            // 7. Dynamic Daily Activities
            const activities = [];

            // Add Invoices
            recentInvoices.forEach(inv => {
                activities.push({
                    timestamp: new Date(inv.created_at || inv.invoice_date),
                    time: formatActivityTime(inv.created_at || inv.invoice_date),
                    action: `Invoice ${inv.invoice_number} created for Rs ${Number(inv.grand_total).toLocaleString()}`
                });
            });

            // Add Payments
            const [recentPayments] = await db.query(`
                SELECT payment_code, received_amount, invoice_no, created_at 
                FROM customer_payment_updates 
                WHERE deleted_at IS NULL 
                ORDER BY created_at DESC 
                LIMIT 5
            `);
            recentPayments.forEach(pay => {
                activities.push({
                    timestamp: new Date(pay.created_at),
                    time: formatActivityTime(pay.created_at),
                    action: `Payment of Rs ${Number(pay.received_amount).toLocaleString()} received for Inv ${pay.invoice_no}`
                });
            });

            // Add Job Orders
            const [recentJobOrders] = await db.query(`
                SELECT jo_number, quantity, status, created_at 
                FROM production_job_orders 
                WHERE deleted_at IS NULL 
                ORDER BY created_at DESC 
                LIMIT 5
            `);
            recentJobOrders.forEach(jo => {
                activities.push({
                    timestamp: new Date(jo.created_at),
                    time: formatActivityTime(jo.created_at),
                    action: `Production Job Order ${jo.jo_number} (${jo.quantity} units) set to ${jo.status}`
                });
            });

            // Add Inventory Issues
            const [recentIssues] = await db.query(`
                SELECT issue_number, issue_type, created_at 
                FROM inventory_issues 
                ORDER BY created_at DESC 
                LIMIT 5
            `);
            recentIssues.forEach(issue => {
                activities.push({
                    timestamp: new Date(issue.created_at),
                    time: formatActivityTime(issue.created_at),
                    action: `Inventory Issue ${issue.issue_number} (${issue.issue_type}) generated`
                });
            });

            // Sort activities by timestamp desc
            activities.sort((a, b) => b.timestamp - a.timestamp);

            const finalActivities = activities.slice(0, 5).map(act => ({
                time: act.time,
                action: act.action
            }));

            // Calculate percentage changes
            const prevTotal = Number(prevInvoiceStats[0].total_count) || 0;
            const totalIncrementPercent = prevTotal ? Math.round(((Number(invoiceStats[0].total_count) - prevTotal) / prevTotal) * 100) : 0;
            const prevPaid = Number(prevPaymentStats[0].paid_val) || 0;
            const paidGrowthPercent = prevPaid ? Math.round(((paidAmount - prevPaid) / prevPaid) * 100) : 0;
            const prevOverdue = Number(prevOverdueStats[0].overdue_val) || 0;
            const overdueReductionPercent = prevOverdue ? Math.round(((prevOverdue - overdueAmount) / prevOverdue) * 100) : 0;

            res.json({
                success: true,
                counts: {
                    total_invoices: Number(invoiceStats[0].total_count),
                    total_sales: Number(invoiceStats[0].total_value || 0),
                    paid_amount: paidAmount,
                    overdue_amount: overdueAmount,
                    total_increment_percent: totalIncrementPercent,
                    paid_growth_percent: paidGrowthPercent,
                    overdue_reduction_percent: overdueReductionPercent
                },
                recent_invoices: recentInvoices.map(inv => ({
                    id: inv.invoice_number,
                    client: inv.client || "Unknown",
                    amount: inv.grand_total,
                    due: inv.invoice_date
                })),
                top_items: topItems,
                slow_items: slowItems,
                customer_stats: customerStatsData,
                sales_trend: chronologicalSales,
                monthly_sales_trend: chronologicalMonthly,
                daily_activities: finalActivities,
                total_invoice_trend: totalInvoiceTrend.map(r => ({ name: r.name, value: Number(r.value) })),
                paid_invoice_trend: paidInvoiceTrend.map(r => ({ name: r.name, value: Number(r.value) })),
                overdue_invoice_trend: overdueInvoiceTrend.map(r => ({ name: r.name, value: Number(r.value) }))
            });


        } catch (err) {
            console.error("DASHBOARD STATS ERROR:", err);
            res.status(500).json({ message: err.message });
        }
    }
};

module.exports = DashboardController;
