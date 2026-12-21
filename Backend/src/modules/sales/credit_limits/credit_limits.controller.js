const db = require("../../../config/db");

const CreditLimitsController = {
  async list(req, res) {
    try {
      const [rows] = await db.query(`
        SELECT 
          l.id,
          l.customer_code,
          l.customer_name,
          l.credit_limit,
          COALESCE(NULLIF(l.created_by, ''), NULLIF(u.name, ''), NULLIF(u.email, ''), 'Admin') as created_by,
          l.created_at,
          l.updated_at,
          l.is_active
        FROM customer_credit_limit_logs l
        LEFT JOIN users u ON (l.created_by REGEXP '^[0-9]+$' AND l.created_by = u.id)
        WHERE l.deleted_at IS NULL
        ORDER BY l.id DESC
      `);
      res.json({ ok: true, data: rows });
    } catch (err) {
      console.error("LIST CREDIT LIMITS ERROR:", err);
      res.status(500).json({ ok: false, message: err.message });
    }
  },

  async getById(req, res) {
    try {
      const { id } = req.params;
      const [[row]] = await db.query(`
        SELECT 
          l.id,
          l.customer_code,
          l.customer_name,
          l.credit_limit,
          COALESCE(NULLIF(l.created_by, ''), NULLIF(u.name, ''), NULLIF(u.email, ''), 'Admin') as created_by,
          l.created_at,
          l.updated_at,
          l.is_active
        FROM customer_credit_limit_logs l
        LEFT JOIN users u ON (l.created_by REGEXP '^[0-9]+$' AND l.created_by = u.id)
        WHERE l.id = ? AND l.deleted_at IS NULL
      `, [id]);

      if (!row) return res.status(404).json({ ok: false, message: "Credit limit log not found" });
      res.json({ ok: true, data: row });
    } catch (err) {
      console.error("GET CREDIT LIMIT BY ID ERROR:", err);
      res.status(500).json({ ok: false, message: err.message });
    }
  },

  async create(req, res) {
    try {
      const { customer_code, customer_name, credit_limit } = req.body;
      const createdBy = req.body.created_by || req.user?.name || req.user?.username || req.user?.email || 'Admin';
      const limitVal = parseFloat(credit_limit || 0);

      const [result] = await db.query(`
        INSERT INTO customer_credit_limit_logs (
          customer_code, customer_name, credit_limit, created_by, created_at, updated_at, is_active
        ) VALUES (?, ?, ?, ?, NOW(), NOW(), 1)
      `, [customer_code || '', customer_name || '', limitVal, createdBy]);

      // Sync customer table credit limit
      if (customer_code || customer_name) {
        await db.query(`
          UPDATE customers 
          SET customer_credit_limit = ?, updated_at = NOW() 
          WHERE (customer_code = ? AND customer_code != '') OR (customer_name = ? AND customer_name != '')
        `, [limitVal, customer_code || '', customer_name || '']).catch(err => {
          console.error("Error syncing customer table credit limit:", err.message);
        });
      }

      const [[created]] = await db.query(`SELECT * FROM customer_credit_limit_logs WHERE id = ?`, [result.insertId]);
      res.status(201).json({ ok: true, data: created });
    } catch (err) {
      console.error("CREATE CREDIT LIMIT ERROR:", err);
      res.status(500).json({ ok: false, message: err.message });
    }
  },

  async update(req, res) {
    try {
      const { id } = req.params;
      const { customer_code, customer_name, credit_limit } = req.body;
      const updatedBy = req.body.created_by || req.user?.name || req.user?.username || req.user?.email || 'Admin';
      const limitVal = parseFloat(credit_limit || 0);

      await db.query(`
        UPDATE customer_credit_limit_logs 
        SET customer_code = ?, customer_name = ?, credit_limit = ?, updated_by = ?, updated_at = NOW() 
        WHERE id = ?
      `, [customer_code || '', customer_name || '', limitVal, updatedBy, id]);

      // Sync customer table credit limit
      if (customer_code || customer_name) {
        await db.query(`
          UPDATE customers 
          SET customer_credit_limit = ?, updated_at = NOW() 
          WHERE (customer_code = ? AND customer_code != '') OR (customer_name = ? AND customer_name != '')
        `, [limitVal, customer_code || '', customer_name || '']).catch(err => {
          console.error("Error syncing customer table credit limit:", err.message);
        });
      }

      const [[updated]] = await db.query(`SELECT * FROM customer_credit_limit_logs WHERE id = ?`, [id]);
      if (!updated) return res.status(404).json({ ok: false, message: "Credit limit log not found" });

      res.json({ ok: true, data: updated });
    } catch (err) {
      console.error("UPDATE CREDIT LIMIT ERROR:", err);
      res.status(500).json({ ok: false, message: err.message });
    }
  },

  async remove(req, res) {
    try {
      const { id } = req.params;
      await db.query(`
        UPDATE customer_credit_limit_logs 
        SET deleted_at = NOW(), is_active = 0 
        WHERE id = ?
      `, [id]);
      res.json({ ok: true, message: "Deleted successfully" });
    } catch (err) {
      console.error("DELETE CREDIT LIMIT ERROR:", err);
      res.status(500).json({ ok: false, message: err.message });
    }
  }
};

module.exports = CreditLimitsController;
