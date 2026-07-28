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

  // Check unit consistency across height, width, length
  const unitsPresent = [];
  if (l.num !== null && l.unit) unitsPresent.push({ field: 'Length', unit: l.unit });
  if (w.num !== null && w.unit) unitsPresent.push({ field: 'Width', unit: w.unit });
  if (h.num !== null && h.unit) unitsPresent.push({ field: 'Height', unit: h.unit });

  if (unitsPresent.length > 1) {
    const firstUnit = unitsPresent[0].unit;
    for (let i = 1; i < unitsPresent.length; i++) {
      if (unitsPresent[i].unit !== firstUnit) {
        return `Height, Width, and Length must use the exact same unit of measure (e.g. all in 'm', 'ft', or 'cm'). Currently ${unitsPresent[0].field} is in '${unitsPresent[0].unit}' while ${unitsPresent[i].field} is in '${unitsPresent[i].unit}'.`;
      }
    }
  }

  return null;
}

module.exports = {
  ...baseController,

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
