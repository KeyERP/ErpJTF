const model = require("./fleetRegistration.model");
const db = require("../../../config/db");
const { makeBaseController, getUserDisplayName } = require("../_shared/base.controller");

const baseController = makeBaseController(model);

// Alphanumeric regex allowing letters, numbers, spaces, dashes, underscores, and slashes
const ALPHANUMERIC_REGEX = /^[a-zA-Z0-9\s\-_\/.,#&'()]+$/;
// Chassis number regex allowing alphanumeric and dashes
const CHASSIS_REGEX = /^[a-zA-Z0-9\-\s]+$/;
// Comprehensive vehicle registration number regex matching all Sri Lankan and International plate formats:
// - Modern Province 3-Letter (e.g. NP-CAC-2001, WP CAC 1234)
// - Modern Province 2-Letter (e.g. NP-LL-2021, WP-AB-1234)
// - Non-Province 2/3 Letter (e.g. CAC-1234, AB-1234)
// - Vintage SRI Plates (e.g. 09-SRI-7576, 15-SRI-1234)
// - Numeric / Dash Plates (e.g. NP-172-3038, 64-3038, 172-3038)
// - Government / Commercial / Special Plates (e.g. SLG-1234, CD-1234, WP-B-1234)
const REG_NO_REGEX = /^(?:[A-Z]{1,3}[- ]?[A-Z]{1,3}[- ]?\d{1,4}|\d{1,3}[- ]?SRI[- ]?\d{1,4}|[A-Z0-9]{1,4}[- ]?[A-Z0-9]{1,4}[- ]?[A-Z0-9]{2,5})$/i;

function validateFleetData(data, isEdit = false, id = null) {
  const {
    fleet_number,
    fleet_registration_number,
    current_meter_reading,
    loading_capacity,
    engine_number,
    chassis_number,
    tax_period_from,
    tax_period_to,
    insurance_start_date,
    insurance_expire_date,
    paid_amount,
    amount
  } = data;

  // 1. Alphanumeric checks
  if (fleet_number && !ALPHANUMERIC_REGEX.test(String(fleet_number).trim())) {
    return "Fleet Number must be alphanumeric.";
  }

  if (fleet_registration_number) {
    const trimmedReg = String(fleet_registration_number).trim();
    if (!REG_NO_REGEX.test(trimmedReg)) {
      return "Fleet Registration Number must follow a valid vehicle registration format (e.g., NP-CAC-2001, NP-LL-2021, 09-SRI-7576, NP-172-3038).";
    }
  }

  if (engine_number && !ALPHANUMERIC_REGEX.test(String(engine_number).trim())) {
    return "Engine Number must be alphanumeric.";
  }

  if (chassis_number && !CHASSIS_REGEX.test(String(chassis_number).trim())) {
    return "Chassis Number must be alphanumeric and may contain dashes (-).";
  }

  // 2. Numeric non-negative checks
  if (loading_capacity !== undefined && loading_capacity !== null && loading_capacity !== '') {
    const strVal = String(loading_capacity);
    const val = parseFloat(loading_capacity);
    if (/[eE]/.test(strVal) || isNaN(val) || val < 0) {
      return "Loading Capacity must be a non-negative number (0 or greater).";
    }
  }

  if (current_meter_reading !== undefined && current_meter_reading !== null && current_meter_reading !== '') {
    const strVal = String(current_meter_reading);
    const val = parseFloat(current_meter_reading);
    if (/[eE]/.test(strVal) || isNaN(val) || val < 0) {
      return "Current Meter Reading must be a non-negative number in meters.";
    }
  }

  if (paid_amount !== undefined && paid_amount !== null && paid_amount !== '') {
    const strVal = String(paid_amount);
    const val = parseFloat(paid_amount);
    if (/[eE]/.test(strVal) || isNaN(val) || val < 0) {
      return "Paid Amount cannot be negative.";
    }
  }

  if (amount !== undefined && amount !== null && amount !== '') {
    const strVal = String(amount);
    const val = parseFloat(amount);
    if (/[eE]/.test(strVal) || isNaN(val) || val < 0) {
      return "Insurance Amount cannot be negative.";
    }
  }

  // 3. Date range validations
  if (tax_period_from && tax_period_to) {
    const fromDate = new Date(tax_period_from);
    const toDate = new Date(tax_period_to);
    if (fromDate > toDate) {
      return "Tax Period Start Date must be prior to or equal to Tax Period End Date.";
    }
  }

  if (insurance_start_date && insurance_expire_date) {
    const startDate = new Date(insurance_start_date);
    const expireDate = new Date(insurance_expire_date);
    if (startDate > expireDate) {
      return "Insurance Start Date must be prior to or equal to Insurance Expire Date.";
    }
  }

  return null;
}

module.exports = {
  ...baseController,

  async create(req, res) {
    try {
      const { fleet_number, fleet_registration_number, is_active } = req.body || {};

      if (!fleet_number || String(fleet_number).trim() === '') {
        return res.status(400).json({ ok: false, message: "Fleet Number is required." });
      }

      if (!fleet_registration_number || String(fleet_registration_number).trim() === '') {
        return res.status(400).json({ ok: false, message: "Fleet Registration Number is required." });
      }

      // Check duplicate fleet_number
      const trimmedFleetNum = String(fleet_number).trim();
      const [existingFleetNum] = await db.query(
        'SELECT id FROM fleets WHERE LOWER(fleet_number) = LOWER(?) AND (deleted = 0 OR deleted IS NULL OR is_active != 0)',
        [trimmedFleetNum]
      );
      if (existingFleetNum && existingFleetNum.length > 0) {
        return res.status(400).json({
          ok: false,
          message: `Fleet Number '${trimmedFleetNum}' already exists. Duplicate values are not allowed.`
        });
      }

      // Check duplicate fleet_registration_number
      const trimmedRegNum = String(fleet_registration_number).trim();
      const [existingRegNum] = await db.query(
        'SELECT id FROM fleets WHERE LOWER(fleet_registration_number) = LOWER(?) AND (deleted = 0 OR deleted IS NULL OR is_active != 0)',
        [trimmedRegNum]
      );
      if (existingRegNum && existingRegNum.length > 0) {
        return res.status(400).json({
          ok: false,
          message: `Fleet Registration Number '${trimmedRegNum}' already exists. Duplicate values are not allowed.`
        });
      }

      // Check duplicate engine_number
      if (req.body.engine_number && String(req.body.engine_number).trim() !== '') {
        const trimmedEngineNum = String(req.body.engine_number).trim();
        const [existingEngineNum] = await db.query(
          'SELECT id FROM fleets WHERE LOWER(engine_number) = LOWER(?) AND (deleted = 0 OR deleted IS NULL OR is_active != 0)',
          [trimmedEngineNum]
        );
        if (existingEngineNum && existingEngineNum.length > 0) {
          return res.status(400).json({
            ok: false,
            message: `Engine Number '${trimmedEngineNum}' already exists. Duplicate values are not allowed.`
          });
        }
        req.body.engine_number = trimmedEngineNum;
      }

      // Check duplicate chassis_number
      if (req.body.chassis_number && String(req.body.chassis_number).trim() !== '') {
        const trimmedChassisNum = String(req.body.chassis_number).trim();
        const [existingChassisNum] = await db.query(
          'SELECT id FROM fleets WHERE LOWER(chassis_number) = LOWER(?) AND (deleted = 0 OR deleted IS NULL OR is_active != 0)',
          [trimmedChassisNum]
        );
        if (existingChassisNum && existingChassisNum.length > 0) {
          return res.status(400).json({
            ok: false,
            message: `Chassis Number '${trimmedChassisNum}' already exists. Duplicate values are not allowed.`
          });
        }
        req.body.chassis_number = trimmedChassisNum;
      }

      // Format validations
      const err = validateFleetData(req.body);
      if (err) return res.status(400).json({ ok: false, message: err });

      const userName = getUserDisplayName(req);
      req.body.created_by = userName;
      req.body.updated_by = userName;

      req.body.fleet_number = trimmedFleetNum;
      req.body.fleet_registration_number = trimmedRegNum;
      req.body.is_active = is_active !== undefined && is_active !== null ? (is_active ? 1 : 0) : 1;

      const created = await model.create(req.body);
      res.status(201).json({ ok: true, data: created });
    } catch (err) {
      console.error('CREATE FLEET ERROR:', err);
      res.status(500).json({ ok: false, message: err?.message || 'Internal server error' });
    }
  },

  async update(req, res) {
    try {
      const { id } = req.params;
      const { fleet_number, fleet_registration_number } = req.body || {};

      if (fleet_number !== undefined) {
        if (!fleet_number || String(fleet_number).trim() === '') {
          return res.status(400).json({ ok: false, message: "Fleet Number cannot be empty." });
        }
        const trimmedFleetNum = String(fleet_number).trim();
        const [existingFleetNum] = await db.query(
          'SELECT id FROM fleets WHERE LOWER(fleet_number) = LOWER(?) AND id != ? AND (deleted = 0 OR deleted IS NULL OR is_active != 0)',
          [trimmedFleetNum, id]
        );
        if (existingFleetNum && existingFleetNum.length > 0) {
          return res.status(400).json({
            ok: false,
            message: `Fleet Number '${trimmedFleetNum}' already exists. Duplicate values are not allowed.`
          });
        }
        req.body.fleet_number = trimmedFleetNum;
      }

      if (fleet_registration_number !== undefined) {
        if (!fleet_registration_number || String(fleet_registration_number).trim() === '') {
          return res.status(400).json({ ok: false, message: "Fleet Registration Number cannot be empty." });
        }
        const trimmedRegNum = String(fleet_registration_number).trim();
        const [existingRegNum] = await db.query(
          'SELECT id FROM fleets WHERE LOWER(fleet_registration_number) = LOWER(?) AND id != ? AND (deleted = 0 OR deleted IS NULL OR is_active != 0)',
          [trimmedRegNum, id]
        );
        if (existingRegNum && existingRegNum.length > 0) {
          return res.status(400).json({
            ok: false,
            message: `Fleet Registration Number '${trimmedRegNum}' already exists. Duplicate values are not allowed.`
          });
        }
        req.body.fleet_registration_number = trimmedRegNum;
      }

      if (req.body.engine_number !== undefined && req.body.engine_number !== null && String(req.body.engine_number).trim() !== '') {
        const trimmedEngineNum = String(req.body.engine_number).trim();
        const [existingEngineNum] = await db.query(
          'SELECT id FROM fleets WHERE LOWER(engine_number) = LOWER(?) AND id != ? AND (deleted = 0 OR deleted IS NULL OR is_active != 0)',
          [trimmedEngineNum, id]
        );
        if (existingEngineNum && existingEngineNum.length > 0) {
          return res.status(400).json({
            ok: false,
            message: `Engine Number '${trimmedEngineNum}' already exists. Duplicate values are not allowed.`
          });
        }
        req.body.engine_number = trimmedEngineNum;
      }

      if (req.body.chassis_number !== undefined && req.body.chassis_number !== null && String(req.body.chassis_number).trim() !== '') {
        const trimmedChassisNum = String(req.body.chassis_number).trim();
        const [existingChassisNum] = await db.query(
          'SELECT id FROM fleets WHERE LOWER(chassis_number) = LOWER(?) AND id != ? AND (deleted = 0 OR deleted IS NULL OR is_active != 0)',
          [trimmedChassisNum, id]
        );
        if (existingChassisNum && existingChassisNum.length > 0) {
          return res.status(400).json({
            ok: false,
            message: `Chassis Number '${trimmedChassisNum}' already exists. Duplicate values are not allowed.`
          });
        }
        req.body.chassis_number = trimmedChassisNum;
      }

      // Format validations
      const err = validateFleetData(req.body, true, id);
      if (err) return res.status(400).json({ ok: false, message: err });

      req.body.updated_by = getUserDisplayName(req);

      const updated = await model.update(id, req.body);
      if (!updated) return res.status(404).json({ ok: false, message: 'Fleet not found' });

      res.json({ ok: true, data: updated });
    } catch (err) {
      console.error('UPDATE FLEET ERROR:', err);
      res.status(500).json({ ok: false, message: err?.message || 'Internal server error' });
    }
  }
};
