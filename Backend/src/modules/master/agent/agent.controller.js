const db = require("../../../config/db");
const bcrypt = require("bcryptjs");
const AgentModel = require("./agent.model");
const usersModel = require("../users/users.model");

function validatePhoneNumber(phone) {
  if (!phone || !String(phone).trim()) {
    return "Phone number is required";
  }
  const trimmed = String(phone).trim();

  // Valid characters: digits, spaces, hyphens, parentheses, optional '+' prefix
  const validCharsRegex = /^\+?[0-9\s\-()]+$/;
  if (!validCharsRegex.test(trimmed)) {
    return "Phone number contains invalid characters. Only digits, spaces, hyphens, and leading + are allowed";
  }

  const digits = trimmed.replace(/\D/g, "");

  if (trimmed.startsWith("0")) {
    if (digits.length !== 10) {
      return "Local phone number starting with 0 must contain exactly 10 digits (e.g. 0771234567)";
    }
    return null;
  }

  if (trimmed.startsWith("+94") || trimmed.startsWith("94")) {
    if (digits.length !== 11) {
      return "Phone number with +94 country code must contain 9 digits following +94 (e.g. +94 77 123 4567)";
    }
    return null;
  }

  if (digits.length < 9 || digits.length > 15) {
    return "Phone number must be a valid contact number between 9 and 15 digits";
  }

  return null;
}

const AgentController = {
  // ─── ADMIN: List all agents ────────────────────────────────────────────────
  list: async (req, res) => {
    try {
      const [agents] = await db.query(`
        SELECT a.*, 
               u.email, 
               u.is_active as user_active,
               COALESCE(inv_stats.total_invoices, 0) as total_invoices,
               COALESCE(inv_stats.total_sales, 0) as total_sales,
               COALESCE(do_stats.total_dos, 0) as total_dos,
               COALESCE(bo_stats.total_bos, 0) as total_bos
        FROM agents a
        JOIN users u ON a.user_id = u.id
        LEFT JOIN (
          SELECT created_by, COUNT(id) as total_invoices, SUM(grand_total) as total_sales
          FROM invoice
          WHERE deleted_at IS NULL
          GROUP BY created_by
        ) inv_stats ON inv_stats.created_by = a.user_id
        LEFT JOIN (
          SELECT created_by, COUNT(id) as total_dos
          FROM delivery_orders
          WHERE deleted_at IS NULL
          GROUP BY created_by
        ) do_stats ON do_stats.created_by = a.user_id
        LEFT JOIN (
          SELECT created_by, COUNT(id) as total_bos
          FROM balance_orders
          WHERE deleted_at IS NULL
          GROUP BY created_by
        ) bo_stats ON bo_stats.created_by = a.user_id
        WHERE a.deleted_at IS NULL
        ORDER BY a.id DESC
      `);

      // Attach warehouses to each agent
      for (const agent of agents) {
        agent.warehouses = await AgentModel.getAssignedWarehouses(agent.id);
      }

      res.json({ ok: true, data: agents });
    } catch (err) {
      console.error("[AgentController] list error:", err);
      res.status(500).json({ ok: false, message: err.message });
    }
  },

  // ─── ADMIN: Get single agent details ────────────────────────────────────────
  getById: async (req, res) => {
    try {
      const { id } = req.params;
      const [rows] = await db.query(`
        SELECT a.*, u.email, u.is_active as user_active
        FROM agents a
        JOIN users u ON a.user_id = u.id
        WHERE a.id = ? AND a.deleted_at IS NULL
      `, [id]);

      if (!rows || rows.length === 0) {
        return res.status(404).json({ ok: false, message: "Agent not found" });
      }

      const agent = rows[0];
      agent.warehouses = await AgentModel.getAssignedWarehouses(agent.id);

      // Recent 10 invoices
      const [recentInvoices] = await db.query(`
        SELECT id, invoice_number, invoice_date, grand_total, payment_mode, created_at
        FROM invoice
        WHERE created_by = ? AND deleted_at IS NULL
        ORDER BY id DESC LIMIT 10
      `, [agent.user_id]);
      agent.recent_invoices = recentInvoices;

      // Recent 10 delivery orders
      const [recentDOs] = await db.query(`
        SELECT d.id, d.do_number, d.do_date, d.status, w.warehouse_name, d.created_at
        FROM delivery_orders d
        LEFT JOIN warehouses w ON d.warehouse_id = w.id
        WHERE d.created_by = ? AND d.deleted_at IS NULL
        ORDER BY d.id DESC LIMIT 10
      `, [agent.user_id]);
      agent.recent_dos = recentDOs;

      res.json({ ok: true, data: agent });
    } catch (err) {
      console.error("[AgentController] getById error:", err);
      res.status(500).json({ ok: false, message: err.message });
    }
  },

  // ─── ADMIN: Create Agent (User + Profile + Warehouse assignments) ────────────
  create: async (req, res) => {
    const connection = await db.getConnection();
    await connection.beginTransaction();

    try {
      const {
        name,
        email,
        password,
        phone,
        nic,
        vehicle_no,
        commission_rate,
        address,
        status = "Active",
        warehouse_ids = [],
        primary_warehouse_id = null,
        new_warehouse = null
      } = req.body;

      if (!name || !email || !password) {
        await connection.rollback();
        connection.release();
        return res.status(400).json({ ok: false, message: "Name, email, and password are required" });
      }

      const phoneError = validatePhoneNumber(phone);
      if (phoneError) {
        await connection.rollback();
        connection.release();
        return res.status(400).json({ ok: false, message: phoneError });
      }

      // 1. Check if email already registered
      const [existingUsers] = await connection.query(
        "SELECT id FROM users WHERE email = ? AND deleted_at IS NULL LIMIT 1",
        [email]
      );
      if (existingUsers && existingUsers.length > 0) {
        await connection.rollback();
        connection.release();
        return res.status(400).json({ ok: false, message: "A user with this email address already exists" });
      }

      // 2. Determine next sequential Salesman Code (skipping SM-022 reserved for Admin Suthan)
      const [allSmRows] = await connection.query(
        "SELECT salesman_code FROM users WHERE salesman_code LIKE 'SM-%'"
      );
      let maxSmNum = 0;
      for (const r of allSmRows) {
        if (r.salesman_code) {
          const num = parseInt(r.salesman_code.replace('SM-', ''), 10);
          if (!isNaN(num) && num > maxSmNum) maxSmNum = num;
        }
      }
      let nextSmNum = maxSmNum + 1;
      if (nextSmNum === 22) nextSmNum = 23;
      const autoSalesmanCode = `SM-${String(nextSmNum).padStart(3, '0')}`;

      // 3. Hash password and insert User with role='agent' and salesman_code
      const agentIsActive = status && String(status).toLowerCase() === 'active' ? 1 : 0;
      const hashedPassword = await bcrypt.hash(password, 10);
      const [userResult] = await connection.query(
        `INSERT INTO users (name, email, password, role, is_active, must_change_password, salesman_code, created_by, created_at, updated_at)
         VALUES (?, ?, ?, 'agent', ?, 0, ?, ?, NOW(), NOW())`,
        [name, email, hashedPassword, agentIsActive, autoSalesmanCode, req.user?.id || null]
      );
      const userId = userResult.insertId;

      // 4. Generate Agent Code
      const agentCode = await AgentModel.generateAgentCode(connection);

      // 5. Insert into agents table with salesman_number
      const [agentResult] = await connection.query(
        `INSERT INTO agents (user_id, agent_code, agent_name, phone, nic, vehicle_no, commission_rate, address, status, salesman_number, created_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
        [
          userId,
          agentCode,
          name,
          String(phone).trim(),
          nic || null,
          vehicle_no || null,
          parseFloat(commission_rate) || 0.00,
          address || null,
          status || "Active",
          autoSalesmanCode,
          req.user?.id || null
        ]
      );
      const agentId = agentResult.insertId;

      // 5. Register Dedicated Agent Warehouse if requested
      let effectivePrimaryWhId = primary_warehouse_id;
      let effectiveWarehouseIds = Array.isArray(warehouse_ids) ? [...warehouse_ids] : [];

      if (new_warehouse && new_warehouse.warehouse_name && String(new_warehouse.warehouse_name).trim()) {
        const whName = String(new_warehouse.warehouse_name).trim();
        let whCode = String(new_warehouse.warehouse_code || '').trim();
        if (!whCode) {
          whCode = `AWH-${agentCode.replace('AGT-', '')}`;
        }

        const [existingWh] = await connection.query(
          "SELECT id FROM warehouses WHERE LOWER(warehouse_code) = LOWER(?) AND deleted_at IS NULL LIMIT 1",
          [whCode]
        );
        if (existingWh && existingWh.length > 0) {
          whCode = `${whCode}-${Math.floor(100 + Math.random() * 900)}`;
        }

        const [whResult] = await connection.query(
          `INSERT INTO warehouses (warehouse_code, warehouse_name, description, warehouse_status, is_active, created_by, created_at, updated_at)
           VALUES (?, ?, ?, 1, 1, ?, NOW(), NOW())`,
          [
            whCode,
            whName,
            new_warehouse.description || `Dedicated warehouse for Agent ${name} (${agentCode})`,
            req.user?.id || null
          ]
        );
        const createdWhId = whResult.insertId;

        // Add to warehouses list and make it primary
        effectiveWarehouseIds.unshift(createdWhId);
        effectivePrimaryWhId = createdWhId;
      }

      // 6. Link Warehouses
      if (effectiveWarehouseIds.length > 0) {
        await AgentModel.syncWarehouses(agentId, effectiveWarehouseIds, effectivePrimaryWhId, connection);
      }

      await connection.commit();
      connection.release();

      // Return created agent
      const newAgent = await AgentModel.findById(agentId);
      newAgent.warehouses = await AgentModel.getAssignedWarehouses(agentId);

      res.status(201).json({
        ok: true,
        message: "Agent created successfully",
        data: newAgent
      });
    } catch (err) {
      await connection.rollback();
      connection.release();
      console.error("[AgentController] create error:", err);
      res.status(500).json({ ok: false, message: err.message });
    }
  },

  // ─── ADMIN: Update Agent ────────────────────────────────────────────────────
  update: async (req, res) => {
    const connection = await db.getConnection();
    await connection.beginTransaction();

    try {
      const { id } = req.params;
      const {
        name,
        email,
        password,
        phone,
        nic,
        vehicle_no,
        commission_rate,
        address,
        status,
        warehouse_ids,
        primary_warehouse_id,
        new_warehouse,
        is_active
      } = req.body;

      if (phone !== undefined) {
        const phoneError = validatePhoneNumber(phone);
        if (phoneError) {
          await connection.rollback();
          connection.release();
          return res.status(400).json({ ok: false, message: phoneError });
        }
      }

      // Check agent exists
      const [agents] = await connection.query(
        "SELECT * FROM agents WHERE id = ? AND deleted_at IS NULL LIMIT 1",
        [id]
      );
      if (!agents || agents.length === 0) {
        await connection.rollback();
        connection.release();
        return res.status(404).json({ ok: false, message: "Agent not found" });
      }
      const agent = agents[0];
      const userId = agent.user_id;

      // Update User details
      const userUpdates = [];
      const userParams = [];
      if (name) {
        userUpdates.push("name = ?");
        userParams.push(name);
      }
      if (email) {
        // Check uniqueness if changing email
        const [dup] = await connection.query(
          "SELECT id FROM users WHERE email = ? AND id != ? AND deleted_at IS NULL",
          [email, userId]
        );
        if (dup && dup.length > 0) {
          await connection.rollback();
          connection.release();
          return res.status(400).json({ ok: false, message: "Email is already taken by another user" });
        }
        userUpdates.push("email = ?");
        userParams.push(email);
      }
      if (password && password.trim()) {
        const hashedPassword = await bcrypt.hash(password, 10);
        userUpdates.push("password = ?");
        userParams.push(hashedPassword);
      }
      const effectiveIsActive = is_active !== undefined 
        ? (is_active ? 1 : 0) 
        : (status !== undefined ? (String(status).toLowerCase() === 'active' ? 1 : 0) : undefined);
      if (effectiveIsActive !== undefined) {
        userUpdates.push("is_active = ?");
        userParams.push(effectiveIsActive);
      }

      if (userUpdates.length > 0) {
        userUpdates.push("updated_by = ?");
        userParams.push(req.user?.id || null);
        userParams.push(userId);
        await connection.query(
          `UPDATE users SET ${userUpdates.join(", ")}, updated_at = NOW() WHERE id = ?`,
          userParams
        );
      }

      // Update Agent table
      await connection.query(
        `UPDATE agents SET 
           agent_name = COALESCE(?, agent_name),
           phone = COALESCE(?, phone),
           nic = COALESCE(?, nic),
           vehicle_no = COALESCE(?, vehicle_no),
           commission_rate = COALESCE(?, commission_rate),
           address = COALESCE(?, address),
           status = COALESCE(?, status),
           updated_by = ?,
           updated_at = NOW()
         WHERE id = ?`,
        [
          name !== undefined ? name : null,
          phone !== undefined ? String(phone).trim() : null,
          nic !== undefined ? nic : null,
          vehicle_no !== undefined ? vehicle_no : null,
          commission_rate !== undefined ? parseFloat(commission_rate) || 0.00 : null,
          address !== undefined ? address : null,
          status !== undefined ? status : null,
          req.user?.id || null,
          id
        ]
      );

      // Register Dedicated Agent Warehouse if requested
      let effectivePrimaryWhId = primary_warehouse_id;
      let effectiveWarehouseIds = warehouse_ids !== undefined ? (Array.isArray(warehouse_ids) ? [...warehouse_ids] : []) : undefined;

      if (new_warehouse && new_warehouse.warehouse_name && String(new_warehouse.warehouse_name).trim()) {
        const whName = String(new_warehouse.warehouse_name).trim();
        let whCode = String(new_warehouse.warehouse_code || '').trim();
        if (!whCode) {
          whCode = `AWH-${agent.agent_code.replace('AGT-', '')}`;
        }

        const [existingWh] = await connection.query(
          "SELECT id FROM warehouses WHERE LOWER(warehouse_code) = LOWER(?) AND deleted_at IS NULL LIMIT 1",
          [whCode]
        );
        if (existingWh && existingWh.length > 0) {
          whCode = `${whCode}-${Math.floor(100 + Math.random() * 900)}`;
        }

        const [whResult] = await connection.query(
          `INSERT INTO warehouses (warehouse_code, warehouse_name, description, warehouse_status, is_active, created_by, created_at, updated_at)
           VALUES (?, ?, ?, 1, 1, ?, NOW(), NOW())`,
          [
            whCode,
            whName,
            new_warehouse.description || `Dedicated warehouse for Agent ${agent.agent_name} (${agent.agent_code})`,
            req.user?.id || null
          ]
        );
        const createdWhId = whResult.insertId;

        if (!effectiveWarehouseIds) {
          const currentWhs = await AgentModel.getAssignedWarehouses(id);
          effectiveWarehouseIds = currentWhs.map(w => w.id);
        }
        effectiveWarehouseIds.unshift(createdWhId);
        effectivePrimaryWhId = createdWhId;
      }

      // Update Warehouse mappings if provided or modified
      if (effectiveWarehouseIds !== undefined) {
        await AgentModel.syncWarehouses(id, effectiveWarehouseIds, effectivePrimaryWhId, connection);
      }

      await connection.commit();
      connection.release();

      const updatedAgent = await AgentModel.findById(id);
      updatedAgent.warehouses = await AgentModel.getAssignedWarehouses(id);

      res.json({
        ok: true,
        message: "Agent updated successfully",
        data: updatedAgent
      });
    } catch (err) {
      await connection.rollback();
      connection.release();
      console.error("[AgentController] update error:", err);
      res.status(500).json({ ok: false, message: err.message });
    }
  },

  // ─── ADMIN: Remove / Deactivate Agent ───────────────────────────────────────
  remove: async (req, res) => {
    try {
      const { id } = req.params;
      const agent = await AgentModel.findById(id);
      if (!agent) return res.status(404).json({ ok: false, message: "Agent not found" });

      await AgentModel.deleteById(id, req.user?.id);

      // Also mark user inactive
      if (agent.user_id) {
        await db.query(
          "UPDATE users SET is_active = 0, deleted_at = NOW(), deleted_by = ? WHERE id = ?",
          [req.user?.id || null, agent.user_id]
        );
      }

      res.json({ ok: true, message: "Agent removed and login deactivated" });
    } catch (err) {
      console.error("[AgentController] remove error:", err);
      res.status(500).json({ ok: false, message: err.message });
    }
  },

  // ─── AGENT: Get My Dashboard Data (with Admin Preview support) ────────────
  getMyDashboard: async (req, res) => {
    try {
      let agent = null;
      const requestedAgentId = req.query.agent_id;

      // If specific agent requested (admin/manager inspect mode)
      if (requestedAgentId && (req.user?.role === 'admin' || req.user?.role === 'manager')) {
        const [rows] = await db.query(
          "SELECT a.*, u.email, u.is_active as user_active FROM agents a JOIN users u ON a.user_id = u.id WHERE a.id = ? AND a.deleted_at IS NULL LIMIT 1",
          [requestedAgentId]
        );
        if (rows && rows.length > 0) {
          agent = rows[0];
          agent.warehouses = await AgentModel.getAssignedWarehouses(agent.id);
        }
      }

      // If current user is an agent
      if (!agent) {
        agent = await AgentModel.findByUserId(req.user.id);
      }

      // If user is admin/manager and doesn't have an agent profile, preview first agent
      if (!agent && (req.user?.role === 'admin' || req.user?.role === 'manager')) {
        const [rows] = await db.query(
          "SELECT a.*, u.email, u.is_active as user_active FROM agents a JOIN users u ON a.user_id = u.id WHERE a.deleted_at IS NULL ORDER BY a.id ASC LIMIT 1"
        );
        if (rows && rows.length > 0) {
          agent = rows[0];
          agent.warehouses = await AgentModel.getAssignedWarehouses(agent.id);
        }
      }

      // If still no agent exists in the system, provide a fallback mock preview for admin
      if (!agent) {
        if (req.user?.role === 'admin' || req.user?.role === 'manager') {
          const [allWh] = await db.query(
            "SELECT id, warehouse_code, warehouse_name, 1 as is_primary FROM warehouses WHERE deleted_at IS NULL ORDER BY id ASC LIMIT 3"
          );
          agent = {
            id: 0,
            user_id: req.user.id,
            agent_code: "AGT-PREVIEW",
            agent_name: `${req.user.name || "Administrator"} (Portal Preview)`,
            email: req.user.email,
            status: "Active",
            warehouses: allWh || [],
            is_preview: true
          };
        } else {
          return res.status(404).json({ ok: false, message: "Agent profile not found for current user" });
        }
      }

      const targetUserId = agent.user_id;
      const assignedWarehouses = agent.warehouses || [];
      const warehouseIds = assignedWarehouses.map(w => w.id);

      // 1. Sales & Invoices stats for this agent
      const [invoiceStats] = await db.query(`
        SELECT 
          COUNT(id) as total_invoices,
          COALESCE(SUM(grand_total), 0) as total_sales,
          COALESCE(SUM(CASE WHEN MONTH(invoice_date) = MONTH(CURRENT_DATE()) AND YEAR(invoice_date) = YEAR(CURRENT_DATE()) THEN grand_total ELSE 0 END), 0) as month_sales,
          COUNT(CASE WHEN MONTH(invoice_date) = MONTH(CURRENT_DATE()) AND YEAR(invoice_date) = YEAR(CURRENT_DATE()) THEN id END) as month_invoices
        FROM invoice
        WHERE created_by = ? AND deleted_at IS NULL
      `, [targetUserId]);

      // 2. Delivery Orders stats for this agent
      const [doStats] = await db.query(`
        SELECT 
          COUNT(id) as total_dos,
          COUNT(CASE WHEN status = 'Delivered' OR status = 'Completed' THEN id END) as delivered_dos,
          COUNT(CASE WHEN status != 'Delivered' AND status != 'Completed' AND status != 'Cancelled' THEN id END) as pending_dos
        FROM delivery_orders
        WHERE created_by = ? AND deleted_at IS NULL
      `, [targetUserId]);

      // 3. Balance Orders stats
      const [boStats] = await db.query(`
        SELECT 
          COUNT(id) as total_bos,
          COUNT(CASE WHEN status = 'Open' OR status = 'Partial' OR status IS NULL THEN id END) as pending_bos
        FROM balance_orders
        WHERE created_by = ? AND deleted_at IS NULL
      `, [targetUserId]);

      // 4. Warehouse Stock Balances in assigned warehouses
      let stockSummary = { total_stock_items: 0, total_qty_on_hand: 0, low_stock_count: 0 };
      let stockBalances = [];
      if (warehouseIds.length > 0) {
        const [stockRows] = await db.query(`
          SELECT 
            COUNT(DISTINCT item_id) as total_stock_items,
            COALESCE(SUM(qty_on_hand), 0) as total_qty_on_hand,
            COUNT(CASE WHEN qty_on_hand <= 10 THEN 1 END) as low_stock_count
          FROM stock_balances
          WHERE warehouse_id IN (?)
        `, [warehouseIds]);
        if (stockRows && stockRows.length > 0) {
          stockSummary = stockRows[0];
        }

        const [balances] = await db.query(`
          SELECT 
            sb.id,
            sb.item_id,
            sb.warehouse_id,
            sb.qty_on_hand,
            IFNULL(sb.qty_reserved, 0) as qty_reserved,
            (sb.qty_on_hand - IFNULL(sb.qty_reserved, 0)) as qty_available,
            sb.updated_at,
            w.warehouse_name,
            w.warehouse_code,
            si.stock_number,
            si.description as item_name,
            si.unit as uom
          FROM stock_balances sb
          JOIN warehouses w ON sb.warehouse_id = w.id
          JOIN stock_items si ON sb.item_id = si.id
          WHERE sb.warehouse_id IN (?)
          ORDER BY w.warehouse_name ASC, si.description ASC
        `, [warehouseIds]);
        stockBalances = balances || [];
      }

      // 5. Recent Invoices
      const [recentInvoices] = await db.query(`
        SELECT i.id, i.invoice_number, i.invoice_date, i.grand_total, i.payment_mode, c.customer_name, i.created_at
        FROM invoice i
        LEFT JOIN customers c ON i.customer_id = c.id
        WHERE i.created_by = ? AND i.deleted_at IS NULL
        ORDER BY i.id DESC LIMIT 6
      `, [targetUserId]);

      // 6. Recent Delivery Orders
      const [recentDOs] = await db.query(`
        SELECT d.id, d.do_number, d.do_date, d.status, w.warehouse_name, c.customer_name, d.created_at
        FROM delivery_orders d
        LEFT JOIN warehouses w ON d.warehouse_id = w.id
        LEFT JOIN customers c ON d.customer_id = c.id
        WHERE d.created_by = ? AND d.deleted_at IS NULL
        ORDER BY d.id DESC LIMIT 6
      `, [targetUserId]);

      // 7. Recent Balance Orders
      const [recentBOs] = await db.query(`
        SELECT bo.id, bo.bo_number, bo.bo_date, bo.status, COALESCE(i.invoice_number, '') as invoice_number, COALESCE(c.customer_name, cust_d.customer_name, '') as customer_name, bo.created_at
        FROM balance_orders bo
        LEFT JOIN invoice i ON bo.invoice_id = i.id
        LEFT JOIN delivery_orders d ON bo.delivery_order_id = d.id
        LEFT JOIN customers c ON i.customer_id = c.id
        LEFT JOIN customers cust_d ON d.customer_id = cust_d.id
        WHERE bo.created_by = ? AND bo.deleted_at IS NULL
        ORDER BY bo.id DESC LIMIT 6
      `, [targetUserId]);

      res.json({
        ok: true,
        data: {
          agent,
          assigned_warehouses: assignedWarehouses,
          sales: invoiceStats[0] || {},
          delivery_orders: doStats[0] || {},
          balance_orders: boStats[0] || {},
          stock: stockSummary,
          stock_balances: stockBalances,
          recent_invoices: recentInvoices,
          recent_dos: recentDOs,
          recent_bos: recentBOs
        }
      });
    } catch (err) {
      console.error("[AgentController] getMyDashboard error:", err);
      res.status(500).json({ ok: false, message: err.message });
    }
  },

  // ─── AGENT: Get My Warehouses (with Admin fallback) ───────────────────────
  getMyWarehouses: async (req, res) => {
    try {
      let agent = await AgentModel.findByUserId(req.user.id);
      if (!agent && (req.user?.role === 'admin' || req.user?.role === 'manager')) {
        const [allWh] = await db.query(
          "SELECT id, warehouse_code, warehouse_name FROM warehouses WHERE deleted_at IS NULL OR deleted_at = '0000-00-00 00:00:00'"
        );
        return res.json({ ok: true, data: allWh });
      }
      if (!agent) return res.status(404).json({ ok: false, message: "Agent profile not found" });

      const warehouses = await AgentModel.getAssignedWarehouses(agent.id);
      res.json({ ok: true, data: warehouses });
    } catch (err) {
      console.error("[AgentController] getMyWarehouses error:", err);
      res.status(500).json({ ok: false, message: err.message });
    }
  },

  // ─── ADMIN: Monitoring Overview Stats ──────────────────────────────────────
  getMonitoringStats: async (req, res) => {
    try {
      // Total Agents
      const [agentCounts] = await db.query(`
        SELECT 
          COUNT(id) as total_agents,
          COUNT(CASE WHEN status = 'Active' THEN id END) as active_agents
        FROM agents
        WHERE deleted_at IS NULL
      `);

      // Combined Agent Sales Stats
      const [agentSales] = await db.query(`
        SELECT 
          COUNT(i.id) as total_agent_invoices,
          COALESCE(SUM(i.grand_total), 0) as total_agent_revenue,
          COALESCE(SUM(CASE WHEN MONTH(i.invoice_date) = MONTH(CURRENT_DATE()) AND YEAR(i.invoice_date) = YEAR(CURRENT_DATE()) THEN i.grand_total ELSE 0 END), 0) as month_agent_revenue
        FROM invoice i
        JOIN agents a ON i.created_by = a.user_id
        WHERE i.deleted_at IS NULL AND a.deleted_at IS NULL
      `);

      // Delivery Orders issued by agents
      const [agentDOs] = await db.query(`
        SELECT 
          COUNT(d.id) as total_agent_dos,
          COUNT(CASE WHEN d.status = 'Delivered' OR d.status = 'Completed' THEN d.id END) as completed_dos,
          COUNT(CASE WHEN d.status != 'Delivered' AND d.status != 'Completed' AND d.status != 'Cancelled' THEN d.id END) as open_dos
        FROM delivery_orders d
        JOIN agents a ON d.created_by = a.user_id
        WHERE d.deleted_at IS NULL AND a.deleted_at IS NULL
      `);

      // Balance Orders generated by agents
      const [agentBOs] = await db.query(`
        SELECT 
          COUNT(bo.id) as total_agent_bos,
          COUNT(CASE WHEN bo.status = 'Open' OR bo.status = 'Partial' OR bo.status IS NULL THEN bo.id END) as pending_bos
        FROM balance_orders bo
        JOIN agents a ON bo.created_by = a.user_id
        WHERE bo.deleted_at IS NULL AND a.deleted_at IS NULL
      `);

      // Top Performing Agent
      const [topAgent] = await db.query(`
        SELECT a.id, a.agent_code, a.agent_name, SUM(i.grand_total) as total_sales, COUNT(i.id) as invoice_count
        FROM agents a
        JOIN invoice i ON i.created_by = a.user_id
        WHERE a.deleted_at IS NULL AND i.deleted_at IS NULL
        GROUP BY a.id, a.agent_code, a.agent_name
        ORDER BY total_sales DESC
        LIMIT 1
      `);

      res.json({
        ok: true,
        data: {
          agents: agentCounts[0] || {},
          sales: agentSales[0] || {},
          delivery_orders: agentDOs[0] || {},
          balance_orders: agentBOs[0] || {},
          top_agent: topAgent[0] || null
        }
      });
    } catch (err) {
      console.error("[AgentController] getMonitoringStats error:", err);
      res.status(500).json({ ok: false, message: err.message });
    }
  },

  // ─── ADMIN: Live Monitoring Activities Feed ────────────────────────────────
  getMonitoringActivities: async (req, res) => {
    try {
      const { agent_id, warehouse_id, type = "all", limit = 100 } = req.query;

      let conditions = [];
      let params = [];

      let agentFilterSql = "";
      if (agent_id) {
        agentFilterSql = "AND a.id = ?";
        params.push(agent_id);
      }

      // 1. Invoices Feed
      const invoicesQuery = `
        SELECT 
          'invoice' as activity_type,
          i.id as record_id,
          i.invoice_number as reference_number,
          i.invoice_date as activity_date,
          i.grand_total as amount,
          i.created_at,
          c.customer_name as party_name,
          a.id as agent_id,
          a.agent_code,
          a.agent_name,
          'Invoice Created' as title,
          CONCAT('Invoice generated for ', COALESCE(c.customer_name, 'customer'), ' (', i.invoice_number, ')') as description
        FROM invoice i
        JOIN agents a ON i.created_by = a.user_id
        LEFT JOIN customers c ON i.customer_id = c.id
        WHERE i.deleted_at IS NULL AND a.deleted_at IS NULL ${agentFilterSql}
      `;

      // 2. Delivery Orders Feed
      const dosQuery = `
        SELECT 
          'delivery_order' as activity_type,
          d.id as record_id,
          d.do_number as reference_number,
          d.do_date as activity_date,
          0 as amount,
          d.created_at,
          c.customer_name as party_name,
          a.id as agent_id,
          a.agent_code,
          a.agent_name,
          CONCAT('DO Status: ', COALESCE(d.status, 'Created')) as title,
          CONCAT('Delivery order issued via warehouse ', COALESCE(w.warehouse_name, '')) as description
        FROM delivery_orders d
        JOIN agents a ON d.created_by = a.user_id
        LEFT JOIN warehouses w ON d.warehouse_id = w.id
        LEFT JOIN customers c ON d.customer_id = c.id
        WHERE d.deleted_at IS NULL AND a.deleted_at IS NULL ${agentFilterSql}
      `;

      // 3. Balance Orders Feed
      const bosQuery = `
        SELECT 
          'balance_order' as activity_type,
          bo.id as record_id,
          bo.bo_number as reference_number,
          bo.bo_date as activity_date,
          0 as amount,
          bo.created_at,
          COALESCE(c.customer_name, cust_d.customer_name, 'Unknown Customer') as party_name,
          a.id as agent_id,
          a.agent_code,
          a.agent_name,
          'Balance Order Registered' as title,
          CONCAT('Pending order items tracked under ', bo.bo_number) as description
        FROM balance_orders bo
        JOIN agents a ON bo.created_by = a.user_id
        LEFT JOIN invoice i ON bo.invoice_id = i.id
        LEFT JOIN delivery_orders d ON bo.delivery_order_id = d.id
        LEFT JOIN customers c ON i.customer_id = c.id
        LEFT JOIN customers cust_d ON d.customer_id = cust_d.id
        WHERE bo.deleted_at IS NULL AND a.deleted_at IS NULL ${agentFilterSql}
      `;

      // 4. Credit Notes Feed
      const creditNotesQuery = `
        SELECT 
          'credit_note' as activity_type,
          cn.id as record_id,
          cn.credit_note_no as reference_number,
          cn.credit_note_date as activity_date,
          cn.grand_total as amount,
          cn.created_at,
          COALESCE(c.customer_name, 'Direct Customer') as party_name,
          a.id as agent_id,
          a.agent_code,
          a.agent_name,
          'Credit Note Issued' as title,
          CONCAT('Credit note issued against ', COALESCE(cn.invoice_no, 'invoice')) as description
        FROM credit_notes cn
        JOIN agents a ON (cn.created_by = a.user_id OR cn.created_by = a.id)
        LEFT JOIN invoice i ON (cn.linked_invoice_id = i.id OR cn.invoice_no = i.invoice_number)
        LEFT JOIN customers c ON (cn.customer_code = c.customer_code OR i.customer_id = c.id)
        WHERE cn.deleted_at IS NULL AND a.deleted_at IS NULL ${agentFilterSql}
      `;

      let unionQueries = [];
      let queryParams = [];

      if (type === "all" || type === "invoice") {
        unionQueries.push(invoicesQuery);
        if (agent_id) queryParams.push(agent_id);
      }
      if (type === "all" || type === "delivery_order") {
        unionQueries.push(dosQuery);
        if (agent_id) queryParams.push(agent_id);
      }
      if (type === "all" || type === "balance_order") {
        unionQueries.push(bosQuery);
        if (agent_id) queryParams.push(agent_id);
      }
      if (type === "all" || type === "credit_note") {
        unionQueries.push(creditNotesQuery);
        if (agent_id) queryParams.push(agent_id);
      }

      if (unionQueries.length === 0) {
        return res.json({ ok: true, data: [] });
      }

      const fullQuery = `
        ${unionQueries.join(" UNION ALL ")}
        ORDER BY created_at DESC
        LIMIT ${parseInt(limit, 10) || 100}
      `;

      const [activities] = await db.query(fullQuery, queryParams);
      res.json({ ok: true, data: activities });
    } catch (err) {
      console.error("[AgentController] getMonitoringActivities error:", err);
      res.status(500).json({ ok: false, message: err.message });
    }
  }
};

module.exports = AgentController;


//Vizhi moodi yosithal angeyum vanthai Penne...