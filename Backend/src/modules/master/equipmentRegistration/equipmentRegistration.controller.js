const model = require("./equipmentRegistration.model");
const db = require("../../../config/db");
const { makeBaseController, getUserDisplayName } = require("../_shared/base.controller");

const baseController = makeBaseController(model);

// Alphanumeric regex allowing letters, numbers, spaces, dashes, slashes, underscores, and common punctuation
const ALPHANUMERIC_REGEX = /^[a-zA-Z0-9\s\-_\/.,#&'()]+$/;

function validateAlphanumeric(value, fieldName, required = false) {
  if (value === undefined || value === null || String(value).trim() === '') {
    if (required) return `${fieldName} is required and cannot be blank spaces alone.`;
    return null;
  }
  const str = String(value).trim();
  if (!ALPHANUMERIC_REGEX.test(str)) {
    return `${fieldName} must be alphanumeric (letters, numbers, spaces, and standard punctuation only).`;
  }
  return null;
}

module.exports = {
  ...baseController,

  async create(req, res) {
    try {
      const {
        equipment_code,
        stock_number,
        equipment_name,
        po_number,
        grn_number,
        equipment_description,
        equipment_type,
        power_source,
        is_active,
        equipment_registration_status
      } = req.body || {};

      // 1. Validation checks
      const eqNameErr = validateAlphanumeric(equipment_name, 'Equipment Name', true);
      if (eqNameErr) return res.status(400).json({ ok: false, message: eqNameErr });

      const stockNumErr = validateAlphanumeric(stock_number, 'Stock Number', true);
      if (stockNumErr) return res.status(400).json({ ok: false, message: stockNumErr });

      if (equipment_code) {
        const eqCodeErr = validateAlphanumeric(equipment_code, 'Equipment Code', false);
        if (eqCodeErr) return res.status(400).json({ ok: false, message: eqCodeErr });
      }

      const poErr = validateAlphanumeric(po_number, 'PO Number', false);
      if (poErr) return res.status(400).json({ ok: false, message: poErr });

      const grnErr = validateAlphanumeric(grn_number, 'GRN Number', false);
      if (grnErr) return res.status(400).json({ ok: false, message: grnErr });

      const descErr = validateAlphanumeric(equipment_description, 'Equipment Description', false);
      if (descErr) return res.status(400).json({ ok: false, message: descErr });

      const typeErr = validateAlphanumeric(equipment_type, 'Equipment Type', false);
      if (typeErr) return res.status(400).json({ ok: false, message: typeErr });

      const powerErr = validateAlphanumeric(power_source, 'Power Source', false);
      if (powerErr) return res.status(400).json({ ok: false, message: powerErr });

      // 2. Duplicate Equipment Code Check
      if (equipment_code && String(equipment_code).trim() !== '') {
        const trimmedCode = String(equipment_code).trim();
        const [existingCode] = await db.query(
          'SELECT id FROM equipments WHERE LOWER(equipment_code) = LOWER(?) AND (deleted_at IS NULL OR is_active != 0)',
          [trimmedCode]
        );
        if (existingCode && existingCode.length > 0) {
          return res.status(400).json({
            ok: false,
            message: `Equipment Code '${trimmedCode}' already exists. Duplicate values are not allowed.`
          });
        }
        req.body.equipment_code = trimmedCode;
      }

      // 3. Duplicate Stock Number Check
      if (stock_number && String(stock_number).trim() !== '') {
        const trimmedStock = String(stock_number).trim();
        const [existingStock] = await db.query(
          'SELECT id FROM equipments WHERE LOWER(stock_number) = LOWER(?) AND (deleted_at IS NULL OR is_active != 0)',
          [trimmedStock]
        );
        if (existingStock && existingStock.length > 0) {
          return res.status(400).json({
            ok: false,
            message: `Stock Number '${trimmedStock}' already exists. Duplicate values are not allowed.`
          });
        }
        req.body.stock_number = trimmedStock;
      }

      // Audit and default status
      const userName = getUserDisplayName(req);
      req.body.created_by = userName;
      req.body.updated_by = userName;

      req.body.is_active = is_active !== undefined && is_active !== null ? (is_active ? 1 : 0) : 1;
      req.body.equipment_registration_status = equipment_registration_status !== undefined ? equipment_registration_status : 1;

      const created = await model.create(req.body);
      res.status(201).json({ ok: true, data: created });
    } catch (err) {
      console.error('CREATE EQUIPMENT ERROR:', err);
      res.status(500).json({ ok: false, message: err?.message || 'Internal server error' });
    }
  },

  async update(req, res) {
    try {
      const { id } = req.params;
      const {
        equipment_code,
        stock_number,
        equipment_name,
        po_number,
        grn_number,
        equipment_description,
        equipment_type,
        power_source,
      } = req.body || {};

      // 1. Validation checks
      if (equipment_name !== undefined) {
        const eqNameErr = validateAlphanumeric(equipment_name, 'Equipment Name', true);
        if (eqNameErr) return res.status(400).json({ ok: false, message: eqNameErr });
      }

      if (stock_number !== undefined) {
        const stockNumErr = validateAlphanumeric(stock_number, 'Stock Number', true);
        if (stockNumErr) return res.status(400).json({ ok: false, message: stockNumErr });

        const trimmedStock = String(stock_number).trim();
        const [existingStock] = await db.query(
          'SELECT id FROM equipments WHERE LOWER(stock_number) = LOWER(?) AND id != ? AND (deleted_at IS NULL OR is_active != 0)',
          [trimmedStock, id]
        );
        if (existingStock && existingStock.length > 0) {
          return res.status(400).json({
            ok: false,
            message: `Stock Number '${trimmedStock}' already exists. Duplicate values are not allowed.`
          });
        }
        req.body.stock_number = trimmedStock;
      }

      if (equipment_code !== undefined && String(equipment_code).trim() !== '') {
        const eqCodeErr = validateAlphanumeric(equipment_code, 'Equipment Code', false);
        if (eqCodeErr) return res.status(400).json({ ok: false, message: eqCodeErr });

        const trimmedCode = String(equipment_code).trim();
        const [existingCode] = await db.query(
          'SELECT id FROM equipments WHERE LOWER(equipment_code) = LOWER(?) AND id != ? AND (deleted_at IS NULL OR is_active != 0)',
          [trimmedCode, id]
        );
        if (existingCode && existingCode.length > 0) {
          return res.status(400).json({
            ok: false,
            message: `Equipment Code '${trimmedCode}' already exists. Duplicate values are not allowed.`
          });
        }
        req.body.equipment_code = trimmedCode;
      }

      if (po_number !== undefined) {
        const poErr = validateAlphanumeric(po_number, 'PO Number', false);
        if (poErr) return res.status(400).json({ ok: false, message: poErr });
      }

      if (grn_number !== undefined) {
        const grnErr = validateAlphanumeric(grn_number, 'GRN Number', false);
        if (grnErr) return res.status(400).json({ ok: false, message: grnErr });
      }

      if (equipment_description !== undefined) {
        const descErr = validateAlphanumeric(equipment_description, 'Equipment Description', false);
        if (descErr) return res.status(400).json({ ok: false, message: descErr });
      }

      if (equipment_type !== undefined) {
        const typeErr = validateAlphanumeric(equipment_type, 'Equipment Type', false);
        if (typeErr) return res.status(400).json({ ok: false, message: typeErr });
      }

      if (power_source !== undefined) {
        const powerErr = validateAlphanumeric(power_source, 'Power Source', false);
        if (powerErr) return res.status(400).json({ ok: false, message: powerErr });
      }

      req.body.updated_by = getUserDisplayName(req);

      const updated = await model.update(id, req.body);
      if (!updated) return res.status(404).json({ ok: false, message: 'Equipment not found' });

      res.json({ ok: true, data: updated });
    } catch (err) {
      console.error('UPDATE EQUIPMENT ERROR:', err);
      res.status(500).json({ ok: false, message: err?.message || 'Internal server error' });
    }
  }
};
