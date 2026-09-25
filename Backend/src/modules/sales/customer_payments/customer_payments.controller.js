// customer_payments.controller.js
// Full implementation: record payment with invoice allocation, outstanding report, receipt email
const { makeBaseController } = require('../../master/_shared/base.controller');
const CustomerPaymentsModel = require('./customer_payments.model');
const db = require('../../../config/db');
const mailService = require('../../../utils/mail.service');

const base = makeBaseController(CustomerPaymentsModel);

// ─────────────────────────────────────────────────────────────────────────────
// Helper: generate next deposit code e.g. DEP-00012
// ─────────────────────────────────────────────────────────────────────────────
async function nextDepositCode() {
  const [rows] = await db.query(
    `SELECT deposit_code FROM payment_deposits ORDER BY id DESC LIMIT 1`
  );
  let next = 1;
  if (rows.length > 0 && rows[0].deposit_code) {
    const match = String(rows[0].deposit_code).match(/\d+$/);
    if (match) next = parseInt(match[0], 10) + 1;
  }
  return `DEP-${String(next).padStart(5, '0')}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/sales/customer-payments/record
// Body: {
//   customerId, receivedDate, paymentMode,
//   bankName?, branchName?, accountNo?, chequeNo?,
//   notes?,
//   invoices: [{ invoiceId, allocatedAmount }]
// }
// ─────────────────────────────────────────────────────────────────────────────
base.createPayment = async (req, res) => {
  const {
    customerId,
    receivedDate,
    paymentMode = 'Cash',
    bankName,
    branchName,
    accountNo,
    chequeNo,
    notes,
    invoices = [],           // array of { invoiceId, allocatedAmount }
  } = req.body;

  if (!customerId) return res.status(400).json({ ok: false, message: 'Customer is required' });
  if (!invoices.length) return res.status(400).json({ ok: false, message: 'At least one invoice must be selected' });

  const totalAmount = invoices.reduce((s, l) => s + Number(l.allocatedAmount || 0), 0);
  if (totalAmount <= 0) return res.status(400).json({ ok: false, message: 'Total payment amount must be > 0' });

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const depositCode = await nextDepositCode();

    // 1. Insert deposit header
    const [depResult] = await conn.query(
      `INSERT INTO payment_deposits
         (deposit_code, customer_id, received_date, payment_mode,
          bank_name, branch_name, account_no, cheque_no, total_amount, notes, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [depositCode, customerId, receivedDate || new Date().toISOString().slice(0, 10),
       paymentMode, bankName || null, branchName || null, accountNo || null,
       chequeNo || null, totalAmount, notes || null, req.user?.id || null]
    );
    const depositId = depResult.insertId;

    // 2. Insert payment lines (one per invoice)
    for (const line of invoices) {
      const amt = Number(line.allocatedAmount || 0);
      if (amt <= 0) continue;
      await conn.query(
        `INSERT INTO payment_lines (deposit_id, invoice_id, allocated_amount)
         VALUES (?, ?, ?)`,
        [depositId, line.invoiceId, amt]
      );
    }

    await conn.commit();

    // 3. Send receipt email (non-blocking)
    try {
      const [custRows] = await db.query(
        `SELECT customer_name, customer_email FROM customers WHERE id = ? LIMIT 1`,
        [customerId]
      );
      const customer = custRows[0];
      if (customer && customer.customer_email) {
        const invoiceList = invoices
          .map(l => `Invoice #${l.invoiceId}: LKR ${Number(l.allocatedAmount).toFixed(2)}`)
          .join('<br/>');

        await mailService.sendEmail({
          to: customer.customer_email,
          subject: `Payment Receipt – ${depositCode} | VIS ERP`,
          html: `
            <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
              <h2 style="color:#1e40af;margin-bottom:4px;">Payment Receipt</h2>
              <p style="color:#64748b;margin-top:0;">Reference: <strong>${depositCode}</strong></p>
              <hr style="border:none;border-top:1px solid #e2e8f0;margin:16px 0;"/>
              <p><strong>Customer:</strong> ${customer.customer_name}</p>
              <p><strong>Date:</strong> ${receivedDate || new Date().toLocaleDateString()}</p>
              <p><strong>Payment Mode:</strong> ${paymentMode}</p>
              ${bankName ? `<p><strong>Bank:</strong> ${bankName}${branchName ? ' / ' + branchName : ''}</p>` : ''}
              ${chequeNo ? `<p><strong>Cheque No:</strong> ${chequeNo}</p>` : ''}
              <hr style="border:none;border-top:1px solid #e2e8f0;margin:16px 0;"/>
              <h3 style="color:#1e3a8a;">Invoice Allocation</h3>
              <p>${invoiceList}</p>
              <hr style="border:none;border-top:1px solid #e2e8f0;margin:16px 0;"/>
              <p style="font-size:18px;"><strong>Total Paid: LKR ${totalAmount.toFixed(2)}</strong></p>
              <p style="color:#94a3b8;font-size:12px;margin-top:24px;">VIS ERP System &bull; Thank you for your payment.</p>
            </div>
          `,
        });
      }
    } catch (mailErr) {
      console.warn('[CustomerPayments] Email send failed:', mailErr.message);
    }

    res.status(201).json({ ok: true, message: 'Payment recorded successfully', depositCode, depositId });
  } catch (err) {
    await conn.rollback();
    console.error('[CustomerPayments] createPayment error:', err.message);
    res.status(500).json({ ok: false, message: err.message });
  } finally {
    conn.release();
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/sales/customer-payments/invoices/:customerId
// Returns all unpaid or partially paid invoices for a customer
// ─────────────────────────────────────────────────────────────────────────────
base.getInvoicesByCustomer = async (req, res) => {
  const { customerId } = req.params;
  try {
    let agentFilter = "";
    const params = [customerId];
    if (req.user?.role === 'agent') {
      agentFilter = " AND i.created_by = ?";
      params.push(req.user.id);
    }

    const [rows] = await db.query(
      `SELECT
         i.id,
         i.invoice_number,
         i.invoice_date,
         COALESCE(i.grand_total, 0)                              AS invoice_amount,
         COALESCE(SUM(pl.allocated_amount), 0)                  AS paid_amount,
         (COALESCE(i.grand_total, 0)
           - COALESCE(SUM(pl.allocated_amount), 0))             AS outstanding
       FROM invoice i
       LEFT JOIN payment_lines pl
              ON pl.invoice_id = i.id
       WHERE i.customer_id = ?
         AND i.deleted_at IS NULL ${agentFilter}
       GROUP BY i.id, i.invoice_number, i.invoice_date, i.grand_total
       HAVING outstanding > 0.001
       ORDER BY i.invoice_date ASC`,
      params
    );
    res.json({ ok: true, data: rows });
  } catch (err) {
    console.error('[CustomerPayments] getInvoicesByCustomer error:', err.message);
    res.status(500).json({ ok: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/sales/customer-payments/outstanding
// All customers with total outstanding (summary view)
// ─────────────────────────────────────────────────────────────────────────────
base.getOutstandingSummary = async (req, res) => {
  try {
    let agentFilter = "";
    const params = [];
    if (req.user?.role === 'agent') {
      agentFilter = " AND i.created_by = ?";
      params.push(req.user.id);
    }

    const [rows] = await db.query(
      `SELECT
         c.id                                                       AS customer_id,
         c.customer_code,
         c.customer_name,
         COUNT(DISTINCT i.id)                                      AS invoice_count,
         GROUP_CONCAT(DISTINCT i.invoice_number ORDER BY i.invoice_date SEPARATOR ', ')
                                                                   AS invoice_numbers,
         COALESCE(SUM(i.grand_total), 0)                          AS total_invoiced,
         COALESCE(SUM(pl_paid.paid), 0)                           AS total_paid,
         (COALESCE(SUM(i.grand_total), 0)
           - COALESCE(SUM(pl_paid.paid), 0))                      AS total_outstanding,
         MAX(pd.received_date)                                     AS last_payment_date
       FROM customers c
       INNER JOIN invoice i
              ON i.customer_id = c.id AND i.deleted_at IS NULL ${agentFilter}
       LEFT JOIN (
         SELECT pl.invoice_id, SUM(pl.allocated_amount) AS paid
         FROM payment_lines pl
         GROUP BY pl.invoice_id
       ) pl_paid ON pl_paid.invoice_id = i.id
       LEFT JOIN payment_deposits pd ON pd.customer_id = c.id
       WHERE c.deleted_at IS NULL
       GROUP BY c.id, c.customer_code, c.customer_name
       HAVING total_outstanding > 0.001
       ORDER BY total_outstanding DESC`,
      params
    );
    res.json({ ok: true, data: rows });
  } catch (err) {
    console.error('[CustomerPayments] getOutstandingSummary error:', err.message);
    res.status(500).json({ ok: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/sales/customer-payments/outstanding/:customerId
// Per-customer invoice breakdown of outstanding
// ─────────────────────────────────────────────────────────────────────────────
base.getOutstandingDetail = async (req, res) => {
  const { customerId } = req.params;
  try {
    // Customer info
    const [custRows] = await db.query(
      `SELECT id, customer_code, customer_name, customer_email FROM customers WHERE id = ? LIMIT 1`,
      [customerId]
    );
    const customer = custRows[0] || null;

    let agentFilter = "";
    const invParams = [customerId];
    if (req.user?.role === 'agent') {
      agentFilter = " AND i.created_by = ?";
      invParams.push(req.user.id);
    }

    // Invoice breakdown
    const [invoiceRows] = await db.query(
      `SELECT
         i.id                                                       AS invoice_id,
         i.invoice_number,
         i.invoice_date,
         COALESCE(i.grand_total, 0)                              AS invoice_amount,
         COALESCE(SUM(pl.allocated_amount), 0)                  AS paid_amount,
         (COALESCE(i.grand_total, 0)
           - COALESCE(SUM(pl.allocated_amount), 0))             AS outstanding,
         MAX(pd.received_date)                                   AS last_payment_date
       FROM invoice i
       LEFT JOIN payment_lines pl
              ON pl.invoice_id = i.id
       LEFT JOIN payment_deposits pd
              ON pd.id = pl.deposit_id
       WHERE i.customer_id = ?
         AND i.deleted_at IS NULL ${agentFilter}
       GROUP BY i.id, i.invoice_number, i.invoice_date, i.grand_total
       ORDER BY i.invoice_date ASC`,
      invParams
    );

    // Payment history
    const [paymentRows] = await db.query(
      `SELECT
         pd.deposit_code,
         pd.received_date,
         pd.payment_mode,
         pd.bank_name,
         pd.cheque_no,
         pd.total_amount,
         GROUP_CONCAT(i.invoice_number ORDER BY i.invoice_number SEPARATOR ', ') AS invoice_numbers,
         GROUP_CONCAT(pl.allocated_amount ORDER BY i.invoice_number SEPARATOR ', ') AS allocated_amounts
       FROM payment_deposits pd
       INNER JOIN payment_lines pl ON pl.deposit_id = pd.id
       INNER JOIN invoice i ON i.id = pl.invoice_id
       WHERE pd.customer_id = ?
       GROUP BY pd.id
       ORDER BY pd.received_date DESC`,
      [customerId]
    );

    const totalInvoiced   = invoiceRows.reduce((s, r) => s + Number(r.invoice_amount), 0);
    const totalPaid       = invoiceRows.reduce((s, r) => s + Number(r.paid_amount), 0);
    const totalOutstanding = invoiceRows.reduce((s, r) => s + Number(r.outstanding), 0);

    res.json({
      ok: true,
      customer,
      summary: { totalInvoiced, totalPaid, totalOutstanding },
      invoices: invoiceRows,
      paymentHistory: paymentRows,
    });
  } catch (err) {
    console.error('[CustomerPayments] getOutstandingDetail error:', err.message);
    res.status(500).json({ ok: false, message: err.message });
  }
};

module.exports = base;
