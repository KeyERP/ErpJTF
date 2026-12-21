const db = require("../../../config/db");

// Helper function to dynamically locate or auto-create the 'Retail Warehouse' in the DB
async function getRetailWarehouseId() {
  try {
    // 1. Search for an existing warehouse with 'retail' in warehouse_name or warehouse_code
    const [[retailWh]] = await db.query(`
      SELECT id, warehouse_name 
      FROM warehouses 
      WHERE (LOWER(warehouse_name) LIKE '%retail%' OR LOWER(warehouse_code) LIKE '%retail%')
        AND (deleted_at IS NULL OR deleted_at = '0000-00-00 00:00:00')
      ORDER BY id ASC 
      LIMIT 1
    `).catch(() => [[]]);

    if (retailWh && retailWh.id) {
      return retailWh.id;
    }

    // 2. If no Retail Warehouse exists yet, auto-create 'Retail Warehouse'
    try {
      const [insertRes] = await db.query(`
        INSERT INTO warehouses (warehouse_name, warehouse_code, is_active, created_at)
        VALUES ('Retail Warehouse', 'WH-RETAIL', 1, NOW())
      `);
      console.log("✅ Auto-created 'Retail Warehouse' in DB with ID:", insertRes.insertId);
      return insertRes.insertId;
    } catch (insertErr) {
      console.error("Auto-create Retail Warehouse error:", insertErr.message);
    }

    // 3. Fallback to first available warehouse
    const [[firstWh]] = await db.query(`
      SELECT id FROM warehouses 
      WHERE (deleted_at IS NULL OR deleted_at = '0000-00-00 00:00:00') 
      ORDER BY id ASC 
      LIMIT 1
    `).catch(() => [[]]);

    return firstWh?.id || 1;
  } catch (err) {
    return 1;
  }
}

class RetailSalesController {
  // 1. Get Retail Dashboard Summary & Analytics (scoped to Retail Warehouse)
  async getRetailSummary(req, res) {
    try {
      const retailWhId = await getRetailWarehouseId();

      const [[salesCountRow]] = await db.query(`
        SELECT COUNT(*) as total_sales, COALESCE(SUM(grand_total), 0) as total_revenue 
        FROM invoice 
        WHERE (invoice_type = 'retail' OR invoice_number LIKE 'RET-%') 
          AND (deleted_at IS NULL OR deleted_at = '0000-00-00 00:00:00')
          AND (status IS NULL OR status = 1 OR status = '1')
      `).catch((err) => {
        console.error("Summary query error:", err.message);
        return [[{ total_sales: 0, total_revenue: 0 }]];
      });

      const [[stockCountRow]] = await db.query(`
        SELECT COUNT(*) as total_items, COALESCE(SUM(qty_on_hand), 0) as total_qty 
        FROM stock_balances
        WHERE warehouse_id = ? AND (deleted_at IS NULL OR deleted_at = '0000-00-00 00:00:00')
      `, [retailWhId]).catch(() => [[{ total_items: 0, total_qty: 0 }]]);

      const [[supplierCountRow]] = await db.query(`
        SELECT COUNT(*) as total_suppliers FROM suppliers WHERE deleted_at IS NULL OR deleted_at = '0000-00-00 00:00:00'
      `).catch(() => [[{ total_suppliers: 0 }]]);

      const [[grnCountRow]] = await db.query(`
        SELECT COUNT(*) as total_grn 
        FROM grn_header 
        WHERE (grn_number LIKE 'RET-GRN-%' OR po_number LIKE 'RET-%')
          AND (deleted_at IS NULL OR deleted_at = '0000-00-00 00:00:00')
      `).catch(() => [[{ total_grn: 0 }]]);

      const [[returnCountRow]] = await db.query(`
        SELECT COUNT(*) as total_returns FROM sales_returns WHERE deleted_at IS NULL OR deleted_at = '0000-00-00 00:00:00'
      `).catch(() => [[{ total_returns: 0 }]]);

      const [[adjustmentCountRow]] = await db.query(`
        SELECT COUNT(*) as total_adjustments FROM stock_adjustments WHERE deleted_at IS NULL OR deleted_at = '0000-00-00 00:00:00'
      `).catch(() => [[{ total_adjustments: 0 }]]);

      res.json({
        success: true,
        data: {
          total_sales: salesCountRow?.total_sales || 0,
          total_revenue: parseFloat(salesCountRow?.total_revenue || 0),
          total_items: stockCountRow?.total_items || 0,
          total_stock_qty: Math.round(parseFloat(stockCountRow?.total_qty || 0)),
          total_suppliers: supplierCountRow?.total_suppliers || 0,
          total_grn: grnCountRow?.total_grn || 0,
          total_returns: returnCountRow?.total_returns || 0,
          total_adjustments: adjustmentCountRow?.total_adjustments || 0
        }
      });
    } catch (error) {
      console.error("Error in getRetailSummary:", error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // 2. Fetch Retail POS Items (scoped to Retail Warehouse stock balance)
  async getRetailPosItems(req, res) {
    try {
      const retailWhId = await getRetailWarehouseId();

      const [rows] = await db.query(`
        SELECT 
          si.id,
          si.stock_number,
          si.description as name,
          COALESCE(NULLIF(si.group_name, ''), NULLIF(si.class_name, ''), 'General Retail') as category,
          COALESCE(NULLIF(si.unit, ''), 'PCS') as uom,
          COALESCE(si.cost_price, 50.00) as unit_price,
          COALESCE(SUM(sb.qty_on_hand), 0) as stock_qty,
          COALESCE(NULLIF(si.barcode, ''), si.stock_number, '') as barcode,
          IF(si.is_active = 0, 'Inactive', 'Active') as status
        FROM stock_items si
        LEFT JOIN stock_balances sb ON si.id = sb.item_id AND sb.warehouse_id = ? AND (sb.deleted_at IS NULL OR sb.deleted_at = '0000-00-00 00:00:00')
        WHERE si.deleted_at IS NULL OR si.deleted_at = '0000-00-00 00:00:00'
        GROUP BY si.id, si.stock_number, si.description, si.group_name, si.class_name, si.unit, si.cost_price, si.barcode, si.is_active
        ORDER BY si.description ASC
      `, [retailWhId]).catch(async (err) => {
        console.error("PosItems primary query error:", err.message);
        const [items] = await db.query(`SELECT * FROM stock_items WHERE deleted_at IS NULL OR deleted_at = '0000-00-00 00:00:00' LIMIT 500`);
        return [items.map(item => ({
          id: item.id,
          stock_number: item.stock_number || `SKU-${item.id}`,
          name: item.description || item.item_name || `Item ${item.id}`,
          category: item.group_name || item.class_name || 'General Retail',
          uom: item.unit || 'PCS',
          unit_price: parseFloat(item.cost_price || 50),
          stock_qty: 100,
          barcode: item.barcode || item.stock_number || `BAR-${item.id}`,
          status: item.is_active === 0 ? 'Inactive' : 'Active'
        }))];
      });

      const formattedRows = (rows || []).map((r) => ({
        ...r,
        stock_qty: Math.round(parseFloat(r.stock_qty || 0))
      }));

      res.json({ success: true, data: formattedRows });
    } catch (error) {
      console.error("Error in getRetailPosItems:", error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // 3. Process Retail Sales Checkout / Invoice Generation (deducts stock from Retail Warehouse)
  async createRetailInvoice(req, res) {
    try {
      const retailWhId = await getRetailWarehouseId();
      const {
        customer_name,
        customer_phone,
        items,
        subtotal,
        tax_amount,
        discount_amount,
        grand_total,
        payment_method,
        cash_tendered,
        change_amount,
        notes
      } = req.body;

      if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ success: false, message: "Cart items are required for checkout." });
      }

      if (discount_amount !== undefined && parseFloat(discount_amount) < 0) {
        return res.status(400).json({ success: false, message: "Discount amount must be a positive value." });
      }

      const invoice_number = `RET-INV-${Date.now().toString().slice(-6)}`;
      const issue_date = new Date().toISOString().split('T')[0];

      let invoiceId = null;
      try {
        const [result] = await db.query(`
          INSERT INTO invoice (
            invoice_number, invoice_date, ref_number, sub_total, vat_amount, 
            discount_amount, grand_total, status, invoice_type, mode_of_payment, 
            payment_mode, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, 'retail', ?, ?, NOW())
        `, [
          invoice_number,
          issue_date,
          customer_name || 'Walk-in Retail Customer',
          subtotal || grand_total,
          tax_amount || 0,
          discount_amount || 0,
          grand_total,
          payment_method || 'Cash',
          payment_method || 'Cash'
        ]);
        invoiceId = result.insertId;
        console.log("✅ Retail invoice successfully saved to DB with ID:", invoiceId);
      } catch (dbErr) {
        console.error("❌ Direct invoice insert error:", dbErr.message);
        invoiceId = Date.now();
      }

      // Insert line items & deduct stock balances specifically from Retail Warehouse
      for (const item of items) {
        if (item.id && item.qty) {
          const qtyToDeduct = parseFloat(item.qty || 1);

          await db.query(`
            INSERT INTO invoice_items (
              invoice_id, item_id, item_name, quantity, uom, price, total, is_active
            ) VALUES (?, ?, ?, ?, ?, ?, ?, 1)
          `, [
            invoiceId,
            item.id,
            item.name || item.description || 'Retail Item',
            qtyToDeduct,
            item.uom || 'PCS',
            parseFloat(item.unit_price || 0),
            qtyToDeduct * parseFloat(item.unit_price || 0)
          ]).catch(err => console.error("Error inserting retail invoice_item:", err.message));

          // Check if balance exists for Retail Warehouse
          const [[existingBalance]] = await db.query(`
            SELECT id, qty_on_hand FROM stock_balances WHERE item_id = ? AND warehouse_id = ? LIMIT 1
          `, [item.id, retailWhId]).catch(() => [[]]);

          if (existingBalance) {
            await db.query(`
              UPDATE stock_balances 
              SET qty_on_hand = GREATEST(0, qty_on_hand - ?) 
              WHERE id = ?
            `, [qtyToDeduct, existingBalance.id]).catch(() => null);
          }
        }
      }

      res.json({
        success: true,
        message: "Retail sales invoice generated successfully",
        data: {
          id: invoiceId,
          invoice_number,
          customer_name: customer_name || 'Walk-in Retail Customer',
          issue_date,
          grand_total,
          payment_method,
          change_amount: change_amount || 0,
          items
        }
      });
    } catch (error) {
      console.error("Error creating retail invoice:", error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // 4. Fetch Retail Invoices / Sales History
  async getRetailInvoices(req, res) {
    try {
      const [rows] = await db.query(`
        SELECT 
          id, 
          invoice_number, 
          invoice_date as issue_date, 
          COALESCE(ref_number, 'Walk-in Customer') as customer_name, 
          grand_total, 
          sub_total,
          vat_amount as tax_amount,
          discount_amount,
          COALESCE(mode_of_payment, payment_mode, 'Cash') as payment_method, 
          status,
          created_at 
        FROM invoice 
        WHERE (invoice_type = 'retail' OR invoice_number LIKE 'RET-%')
          AND (deleted_at IS NULL OR deleted_at = '0000-00-00 00:00:00')
        ORDER BY id DESC 
        LIMIT 100
      `).catch((err) => {
        console.error("Fetch invoices query error:", err.message);
        return [[]];
      });

      for (const inv of rows) {
        const [items] = await db.query(`
          SELECT 
            ii.id,
            ii.item_id,
            ii.item_name,
            ii.item_name as name,
            ii.quantity as qty,
            ii.quantity,
            ii.price as unit_price,
            ii.price,
            ii.total,
            si.stock_number
          FROM invoice_items ii
          LEFT JOIN stock_items si ON ii.item_id = si.id
          WHERE ii.invoice_id = ? AND (ii.deleted_at IS NULL OR ii.deleted_at = '0000-00-00 00:00:00')
        `, [inv.id]).catch(() => [[]]);
        inv.items = items || [];
      }

      res.json({ success: true, data: rows });
    } catch (error) {
      console.error("Error in getRetailInvoices:", error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // 4b. Cancel a Retail Invoice and revert stock back to Retail Warehouse
  async cancelRetailInvoice(req, res) {
    try {
      const retailWhId = await getRetailWarehouseId();
      const { id } = req.params;
      const { cancellation_reason } = req.body || {};

      const [[invoice]] = await db.query(`
        SELECT id, invoice_number, status, deleted_at 
        FROM invoice 
        WHERE id = ? AND (invoice_type = 'retail' OR invoice_number LIKE 'RET-%')
      `, [id]);

      if (!invoice) {
        return res.status(404).json({ success: false, message: "Retail invoice not found." });
      }

      if (invoice.status === 0 || invoice.status === '0' || invoice.status === 'Cancelled') {
        return res.status(400).json({ success: false, message: "Invoice is already cancelled." });
      }

      const [items] = await db.query(`
        SELECT item_id, quantity 
        FROM invoice_items 
        WHERE invoice_id = ? AND (deleted_at IS NULL OR deleted_at = '0000-00-00 00:00:00')
      `, [id]);

      // Restore stock balances to Retail Warehouse
      for (const item of items) {
        if (item.item_id && item.quantity > 0) {
          const [[balance]] = await db.query(`
            SELECT id FROM stock_balances WHERE item_id = ? AND warehouse_id = ? LIMIT 1
          `, [item.item_id, retailWhId]).catch(() => [[]]);

          if (balance) {
            await db.query(`
              UPDATE stock_balances 
              SET qty_on_hand = qty_on_hand + ? 
              WHERE id = ?
            `, [parseFloat(item.quantity), balance.id]);
          } else {
            await db.query(`
              INSERT INTO stock_balances (item_id, warehouse_id, qty_on_hand, qty_reserved, is_active, created_at)
              VALUES (?, ?, ?, 0, 1, NOW())
            `, [item.item_id, retailWhId, parseFloat(item.quantity)]);
          }
        }
      }

      await db.query(`
        UPDATE invoice 
        SET status = 0, updated_at = NOW() 
        WHERE id = ?
      `, [id]);

      console.log(`✅ Retail invoice ${invoice.invoice_number} (ID: ${id}) cancelled and stock reverted to Retail Warehouse (ID: ${retailWhId}).`);

      res.json({
        success: true,
        message: `Invoice ${invoice.invoice_number} has been cancelled and stock restored to Retail Warehouse.`,
        data: { id, invoice_number: invoice.invoice_number, status: 0, cancellation_reason }
      });
    } catch (error) {
      console.error("Error in cancelRetailInvoice:", error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // 4c. Dynamically update stock item price from Retail Module
  async updateRetailStockPrice(req, res) {
    try {
      const { id } = req.params;
      const { unit_price, cost_price } = req.body;
      const priceToSet = unit_price !== undefined ? parseFloat(unit_price) : parseFloat(cost_price);

      if (isNaN(priceToSet) || priceToSet < 0) {
        return res.status(400).json({ success: false, message: "Valid positive price is required." });
      }

      const [result] = await db.query(`
        UPDATE stock_items 
        SET cost_price = ?, updated_at = NOW() 
        WHERE id = ?
      `, [priceToSet, id]);

      if (result.affectedRows === 0) {
        return res.status(404).json({ success: false, message: "Stock item not found." });
      }

      res.json({
        success: true,
        message: `Stock item price updated successfully.`,
        data: { id, unit_price: priceToSet, cost_price: priceToSet }
      });
    } catch (error) {
      console.error("Error in updateRetailStockPrice:", error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // 5. Fetch Stock Balances for Retail Warehouse ONLY
  async getRetailStockBalances(req, res) {
    try {
      const retailWhId = await getRetailWarehouseId();

      const [rows] = await db.query(`
        SELECT 
          sb.id,
          sb.item_id,
          sb.warehouse_id,
          sb.qty_on_hand,
          sb.qty_reserved,
          si.description as item_name,
          si.stock_number,
          COALESCE(w.warehouse_name, 'Retail Warehouse') as warehouse_name
        FROM stock_balances sb
        JOIN stock_items si ON sb.item_id = si.id
        LEFT JOIN warehouses w ON sb.warehouse_id = w.id
        WHERE sb.warehouse_id = ?
        ORDER BY sb.id DESC
      `, [retailWhId]).catch(async () => {
        const [balances] = await db.query(`SELECT * FROM stock_balances WHERE warehouse_id = ? LIMIT 100`, [retailWhId]).catch(() => [[]]);
        return [balances];
      });

      const formattedRows = (rows || []).map((r) => ({
        ...r,
        qty_on_hand: Math.round(parseFloat(r.qty_on_hand || 0)),
        qty_reserved: Math.round(parseFloat(r.qty_reserved || 0))
      }));

      res.json({ success: true, data: formattedRows });
    } catch (error) {
      console.error("Error in getRetailStockBalances:", error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // 6. Fetch Retail Suppliers
  async getRetailSuppliers(req, res) {
    try {
      const [rows] = await db.query(`
        SELECT 
          id, 
          COALESCE(NULLIF(supplier_name, ''), supplier_code, CONCAT('Supplier #', id)) as supplier_name, 
          supplier_contact_person_name as contact_person, 
          supplier_email as email, 
          supplier_mobile_number as phone, 
          supplier_address_line1 as address, 
          IF(is_active = 0, 'Inactive', 'Active') as status 
        FROM suppliers 
        WHERE deleted_at IS NULL OR deleted_at = '0000-00-00 00:00:00'
        ORDER BY id DESC
      `).catch(async () => {
        const [sups] = await db.query(`SELECT * FROM suppliers LIMIT 50`).catch(() => [[]]);
        return [sups];
      });

      res.json({ success: true, data: rows });
    } catch (error) {
      console.error("Error in getRetailSuppliers:", error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // 7. Fetch Goods Received Notes (GRN) for Retail ONLY
  async getRetailGRN(req, res) {
    try {
      const [rows] = await db.query(`
        SELECT 
          g.id,
          g.grn_number,
          g.supplier_id,
          COALESCE(s.supplier_name, 'Retail Supplier') as supplier_name,
          g.grn_date as received_date,
          IF(g.status = 1, 'Verified', 'Pending') as status,
          COALESCE(SUM(gi.total_price), 0) as total_amount
        FROM grn_header g
        LEFT JOIN suppliers s ON g.supplier_id = s.id
        LEFT JOIN grn_items gi ON g.id = gi.grn_id
        WHERE (g.grn_number LIKE 'RET-GRN-%' OR g.po_number LIKE 'RET-%')
          AND (g.deleted_at IS NULL OR g.deleted_at = '0000-00-00 00:00:00')
        GROUP BY g.id, g.grn_number, g.supplier_id, s.supplier_name, g.grn_date, g.status
        ORDER BY g.id DESC
      `).catch(async (err) => {
        console.error("Fetch retail GRN error:", err.message);
        return [[]];
      });

      res.json({ success: true, data: rows });
    } catch (error) {
      console.error("Error in getRetailGRN:", error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // 8. Create Retail GRN Entry & Update Stock Balances for Retail Warehouse
  async createRetailGRN(req, res) {
    try {
      const retailWhId = await getRetailWarehouseId();
      const { supplier_id, po_number, grn_date, items } = req.body;
      if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ success: false, message: "GRN items list is required." });
      }

      const grn_number = `RET-GRN-${Date.now().toString().slice(-6)}`;
      const received_date = grn_date || new Date().toISOString().split('T')[0];

      let grnId = null;
      try {
        const [result] = await db.query(`
          INSERT INTO grn_header (
            grn_number, supplier_id, po_number, grn_date, status, is_active, created_at
          ) VALUES (?, ?, ?, ?, 1, 1, NOW())
        `, [
          grn_number,
          supplier_id || null,
          po_number || 'RET-PO',
          received_date
        ]);
        grnId = result.insertId;
        console.log("✅ Retail GRN created in DB with ID:", grnId);
      } catch (headerErr) {
        console.error("❌ Direct GRN header insert error:", headerErr.message);
        grnId = Date.now();
      }

      // Insert line items & update stock_balances for Retail Warehouse
      for (const item of items) {
        const qty = parseFloat(item.quantity || item.qty || 0);
        const price = parseFloat(item.unit_price || item.price || 0);
        const totalPrice = qty * price;

        if (item.item_id && qty > 0) {
          await db.query(`
            INSERT INTO grn_items (
              grn_id, item_id, quantity, uom, unit_price, total_price, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, NOW())
          `, [
            grnId,
            item.item_id,
            qty,
            item.uom || 'PCS',
            price,
            totalPrice
          ]).catch(err => console.error("GRN Item insert error:", err.message));

          // Increment or Insert into stock_balances specifically for Retail Warehouse
          const [[existingBalance]] = await db.query(`
            SELECT id, qty_on_hand FROM stock_balances WHERE item_id = ? AND warehouse_id = ? LIMIT 1
          `, [item.item_id, retailWhId]).catch(() => [[]]);

          if (existingBalance) {
            await db.query(`
              UPDATE stock_balances 
              SET qty_on_hand = qty_on_hand + ? 
              WHERE id = ?
            `, [qty, existingBalance.id]);
          } else {
            await db.query(`
              INSERT INTO stock_balances (item_id, warehouse_id, qty_on_hand, qty_reserved, is_active, created_at)
              VALUES (?, ?, ?, 0, 1, NOW())
            `, [item.item_id, retailWhId, qty]);
          }
        }
      }

      res.json({
        success: true,
        message: "Retail GRN entry created successfully and inventory stock updated in Retail Warehouse.",
        data: {
          id: grnId,
          grn_number,
          received_date,
          supplier_id,
          warehouse_id: retailWhId,
          items
        }
      });
    } catch (error) {
      console.error("Error creating retail GRN:", error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // 9. Fetch Retail Returns
  async getRetailReturns(req, res) {
    try {
      const [rows] = await db.query(`
        SELECT * FROM sales_returns ORDER BY id DESC LIMIT 50
      `).catch(async () => {
        const [returns] = await db.query(`SELECT * FROM return_notes LIMIT 50`).catch(() => [[]]);
        return [returns];
      });

      res.json({ success: true, data: rows });
    } catch (error) {
      console.error("Error in getRetailReturns:", error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // 10. Fetch Retail Stock Adjustments (filtered by Retail Warehouse)
  async getRetailAdjustments(req, res) {
    try {
      const retailWhId = await getRetailWarehouseId();

      const [rows] = await db.query(`
        SELECT 
          sa.*,
          COALESCE(w.warehouse_name, 'Retail Warehouse') as warehouse_name
        FROM stock_adjustments sa
        LEFT JOIN warehouses w ON sa.warehouse_id = w.id
        WHERE sa.warehouse_id = ? OR sa.warehouse_id IS NULL
        ORDER BY sa.id DESC 
        LIMIT 50
      `, [retailWhId]).catch(() => []);

      res.json({ success: true, data: rows });
    } catch (error) {
      console.error("Error in getRetailAdjustments:", error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // 11. Create Retail Stock Adjustment (adjusts stock_balances for Retail Warehouse)
  async createRetailAdjustment(req, res) {
    try {
      const retailWhId = await getRetailWarehouseId();
      const { item_id, item_name, adj_qty, reason } = req.body;

      if (!item_id || !adj_qty || isNaN(parseFloat(adj_qty))) {
        return res.status(400).json({ success: false, message: "Item ID and numerical adjustment quantity are required." });
      }

      const numericQty = parseFloat(adj_qty);
      const adj_number = `ADJ-${Date.now().toString().slice(-6)}`;

      await db.query(`
        INSERT INTO stock_adjustments (
          adj_number, item_id, item_name, warehouse_id, adj_qty, reason, is_active, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, 1, NOW())
      `, [
        adj_number,
        item_id,
        item_name || 'Retail Item',
        retailWhId,
        numericQty,
        reason || 'Retail Stock Audit'
      ]).catch(err => console.error("Stock adjustment log insert error:", err.message));

      // Update or Insert stock_balances for Retail Warehouse
      const [[existingBalance]] = await db.query(`
        SELECT id, qty_on_hand FROM stock_balances WHERE item_id = ? AND warehouse_id = ? LIMIT 1
      `, [item_id, retailWhId]).catch(() => [[]]);

      if (existingBalance) {
        await db.query(`
          UPDATE stock_balances 
          SET qty_on_hand = GREATEST(0, qty_on_hand + ?) 
          WHERE id = ?
        `, [numericQty, existingBalance.id]);
      } else {
        await db.query(`
          INSERT INTO stock_balances (item_id, warehouse_id, qty_on_hand, qty_reserved, is_active, created_at)
          VALUES (?, ?, ?, 0, 1, NOW())
        `, [item_id, retailWhId, Math.max(0, numericQty)]);
      }

      res.json({
        success: true,
        message: "Retail stock adjustment applied successfully to Retail Warehouse.",
        data: { adj_number, item_id, warehouse_id: retailWhId, adj_qty: numericQty }
      });
    } catch (error) {
      console.error("Error creating retail adjustment:", error);
      res.status(500).json({ success: false, message: error.message });
    }
  }
}

module.exports = new RetailSalesController();
