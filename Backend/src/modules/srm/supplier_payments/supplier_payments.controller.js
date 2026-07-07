// supplier_payments.controller.js  –  MySQL version
const { makeBaseController } = require('../../master/_shared/base.controller');
const SupplierPaymentsModel = require('./supplier_payments.model');
const db = require('../../../config/db');                  // ✅ MySQL pool (mysql2)
const mailService = require('../../../utils/mail.service'); // ✅ existing mail helper

// Base CRUD controller
const base = makeBaseController(SupplierPaymentsModel);

// ─────────────────────────────────────────────────────────────────────────────
// 1. Record a new payment (deposit → payment link)
// POST /api/srm/supplier-payments/payments
// ─────────────────────────────────────────────────────────────────────────────
base.createPayment = async (req, res) => {
  const {
    bankId,
    amount,
    invoiceNo,
    description,
    supplierId,
    purchaseOrderId,
    paymentType,
    isPartial = false,
    isCustomerPayment = false,
    customerEmail,
    supplierName,
  } = req.body;

  try {
    // 1️⃣  Insert deposit record
    const [depositResult] = await db.query(
      `INSERT INTO deposits (bank_id, amount, invoice_no, description)
       VALUES (?, ?, ?, ?)`,
      [bankId || null, amount, invoiceNo || null, description || null]
    );
    const depositId = depositResult.insertId;

    // 2️⃣  Insert payment linked to the deposit
    await db.query(
      `INSERT INTO payments
         (deposit_id, supplier_id, purchase_order_id, payment_type, amount, is_partial)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [depositId, supplierId || null, purchaseOrderId || null, paymentType, amount, isPartial ? 1 : 0]
    );

    // 3️⃣  Send receipt email if requested
    if (isCustomerPayment && customerEmail) {
      await mailService.sendEmail({
        to: customerEmail,
        subject: `Payment Receipt – ${invoiceNo || depositId}`,
        html: `
          <h2>Payment Receipt</h2>
          <p><strong>Invoice No:</strong> ${invoiceNo || '—'}</p>
          <p><strong>Supplier / Party:</strong> ${supplierName || supplierId || '—'}</p>
          <p><strong>Amount:</strong> LKR ${Number(amount).toFixed(2)}</p>
          <p><strong>Payment Type:</strong> ${paymentType}</p>
          <p><strong>Date:</strong> ${new Date().toLocaleString()}</p>
          <p>Thank you.</p>
        `,
      });
    }

    res.status(201).json({ message: 'Payment recorded successfully', depositId });
  } catch (err) {
    console.error('[SupplierPayments] createPayment error:', err.message);
    res.status(500).json({ error: 'Failed to record payment', detail: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// 2. Supplier-wise total outstanding (sum of all PO amounts – payments made)
// GET /api/srm/supplier-payments/outstanding/:supplierId
// ─────────────────────────────────────────────────────────────────────────────
base.getSupplierOutstanding = async (req, res) => {
  const { supplierId } = req.params;
  try {
    // Total payable from purchase orders
    const [payableRows] = await db.query(
      `SELECT COALESCE(SUM(total_amount), 0) AS total_payable
       FROM purchase_orders
       WHERE supplier_id = ? AND deleted_at IS NULL`,
      [supplierId]
    );

    // Total paid
    const [paidRows] = await db.query(
      `SELECT COALESCE(SUM(amount), 0) AS total_paid
       FROM payments
       WHERE supplier_id = ?`,
      [supplierId]
    );

    const totalPayable = Number(payableRows[0].total_payable);
    const totalPaid    = Number(paidRows[0].total_paid);
    const outstanding  = totalPayable - totalPaid;

    res.json({ supplierId, totalPayable, totalPaid, outstanding });
  } catch (err) {
    console.error('[SupplierPayments] getSupplierOutstanding error:', err.message);
    res.status(500).json({ error: 'Unable to fetch outstanding', detail: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// 3. Supplier-wise outstanding by specific Purchase Order
// GET /api/srm/supplier-payments/outstanding/:supplierId/po/:poId
// ─────────────────────────────────────────────────────────────────────────────
base.getSupplierOutstandingByPO = async (req, res) => {
  const { supplierId, poId } = req.params;
  try {
    const [poRows] = await db.query(
      `SELECT COALESCE(total_amount, 0) AS po_amount
       FROM purchase_orders
       WHERE id = ? AND supplier_id = ?`,
      [poId, supplierId]
    );

    const [paidRows] = await db.query(
      `SELECT COALESCE(SUM(amount), 0) AS total_paid
       FROM payments
       WHERE supplier_id = ? AND purchase_order_id = ?`,
      [supplierId, poId]
    );

    const poAmount    = Number((poRows[0] || {}).po_amount || 0);
    const totalPaid   = Number(paidRows[0].total_paid);
    const outstanding = poAmount - totalPaid;

    res.json({ supplierId, purchaseOrderId: poId, poAmount, totalPaid, outstanding });
  } catch (err) {
    console.error('[SupplierPayments] getSupplierOutstandingByPO error:', err.message);
    res.status(500).json({ error: 'Unable to fetch PO outstanding', detail: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// 4. List all payments for a supplier (optional ?poId= filter)
// GET /api/srm/supplier-payments/by-supplier/:supplierId
// ─────────────────────────────────────────────────────────────────────────────
base.listPaymentsBySupplier = async (req, res) => {
  const { supplierId } = req.params;
  const { poId }       = req.query;
  try {
    let query = `
      SELECT p.id, p.payment_type, p.amount, p.is_partial, p.paid_at,
             d.invoice_no, d.amount AS deposit_amount,
             b.name AS bank_name
      FROM payments p
      LEFT JOIN deposits d ON d.id = p.deposit_id
      LEFT JOIN banks    b ON b.id = d.bank_id
      WHERE p.supplier_id = ?
    `;
    const params = [supplierId];

    if (poId) {
      query += ` AND p.purchase_order_id = ?`;
      params.push(poId);
    }

    query += ` ORDER BY p.paid_at DESC`;

    const [rows] = await db.query(query, params);
    res.json(rows);
  } catch (err) {
    console.error('[SupplierPayments] listPaymentsBySupplier error:', err.message);
    res.status(500).json({ error: 'Unable to list payments', detail: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// 5. Full supplier payment summary (total payable, paid, balance per PO)
// GET /api/srm/supplier-payments/summary/:supplierId
// ─────────────────────────────────────────────────────────────────────────────
base.getSupplierSummary = async (req, res) => {
  const { supplierId } = req.params;
  try {
    const [rows] = await db.query(
      `SELECT po.id AS po_id, po.po_number, po.total_amount AS po_amount,
              COALESCE(SUM(pay.amount), 0) AS paid,
              (po.total_amount - COALESCE(SUM(pay.amount), 0)) AS outstanding
       FROM purchase_orders po
       LEFT JOIN payments pay ON pay.purchase_order_id = po.id
                              AND pay.supplier_id = po.supplier_id
       WHERE po.supplier_id = ? AND po.deleted_at IS NULL
       GROUP BY po.id, po.po_number, po.total_amount`,
      [supplierId]
    );

    const totalPayable    = rows.reduce((s, r) => s + Number(r.po_amount),    0);
    const totalPaid       = rows.reduce((s, r) => s + Number(r.paid),         0);
    const totalOutstanding = rows.reduce((s, r) => s + Number(r.outstanding), 0);

    res.json({ supplierId, totalPayable, totalPaid, totalOutstanding, breakdown: rows });
  } catch (err) {
    console.error('[SupplierPayments] getSupplierSummary error:', err.message);
    res.status(500).json({ error: 'Unable to compute summary', detail: err.message });
  }
};

module.exports = base;
