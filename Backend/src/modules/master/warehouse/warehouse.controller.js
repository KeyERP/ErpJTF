const model = require("./warehouse.model");
const db = require("../../../config/db");
const { makeBaseController, getUserDisplayName } = require("../_shared/base.controller");

const baseController = makeBaseController(model);

function parseDimensionUnit(valStr) {
  if (valStr === undefined || valStr === null) return { num: null, unit: '', valid: true };
  const str = String(valStr).trim();
  if (!str) return { num: null, unit: '', valid: true };

  const match = str.match(/^([\d.]+)\s*([a-zA-Z\^0-9²]*)$/);
  if (!match) return { num: null, unit: '', valid: false };

  const num = parseFloat(match[1]);
  if (isNaN(num) || num < 0) return { num: null, unit: '', valid: false };

  let unit = (match[2] || '').trim().toLowerCase();
  // Normalize units
  if (['m', 'meter', 'meters'].includes(unit)) unit = 'm';
  else if (['ft', 'feet', 'foot'].includes(unit)) unit = 'ft';
  else if (['cm', 'centimeter', 'centimeters'].includes(unit)) unit = 'cm';
  else if (['mm', 'millimeter', 'millimeters'].includes(unit)) unit = 'mm';
  else if (['in', 'inch', 'inches'].includes(unit)) unit = 'in';
  else if (['yd', 'yard', 'yards'].includes(unit)) unit = 'yd';

  return { num, unit, valid: true };
}

function validateWarehouseData(data) {
  const { warehouse_height, warehouse_width, warehouse_length } = data;

  const h = parseDimensionUnit(warehouse_height);
  const w = parseDimensionUnit(warehouse_width);
  const l = parseDimensionUnit(warehouse_length);

  if (!h.valid) return "Height must be a valid positive number followed by a unit of measure (e.g. 12m, 30ft, 200cm).";
  if (!w.valid) return "Width must be a valid positive number followed by a unit of measure (e.g. 12m, 30ft, 200cm).";
  if (!l.valid) return "Length must be a valid positive number followed by a unit of measure (e.g. 12m, 30ft, 200cm).";

  // Check unit consistency between Length and Width for Floor Area calculation
  if (l.num !== null && l.unit && w.num !== null && w.unit) {
    if (l.unit !== w.unit) {
      return `Length and Width must use the same unit of measure (e.g. both in 'm' or both in 'ft') to calculate Floor Area. Currently Length is in '${l.unit}' while Width is in '${w.unit}'.`;
    }
  }

  return null;
}

module.exports = {
  ...baseController,

  async list(req, res) {
    try {
      const isAgent = req.user?.role === 'agent';
      const requestedAgentId = req.query.agent_id;

      if (isAgent) {
        const [rows] = await db.query(
          `SELECT w.*, aw.is_primary
           FROM warehouses w
           JOIN agent_warehouses aw ON w.id = aw.warehouse_id
           JOIN agents a ON aw.agent_id = a.id
           WHERE a.user_id = ?
             AND (w.deleted_at IS NULL OR w.deleted_at = '0000-00-00 00:00:00')
             AND LOWER(w.warehouse_code) != 'rtwh'
             AND LOWER(w.warehouse_name) != 'retail warehouse'
           ORDER BY aw.is_primary DESC, w.warehouse_name ASC`,
          [req.user.id]
        );
        return res.json({ ok: true, data: rows || [] });
      }

      if (requestedAgentId && (req.user?.role === 'admin' || req.user?.role === 'manager')) {
        const [rows] = await db.query(
          `SELECT w.*, aw.is_primary
           FROM warehouses w
           JOIN agent_warehouses aw ON w.id = aw.warehouse_id
           WHERE aw.agent_id = ?
             AND (w.deleted_at IS NULL OR w.deleted_at = '0000-00-00 00:00:00')
             AND LOWER(w.warehouse_code) != 'rtwh'
             AND LOWER(w.warehouse_name) != 'retail warehouse'
           ORDER BY aw.is_primary DESC, w.warehouse_name ASC`,
          [requestedAgentId]
        );
        return res.json({ ok: true, data: rows || [] });
      }

      const rows = await model.findAll();
      res.json({ ok: true, data: rows || [] });
    } catch (err) {
      console.error("LIST WAREHOUSES ERROR:", err);
      res.status(500).json({ ok: false, message: err?.message || "Internal server error" });
    }
  },

  async create(req, res) {
    try {
      const { warehouse_code } = req.body || {};

      if (!warehouse_code || String(warehouse_code).trim() === '') {
        return res.status(400).json({ ok: false, message: 'Warehouse code is required.' });
      }

      const trimmedCode = String(warehouse_code).trim();

      // Duplicate check
      const [existing] = await db.query(
        'SELECT id FROM warehouses WHERE LOWER(warehouse_code) = LOWER(?) AND (deleted_at IS NULL OR is_active != 0)',
        [trimmedCode]
      );

      if (existing && existing.length > 0) {
        return res.status(400).json({
          ok: false,
          message: `Warehouse Code '${trimmedCode}' already exists. Duplicate warehouse codes are not allowed.`
        });
      }

      // Format & unit consistency validation
      const dimError = validateWarehouseData(req.body);
      if (dimError) {
        return res.status(400).json({ ok: false, message: dimError });
      }

      const userName = getUserDisplayName(req);
      req.body.created_by = userName;
      req.body.updated_by = userName;

      req.body.warehouse_code = trimmedCode;
      const created = await model.create(req.body);
      res.status(201).json({ ok: true, data: created });
    } catch (err) {
      console.error('CREATE WAREHOUSE ERROR:', err);
      res.status(500).json({ ok: false, message: err?.message || 'Internal server error' });
    }
  },

  async update(req, res) {
    try {
      const { id } = req.params;
      const { warehouse_code } = req.body || {};

      if (warehouse_code !== undefined) {
        if (!warehouse_code || String(warehouse_code).trim() === '') {
          return res.status(400).json({ ok: false, message: 'Warehouse code cannot be empty.' });
        }

        const trimmedCode = String(warehouse_code).trim();

        // Duplicate check on update
        const [existing] = await db.query(
          'SELECT id FROM warehouses WHERE LOWER(warehouse_code) = LOWER(?) AND id != ? AND (deleted_at IS NULL OR is_active != 0)',
          [trimmedCode, id]
        );

        if (existing && existing.length > 0) {
          return res.status(400).json({
            ok: false,
            message: `Warehouse Code '${trimmedCode}' already exists. Duplicate warehouse codes are not allowed.`
          });
        }

        req.body.warehouse_code = trimmedCode;
      }

      // Format & unit consistency validation
      const dimError = validateWarehouseData(req.body);
      if (dimError) {
        return res.status(400).json({ ok: false, message: dimError });
      }

      req.body.updated_by = getUserDisplayName(req);

      const updated = await model.update(id, req.body);
      if (!updated) return res.status(404).json({ ok: false, message: 'Warehouse not found' });

      res.json({ ok: true, data: updated });
    } catch (err) {
      console.error('UPDATE WAREHOUSE ERROR:', err);
      res.status(500).json({ ok: false, message: err?.message || 'Internal server error' });
    }
  }
};
