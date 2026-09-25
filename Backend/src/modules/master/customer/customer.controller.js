const { makeBaseController, getUserDisplayName } = require("../_shared/base.controller");
const model = require("./customer.model");
const db = require("../../../config/db");
const baseController = makeBaseController(model);

async function ensureVirtualWarehouse(customerId, customerName, customerCode) {
  try {
    const [custRows] = await db.query("SELECT virtual_warehouse_id, customer_name, customer_code FROM customers WHERE id = ?", [customerId]);
    if (!custRows.length) return null;
    const cust = custRows[0];
    if (cust.virtual_warehouse_id) return cust.virtual_warehouse_id;

    const cName = customerName || cust.customer_name || 'Customer';
    const cCode = customerCode || cust.customer_code || customerId;
    const [whResult] = await db.query(
      "INSERT INTO warehouses (warehouse_name, warehouse_code, is_active, created_at) VALUES (?, ?, ?, ?)",
      [`Distributor: ${cName} (Virtual)`, `VWH-${cCode}`, 1, new Date()]
    );
    const warehouseId = whResult.insertId;
    await db.query("UPDATE customers SET virtual_warehouse_id = ? WHERE id = ?", [warehouseId, customerId]);
    return warehouseId;
  } catch (err) {
    console.error("ensureVirtualWarehouse error:", err);
    return null;
  }
}

function validateCustomerData(data) {
  const {
    customer_name,
    customer_mobile_number,
    customer_fixed_phone_number,
    customer_credit_limit,
    customer_credit_period
  } = data || {};

  // 1. Customer Name blank space validation
  const name = customer_name ? String(customer_name).trim() : "";
  if (!name) {
    return "Customer Name is required and cannot be blank spaces.";
  }

  // 2. Mobile Number validation
  if (customer_mobile_number !== undefined && customer_mobile_number !== null && customer_mobile_number !== "") {
    const mobStr = String(customer_mobile_number).trim();
    if (!/^\d{10}$/.test(mobStr)) {
      return "Mobile Number must contain exactly 10 numeric digits (no alphabets or special characters).";
    }
  }

  // 3. Fixed Phone Number validation
  if (customer_fixed_phone_number !== undefined && customer_fixed_phone_number !== null && customer_fixed_phone_number !== "") {
    const fixStr = String(customer_fixed_phone_number).trim();
    if (!/^\d{10}$/.test(fixStr)) {
      return "Fixed Phone Number must contain exactly 10 numeric digits (no alphabets or special characters).";
    }
  }

  // 4. Credit Limit validation
  if (customer_credit_limit !== undefined && customer_credit_limit !== null && customer_credit_limit !== "") {
    const strVal = String(customer_credit_limit);
    const limitNum = Number(customer_credit_limit);
    if (/[eE]/.test(strVal) || isNaN(limitNum) || limitNum < 0) {
      return "Credit Limit must be a non-negative number (0 or greater) without exponential characters (e/E).";
    }
  }

  // 5. Credit Period validation
  if (customer_credit_period !== undefined && customer_credit_period !== null && customer_credit_period !== "") {
    const strVal = String(customer_credit_period);
    const periodNum = Number(customer_credit_period);
    if (/[eE]/.test(strVal) || isNaN(periodNum) || periodNum < 0) {
      return "Credit Period must be a non-negative number of days (0 or greater).";
    }
  }

  return null;
}

module.exports = {
  ...baseController,

  async create(req, res) {
    try {
      const valError = validateCustomerData(req.body);
      if (valError) {
        return res.status(400).json({ ok: false, message: valError });
      }

      const userId = req.user?.id || req.user?.user_id;
      const userName = getUserDisplayName(req);
      const auditUser = userId !== undefined && userId !== null ? userId : userName;

      req.body.created_by = auditUser;
      req.body.updated_by = auditUser;
      if (!req.body.verified_by) req.body.verified_by = auditUser;
      if (!req.body.approved_by) req.body.approved_by = auditUser;

      const created = await model.create(req.body);
      if (Number(req.body.is_distributor) === 1 && created && created.id) {
        await ensureVirtualWarehouse(created.id, created.customer_name, created.customer_code);
        const updated = await model.findById(created.id);
        return res.status(201).json({ ok: true, data: updated || created });
      }
      return res.status(201).json({ ok: true, data: created });
    } catch (err) {
      console.error("Customer CREATE ERROR:", err);
      return res.status(500).json({ ok: false, message: err?.message || "Internal server error" });
    }
  },

  async update(req, res) {
    try {
      const valError = validateCustomerData(req.body);
      if (valError) {
        return res.status(400).json({ ok: false, message: valError });
      }
      if (Number(req.body.is_distributor) === 1) {
        await ensureVirtualWarehouse(req.params.id, req.body.customer_name, req.body.customer_code);
      }
      return await baseController.update(req, res);
    } catch (err) {
      console.error("Customer UPDATE ERROR:", err);
      return res.status(500).json({ ok: false, message: err?.message || "Internal server error" });
    }
  },

  async getCreditSummary(req, res) {
    try {
      const { id } = req.params;
      const summary = await getCustomerCreditSummary(id);
      res.json({ ok: true, data: summary });
    } catch (err) {
      console.error("GET CUSTOMER CREDIT SUMMARY ERROR:", err);
      res.status(500).json({ ok: false, message: err.message });
    }
  },

  getCustomerCreditSummary
};

async function getCustomerCreditSummary(customerId) {
  const [rows] = await db.query(`
    SELECT 
      c.id,
      c.customer_name,
      c.customer_code,
      COALESCE(c.customer_credit_limit, 0) AS credit_limit,
      COALESCE(inv_totals.total_credit_invoiced, 0) AS total_credit_invoiced,
      COALESCE(payment_totals.total_payments, 0) AS total_payments,
      GREATEST(0, COALESCE(inv_totals.total_credit_invoiced, 0) - COALESCE(payment_totals.total_payments, 0)) AS used_credit,
      (COALESCE(c.customer_credit_limit, 0) - GREATEST(0, COALESCE(inv_totals.total_credit_invoiced, 0) - COALESCE(payment_totals.total_payments, 0))) AS available_credit_limit
    FROM customers c
    LEFT JOIN (
      SELECT 
        customer_id, 
        SUM(grand_total) AS total_credit_invoiced 
      FROM invoice 
      WHERE deleted_at IS NULL 
        AND (payment_mode LIKE 'Credit%' OR payment_mode LIKE 'credit%')
      GROUP BY customer_id
    ) inv_totals ON inv_totals.customer_id = c.id
    LEFT JOIN (
      SELECT 
        i.customer_id, 
        SUM(pl.allocated_amount) AS total_payments
      FROM payment_lines pl
      INNER JOIN invoice i ON i.id = pl.invoice_id
      WHERE i.deleted_at IS NULL
        AND (i.payment_mode LIKE 'Credit%' OR i.payment_mode LIKE 'credit%')
      GROUP BY i.customer_id
    ) payment_totals ON payment_totals.customer_id = c.id
    WHERE c.id = ?
  `, [customerId]);

  if (!rows || rows.length === 0) {
    return {
      customer_id: customerId,
      customer_name: '',
      customer_code: '',
      credit_limit: 0,
      total_credit_invoiced: 0,
      total_payments: 0,
      used_credit: 0,
      available_credit_limit: 0
    };
  }

  const r = rows[0];
  return {
    customer_id: r.id,
    customer_name: r.customer_name,
    customer_code: r.customer_code,
    credit_limit: parseFloat(r.credit_limit) || 0,
    total_credit_invoiced: parseFloat(r.total_credit_invoiced) || 0,
    total_payments: parseFloat(r.total_payments) || 0,
    used_credit: parseFloat(r.used_credit) || 0,
    available_credit_limit: parseFloat(r.available_credit_limit) || 0
  };
}
