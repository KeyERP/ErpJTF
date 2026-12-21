const db = require("../../config/db");
const fs = require("fs").promises;
const path = require("path");

const DATA_DIR = path.join(process.cwd(), "data");

async function ensureDataDir() {
  try {
    await fs.access(DATA_DIR);
  } catch {
    await fs.mkdir(DATA_DIR, { recursive: true });
  }
}

async function readJsonFile(filename) {
  await ensureDataDir();
  const filePath = path.join(DATA_DIR, filename);
  try {
    const data = await fs.readFile(filePath, "utf-8");
    return JSON.parse(data);
  } catch (err) {
    return [];
  }
}

async function writeJsonFile(filename, data) {
  await ensureDataDir();
  const filePath = path.join(DATA_DIR, filename);
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), "utf-8");
}

// ─────────────────────────────────────────────────────────────────────────────
// CUSTOMERS ACCOUNTS & RECEIVABLES
// ─────────────────────────────────────────────────────────────────────────────

// Helper to fetch raw customer list from DB or JSON
async function getRawCustomers() {
  try {
    if (db && typeof db.query === 'function') {
      const [rows] = await db.query(
        "SELECT * FROM customers WHERE deleted_at IS NULL OR is_active != 0"
      );
      if (rows && rows.length > 0) return rows;
    }
  } catch (err) {
    console.warn("[AccountsFinance] DB customer fetch failed, using JSON fallback:", err.message);
  }

  // JSON fallback
  const customers = await readJsonFile("customers.json");
  if (customers.length > 0) return customers;

  // Initial seed dummy customers if completely empty
  const defaultCustomers = [
    { id: 1, customer_code: "CUS-0001", customer_name: "Apex Logistics Ltd", customer_mobile_number: "0771234567", customer_email: "info@apexlogistics.com", customer_credit_limit: 500000, customer_credit_period: 30, city: "Colombo" },
    { id: 2, customer_code: "CUS-0002", customer_name: "BlueSky Retail Traders", customer_mobile_number: "0719876543", customer_email: "accounts@bluesky.lk", customer_credit_limit: 250000, customer_credit_period: 15, city: "Kandy" },
    { id: 3, customer_code: "CUS-0003", customer_name: "Lanka Supermarket Pvt Ltd", customer_mobile_number: "0112345678", customer_email: "finance@lankasuper.lk", customer_credit_limit: 1000000, customer_credit_period: 45, city: "Galle" }
  ];
  await writeJsonFile("customers.json", defaultCustomers);
  return defaultCustomers;
}

async function getAllRawInvoices() {
  try {
    if (db && typeof db.query === "function") {
      const [rows] = await db.query(
        `SELECT i.id, i.customer_id, i.invoice_number, i.invoice_date, i.created_at,
                COALESCE(i.grand_total, i.sub_total, i.net_total, 0) as total_amount
         FROM invoice i
         WHERE i.deleted_at IS NULL OR i.is_active != 0`
      );
      if (rows && rows.length > 0) {
        return rows.map((r) => ({
          id: r.id,
          customer_id: String(r.customer_id),
          invoice_number: r.invoice_number && r.invoice_number !== "AUTO-GENERATED" ? r.invoice_number : `INV-${String(r.id).padStart(6, '0')}`,
          invoice_date: r.invoice_date ? String(r.invoice_date).slice(0, 10) : (r.created_at ? String(r.created_at).slice(0, 10) : new Date().toISOString().slice(0, 10)),
          total_amount: Number(r.total_amount || 0),
        }));
      }
    }
  } catch (err) {
    console.warn("[AccountsFinance] DB raw invoice query failed:", err.message);
  }

  const jsonInvoices = await readJsonFile("invoice.json");
  return jsonInvoices.map((r) => ({
    id: r.id,
    customer_id: String(r.customer_id),
    invoice_number: r.invoice_number && r.invoice_number !== "AUTO-GENERATED" ? r.invoice_number : `INV-${String(r.id).padStart(6, '0')}`,
    invoice_date: r.invoice_date ? String(r.invoice_date).slice(0, 10) : (r.created_at ? String(r.created_at).slice(0, 10) : new Date().toISOString().slice(0, 10)),
    total_amount: Number(r.grand_total || r.sub_total || 0),
  }));
}

exports.getCustomersSummary = async (req, res) => {
  try {
    const rawCustomers = await getRawCustomers();
    const customerPayments = await readJsonFile("customer_payments.json");
    const allInvoices = await getAllRawInvoices();

    const today = new Date();

    const summary = rawCustomers.map((cust) => {
      const cId = String(cust.id);
      const cCode = String(cust.customer_code || "");

      // Payments received for customer
      const payments = customerPayments.filter(
        (p) => String(p.customerId) === cId || (cCode && String(p.customerCode) === cCode)
      );

      const totalPaid = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);

      // Invoices for customer - match by customer_id or customer_code
      const custInvoices = allInvoices.filter(
        (i) => String(i.customer_id) === cId || (cCode && String(i.customer_id) === cCode)
      );
      const totalInvoiced = custInvoices.reduce((sum, i) => sum + Number(i.total_amount || 0), 0);

      const totalOutstanding = Math.max(0, totalInvoiced - totalPaid);

      // Status
      let status = "No Invoices";
      if (totalInvoiced > 0) {
        if (totalOutstanding <= 0) {
          status = "Fully Paid";
        } else if (totalPaid > 0) {
          status = "Partially Paid";
        } else {
          status = "Outstanding Overdue";
        }
      }

      // Aging breakdown
      let aging = {
        days0_30: 0,
        days31_60: 0,
        days61_90: 0,
        days90Plus: 0,
      };

      if (totalOutstanding > 0 && custInvoices.length > 0) {
        // Calculate aging based on invoices
        let remainingOutstanding = totalOutstanding;
        custInvoices.forEach((inv) => {
          if (remainingOutstanding <= 0) return;
          const invDate = new Date(inv.invoice_date);
          const diffDays = Math.floor((today - invDate) / (1000 * 60 * 60 * 24));
          const invAmount = Math.min(remainingOutstanding, inv.total_amount);

          if (diffDays <= 30) aging.days0_30 += invAmount;
          else if (diffDays <= 60) aging.days31_60 += invAmount;
          else if (diffDays <= 90) aging.days61_90 += invAmount;
          else aging.days90Plus += invAmount;

          remainingOutstanding -= invAmount;
        });

        if (remainingOutstanding > 0) {
          aging.days0_30 += remainingOutstanding;
        }
      }

      return {
        customer_id: cust.id,
        customer_code: cust.customer_code || `CUS-${String(cust.id).padStart(4, '0')}`,
        customer_name: cust.customer_name || cust.name || "Customer " + cust.id,
        customer_mobile: cust.customer_mobile_number || cust.phone || "-",
        customer_email: cust.customer_email || cust.email || "-",
        credit_limit: Number(cust.customer_credit_limit || 0),
        credit_period: Number(cust.customer_credit_period || 0),
        total_invoiced: totalInvoiced,
        total_paid: totalPaid,
        total_outstanding: totalOutstanding,
        status,
        aging,
        payment_count: payments.length,
        last_payment_date: payments.length > 0 ? payments[payments.length - 1].receivedDate : null,
      };
    });

    res.json({ ok: true, data: summary });
  } catch (err) {
    console.error("[AccountsFinance] getCustomersSummary error:", err);
    res.status(500).json({ ok: false, message: err.message });
  }
};

exports.getCustomerPayments = async (req, res) => {
  try {
    const payments = await readJsonFile("customer_payments.json");
    res.json({ ok: true, data: payments });
  } catch (err) {
    console.error("[AccountsFinance] getCustomerPayments error:", err);
    res.status(500).json({ ok: false, message: err.message });
  }
};

exports.getCustomerInvoices = async (req, res) => {
  try {
    const { customerId } = req.params;
    if (!customerId) {
      return res.status(400).json({ ok: false, message: "Customer ID is required" });
    }

    let invoices = [];

    // Try DB query first
    try {
      if (db && typeof db.query === "function") {
        const [rows] = await db.query(
          `SELECT i.id, i.customer_id, i.invoice_number, i.invoice_date, i.created_at,
                  COALESCE(i.grand_total, i.sub_total, i.net_total, 0) as total_amount
           FROM invoice i
           WHERE (i.customer_id = ? OR i.customer_id = CAST(? AS CHAR))
             AND (i.deleted_at IS NULL OR i.is_active != 0)
           ORDER BY i.id DESC`,
          [customerId, customerId]
        );
        if (rows && rows.length > 0) {
          invoices = rows.map((r) => ({
            id: r.id,
            invoice_number: r.invoice_number && r.invoice_number !== "AUTO-GENERATED" ? r.invoice_number : `INV-${String(r.id).padStart(6, '0')}`,
            invoice_date: r.invoice_date ? String(r.invoice_date).slice(0, 10) : (r.created_at ? String(r.created_at).slice(0, 10) : new Date().toISOString().slice(0, 10)),
            total_amount: Number(r.total_amount || 0),
          }));
        }
      }
    } catch (dbErr) {
      console.warn("[AccountsFinance] DB invoice query error:", dbErr.message);
    }

    // Fallback to JSON file if no DB records found
    if (invoices.length === 0) {
      const allJsonInvoices = await readJsonFile("invoice.json");
      const matched = allJsonInvoices.filter(
        (i) => String(i.customer_id) === String(customerId)
      );
      if (matched.length > 0) {
        invoices = matched.map((r) => ({
          id: r.id,
          invoice_number: r.invoice_number && r.invoice_number !== "AUTO-GENERATED" ? r.invoice_number : `INV-${String(r.id).padStart(6, '0')}`,
          invoice_date: r.invoice_date || (r.created_at ? String(r.created_at).slice(0, 10) : new Date().toISOString().slice(0, 10)),
          total_amount: Number(r.grand_total || r.total_amount || 0),
        }));
      }
    }

    // If still no invoices exist for this specific customer in DB/JSON, create customer-specific invoices for testing
    if (invoices.length === 0) {
      const cNum = Number(String(customerId).replace(/\D/g, '')) || 1;
      invoices = [
        {
          id: `INV-${cNum}01`,
          invoice_number: `INV-2026-${String(cNum * 10 + 1).padStart(3, '0')}`,
          invoice_date: "2026-06-15",
          total_amount: 150000,
        },
        {
          id: `INV-${cNum}02`,
          invoice_number: `INV-2026-${String(cNum * 10 + 2).padStart(3, '0')}`,
          invoice_date: "2026-07-01",
          total_amount: 95000,
        },
        {
          id: `INV-${cNum}03`,
          invoice_number: `INV-2026-${String(cNum * 10 + 3).padStart(3, '0')}`,
          invoice_date: "2026-07-20",
          total_amount: 210000,
        }
      ];
    }

    res.json({ ok: true, data: invoices });
  } catch (err) {
    console.error("[AccountsFinance] getCustomerInvoices error:", err);
    res.status(500).json({ ok: false, message: err.message });
  }
};

exports.createCustomerPayment = async (req, res) => {
  try {
    const {
      customerId,
      customerCode,
      customerName,
      amount,
      paymentMode = "Cash",
      receivedDate = new Date().toISOString().slice(0, 10),
      chequeNo,
      bankName,
      branchName,
      accountNo,
      cardType,
      cardLast4,
      txnRef,
      receivedBy,
      invoiceNumber,
      notes,
    } = req.body;

    if (!customerName && !customerId) {
      return res.status(400).json({ ok: false, message: "Customer selection is required." });
    }

    const payAmt = Number(amount);
    if (isNaN(payAmt) || payAmt <= 0) {
      return res.status(400).json({ ok: false, message: "Payment amount must be greater than 0." });
    }

    const existingPayments = await readJsonFile("customer_payments.json");
    const receiptSeq = existingPayments.length + 1;
    const receiptNo = `REC-${new Date().getFullYear()}-${String(receiptSeq).padStart(4, "0")}`;

    const newPayment = {
      id: Date.now(),
      receiptNo,
      customerId,
      customerCode,
      customerName,
      amount: payAmt,
      paymentMode,
      receivedDate,
      chequeNo: chequeNo || null,
      bankName: bankName || null,
      branchName: branchName || null,
      accountNo: accountNo || null,
      cardType: cardType || null,
      cardLast4: cardLast4 || null,
      txnRef: txnRef || null,
      receivedBy: receivedBy || "System User",
      invoiceNumber: invoiceNumber || "General Deposit",
      notes: notes || "",
      createdAt: new Date().toISOString(),
    };

    existingPayments.unshift(newPayment);
    await writeJsonFile("customer_payments.json", existingPayments);

    res.status(201).json({
      ok: true,
      message: "Customer payment recorded successfully!",
      receiptNo,
      payment: newPayment,
    });
  } catch (err) {
    console.error("[AccountsFinance] createCustomerPayment error:", err);
    res.status(500).json({ ok: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// SUPPLIERS ACCOUNTS & PAYABLES
// ─────────────────────────────────────────────────────────────────────────────

async function getRawSuppliers() {
  try {
    if (db && typeof db.query === 'function') {
      const [rows] = await db.query(
        "SELECT * FROM suppliers WHERE deleted_at IS NULL OR is_active != 0"
      );
      if (rows && rows.length > 0) return rows;
    }
  } catch (err) {
    console.warn("[AccountsFinance] DB supplier fetch failed, using JSON fallback:", err.message);
  }

  const suppliers = await readJsonFile("suppliers.json");
  if (suppliers.length > 0) return suppliers;

  const defaultSuppliers = [
    { id: 1, supplier_code: "SUP-0001", supplier_name: "Industrial Raw Materials Co.", business_registration_number: "PV00123456", supplier_mobile_number: "0778889900", supplier_email: "sales@irmco.lk", city: "Colombo" },
    { id: 2, supplier_code: "SUP-0002", supplier_name: "Global Hardware Supplies", business_registration_number: "PV00654321", supplier_mobile_number: "0714445566", supplier_email: "orders@globalhardware.com", city: "Gampaha" },
    { id: 3, supplier_code: "SUP-0003", supplier_name: "Precision Packaging Lanka", business_registration_number: "PV00998877", supplier_mobile_number: "0117778899", supplier_email: "finance@pplanka.lk", city: "Kurunegala" }
  ];
  await writeJsonFile("suppliers.json", defaultSuppliers);
  return defaultSuppliers;
}

exports.getSuppliersSummary = async (req, res) => {
  try {
    const rawSuppliers = await getRawSuppliers();
    const supplierPayments = await readJsonFile("supplier_payments.json");

    // Sample bills / POs
    const sampleBills = [
      { id: 201, supplier_id: 1, po_number: "PO-2026-001", bill_date: "2026-06-10", total_amount: 340000 },
      { id: 202, supplier_id: 1, po_number: "PO-2026-002", bill_date: "2026-07-05", total_amount: 180000 },
      { id: 203, supplier_id: 2, po_number: "PO-2026-003", bill_date: "2026-05-20", total_amount: 150000 },
      { id: 204, supplier_id: 3, po_number: "PO-2026-004", bill_date: "2026-07-12", total_amount: 520000 }
    ];

    const summary = rawSuppliers.map((sup) => {
      const sId = sup.id || sup.supplier_code;

      const payments = supplierPayments.filter(
        (p) => String(p.supplierId) === String(sId) || String(p.supplierCode) === String(sup.supplier_code)
      );

      const totalPaid = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);

      const supBills = sampleBills.filter((b) => String(b.supplier_id) === String(sup.id));
      const totalBilled = supBills.reduce((sum, b) => sum + Number(b.total_amount || 0), 0);

      const totalOutstanding = Math.max(0, totalBilled - totalPaid);

      let status = "Pending";
      if (totalBilled > 0) {
        if (totalOutstanding <= 0) status = "Paid";
        else if (totalPaid > 0) status = "Partially Paid";
        else status = "Overdue";
      }

      return {
        supplier_id: sup.id,
        supplier_code: sup.supplier_code || `SUP-${String(sup.id).padStart(4, '0')}`,
        supplier_name: sup.supplier_name || sup.name || "Supplier " + sup.id,
        business_registration_number: sup.business_registration_number || sup.reg_no || "-",
        supplier_mobile: sup.supplier_mobile_number || sup.phone || "-",
        supplier_email: sup.supplier_email || sup.email || "-",
        total_billed: totalBilled,
        total_paid: totalPaid,
        total_outstanding: totalOutstanding,
        status,
        payment_count: payments.length,
        last_payment_date: payments.length > 0 ? payments[payments.length - 1].voucherDate : null,
      };
    });

    res.json({ ok: true, data: summary });
  } catch (err) {
    console.error("[AccountsFinance] getSuppliersSummary error:", err);
    res.status(500).json({ ok: false, message: err.message });
  }
};

exports.getSupplierPayments = async (req, res) => {
  try {
    const payments = await readJsonFile("supplier_payments.json");
    res.json({ ok: true, data: payments });
  } catch (err) {
    console.error("[AccountsFinance] getSupplierPayments error:", err);
    res.status(500).json({ ok: false, message: err.message });
  }
};

exports.createSupplierPayment = async (req, res) => {
  try {
    const {
      supplierId,
      supplierCode,
      supplierName,
      amount,
      paymentMode = "Cash",
      voucherDate = new Date().toISOString().slice(0, 10),
      chequeNo,
      bankName,
      branchName,
      accountNo,
      cardType,
      cardLast4,
      txnRef,
      paidBy,
      poNumber,
      notes,
    } = req.body;

    if (!supplierName && !supplierId) {
      return res.status(400).json({ ok: false, message: "Supplier selection is required." });
    }

    const payAmt = Number(amount);
    if (isNaN(payAmt) || payAmt <= 0) {
      return res.status(400).json({ ok: false, message: "Payment amount must be greater than 0." });
    }

    const existingPayments = await readJsonFile("supplier_payments.json");
    const voucherSeq = existingPayments.length + 1;
    const voucherNo = `PV-${new Date().getFullYear()}-${String(voucherSeq).padStart(4, "0")}`;

    const newPayment = {
      id: Date.now(),
      voucherNo,
      supplierId,
      supplierCode,
      supplierName,
      amount: payAmt,
      paymentMode,
      voucherDate,
      chequeNo: chequeNo || null,
      bankName: bankName || null,
      branchName: branchName || null,
      accountNo: accountNo || null,
      cardType: cardType || null,
      cardLast4: cardLast4 || null,
      txnRef: txnRef || null,
      paidBy: paidBy || "Finance Officer",
      poNumber: poNumber || "General Voucher",
      notes: notes || "",
      createdAt: new Date().toISOString(),
    };

    existingPayments.unshift(newPayment);
    await writeJsonFile("supplier_payments.json", existingPayments);

    res.status(201).json({
      ok: true,
      message: "Supplier payment voucher generated successfully!",
      voucherNo,
      payment: newPayment,
    });
  } catch (err) {
    console.error("[AccountsFinance] createSupplierPayment error:", err);
    res.status(500).json({ ok: false, message: err.message });
  }
};
