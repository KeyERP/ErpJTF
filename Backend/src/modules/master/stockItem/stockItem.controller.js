const { makeBaseController } = require("../_shared/base.controller");
const model = require("./stockItem.model");
const db = require("../../../config/db");
const baseController = makeBaseController(model);

const ALPHANUMERIC_REGEX = /^[a-zA-Z0-9]+$/;

function validateStockItemData(data) {
  const { minimum_qty, maximum_qty, re_order_level, stock_item_date_of_mfr, stock_item_date_of_expiry } = data || {};

  const minQtyVal = minimum_qty !== undefined && minimum_qty !== "" && minimum_qty !== null ? Number(minimum_qty) : null;
  const maxQtyVal = maximum_qty !== undefined && maximum_qty !== "" && maximum_qty !== null ? Number(maximum_qty) : null;
  const reOrderVal = re_order_level !== undefined && re_order_level !== "" && re_order_level !== null ? Number(re_order_level) : null;

  if (minQtyVal !== null && maxQtyVal !== null && !isNaN(minQtyVal) && !isNaN(maxQtyVal)) {
    if (minQtyVal >= maxQtyVal) {
      return "Minimum Quantity must be less than Maximum Quantity.";
    }
  }

  if (reOrderVal !== null && maxQtyVal !== null && !isNaN(reOrderVal) && !isNaN(maxQtyVal)) {
    if (reOrderVal <= maxQtyVal) {
      return "Re-order Level must be greater than Maximum Quantity.";
    }
  }

  if (stock_item_date_of_mfr && stock_item_date_of_expiry) {
    const mfrDate = new Date(stock_item_date_of_mfr);
    const expDate = new Date(stock_item_date_of_expiry);
    if (!isNaN(mfrDate.getTime()) && !isNaN(expDate.getTime())) {
      const diffTime = expDate.getTime() - mfrDate.getTime();
      if (diffTime < 86400000) {
        return "Manufacture Date must be at least 1 day prior to the Expiry Date.";
      }
    }
  }

  if (data?.low_selling_price !== undefined && data?.low_selling_price !== null && data?.low_selling_price !== "") {
    const lowPrice = Number(data.low_selling_price);
    if (isNaN(lowPrice) || lowPrice < 0) {
      return "Low Selling Price must be a valid non-negative number.";
    }
  }

  return null;
}

module.exports = {
  ...baseController,

  async list(req, res) {
    try {
      const rows = await model.findAll();

      // Query stock balance totals per item
      let qtyMap = new Map();
      try {
        const [balanceRows] = await db.query(
          "SELECT item_id, SUM(IFNULL(qty_on_hand, 0)) as total_qty FROM stock_balances GROUP BY item_id"
        );
        balanceRows.forEach(b => qtyMap.set(String(b.item_id), parseFloat(b.total_qty) || 0));
      } catch (e) {
        console.warn("[stockItem.controller] Stock balances lookup skipped:", e.message);
      }

      const enrichedRows = rows.map(r => {
        const totalQty = qtyMap.get(String(r.id)) || 0;
        const isAvailable = totalQty > 0 && r.stock_items_status !== 0 && r.stock_items_status !== '0';
        return {
          ...r,
          total_qty: totalQty,
          availability_status: isAvailable ? 'Available' : 'Not Available'
        };
      });

      res.json({ ok: true, data: enrichedRows });
    } catch (err) {
      console.error("StockItem LIST ERROR:", err);
      res.status(500).json({ ok: false, message: err?.message || "Internal server error" });
    }
  },

  async getNextSequence(req, res) {
    try {
      const { format = "12", group_code = "", class_code = "", subclass_code = "", variant = "00" } = req.query;
      const allItems = await model.findAll();

      const cleanGroup = String(group_code || "").trim().toUpperCase();
      const cleanClass = String(class_code || "").trim().toUpperCase();
      const cleanSubclass = String(subclass_code || "").trim().toUpperCase();
      const cleanVariant = String(variant || "00").trim().toUpperCase();

      if (format === "5") {
        let maxSeq = 0;
        allItems.forEach((i) => {
          const sn = String(i.stock_number || "").trim();
          if (sn.length === 5 && /^\d+$/.test(sn)) {
            const val = parseInt(sn, 10);
            if (val > maxSeq) maxSeq = val;
          }
        });
        const nextRunning = String(maxSeq + 1).padStart(5, "0");
        return res.json({
          ok: true,
          data: {
            format: "5",
            running_number: nextRunning,
            raw_stock_number: nextRunning,
            formatted_stock_number: nextRunning,
          },
        });
      }

      if (format === "7") {
        const prefix = `${cleanGroup}${cleanClass}`;
        let maxSeq = 0;
        allItems.forEach((i) => {
          const sn = String(i.stock_number || "").trim().toUpperCase();
          if (sn.length === 7 && sn.startsWith(prefix)) {
            const seqPart = sn.slice(4, 7);
            const val = parseInt(seqPart, 10);
            if (!isNaN(val) && val > maxSeq) maxSeq = val;
          }
        });
        const nextRunning = String(maxSeq + 1).padStart(3, "0");
        const rawStockNumber = `${cleanGroup}${cleanClass}${nextRunning}`;
        const formatted = `${cleanGroup}-${cleanClass}-${nextRunning}`;
        return res.json({
          ok: true,
          data: {
            format: "7",
            group_code: cleanGroup,
            class_code: cleanClass,
            running_number: nextRunning,
            raw_stock_number: rawStockNumber,
            formatted_stock_number: formatted,
          },
        });
      }

      if (format === "9") {
        const prefix = `${cleanGroup}${cleanClass}${cleanSubclass}`;
        let maxSeq = 0;
        allItems.forEach((i) => {
          const sn = String(i.stock_number || "").trim().toUpperCase();
          if (sn.length === 9 && sn.startsWith(prefix)) {
            const seqPart = sn.slice(6, 9);
            const val = parseInt(seqPart, 10);
            if (!isNaN(val) && val > maxSeq) maxSeq = val;
          }
        });
        const nextRunning = String(maxSeq + 1).padStart(3, "0");
        const rawStockNumber = `${cleanGroup}${cleanClass}${cleanSubclass}${nextRunning}`;
        const formatted = `${cleanGroup}-${cleanClass}-${cleanSubclass}-${nextRunning}`;
        return res.json({
          ok: true,
          data: {
            format: "9",
            group_code: cleanGroup,
            class_code: cleanClass,
            subclass_code: cleanSubclass,
            running_number: nextRunning,
            raw_stock_number: rawStockNumber,
            formatted_stock_number: formatted,
          },
        });
      }

      // Default: Format 12 Master SKU
      const prefix = `${cleanGroup}${cleanClass}${cleanSubclass}`;
      let maxSeq = 0;
      allItems.forEach((i) => {
        const sn = String(i.stock_number || "").trim().toUpperCase();
        if (sn.length === 12 && sn.startsWith(prefix)) {
          const seqPart = sn.slice(6, 10);
          const val = parseInt(seqPart, 10);
          if (!isNaN(val) && val > maxSeq) maxSeq = val;
        }
      });
      const nextRunning = String(maxSeq + 1).padStart(4, "0");
      const varCode = cleanVariant || "00";
      const rawStockNumber = `${cleanGroup}${cleanClass}${cleanSubclass}${nextRunning}${varCode}`;
      const formatted = `${cleanGroup}-${cleanClass}-${cleanSubclass}-${nextRunning}-${varCode}`;

      return res.json({
        ok: true,
        data: {
          format: "12",
          group_code: cleanGroup,
          class_code: cleanClass,
          subclass_code: cleanSubclass,
          running_number: nextRunning,
          variant: varCode,
          raw_stock_number: rawStockNumber,
          formatted_stock_number: formatted,
        },
      });
    } catch (err) {
      console.error("GET NEXT SEQUENCE ERROR:", err);
      return res.status(500).json({ ok: false, message: err?.message || "Failed to compute next sequence" });
    }
  },

  async create(req, res) {
    try {
      const stockNumber = req.body?.stock_number ? String(req.body.stock_number).trim() : "";

      if (!stockNumber) {
        return res.status(400).json({ ok: false, message: "Stock number is required." });
      }

      if (!ALPHANUMERIC_REGEX.test(stockNumber)) {
        return res.status(400).json({ ok: false, message: "Stock number must contain only alphabetic and numeric values." });
      }

      const valError = validateStockItemData(req.body);
      if (valError) {
        return res.status(400).json({ ok: false, message: valError });
      }

      // Check for duplicate stock_number
      const allItems = await model.findAll();
      const isDuplicate = allItems.some(
        item => item.stock_number && String(item.stock_number).trim().toLowerCase() === stockNumber.toLowerCase()
      );

      if (isDuplicate) {
        return res.status(400).json({ ok: false, message: "Stock number already exists. Duplicate stock numbers are not allowed." });
      }

      req.body.stock_number = stockNumber;
      return await baseController.create(req, res);
    } catch (err) {
      console.error("StockItem CREATE ERROR:", err);
      return res.status(500).json({ ok: false, message: err?.message || "Internal server error" });
    }
  },

  async update(req, res) {
    try {
      const { id } = req.params;
      const stockNumber = req.body?.stock_number ? String(req.body.stock_number).trim() : undefined;

      if (stockNumber !== undefined) {
        if (!stockNumber) {
          return res.status(400).json({ ok: false, message: "Stock number is required." });
        }

        if (!ALPHANUMERIC_REGEX.test(stockNumber)) {
          return res.status(400).json({ ok: false, message: "Stock number must contain only alphabetic and numeric values." });
        }

        // Check for duplicate stock_number excluding current item
        const allItems = await model.findAll();
        const isDuplicate = allItems.some(
          item => String(item.id) !== String(id) &&
            item.stock_number && String(item.stock_number).trim().toLowerCase() === stockNumber.toLowerCase()
        );

        if (isDuplicate) {
          return res.status(400).json({ ok: false, message: "Stock number already exists. Duplicate stock numbers are not allowed." });
        }

        req.body.stock_number = stockNumber;
      }

      const valError = validateStockItemData(req.body);
      if (valError) {
        return res.status(400).json({ ok: false, message: valError });
      }

      return await baseController.update(req, res);
    } catch (err) {
      console.error("StockItem UPDATE ERROR:", err);
      return res.status(500).json({ ok: false, message: err?.message || "Internal server error" });
    }
  }
};
