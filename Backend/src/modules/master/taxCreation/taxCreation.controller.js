const model = require("./taxCreation.model");
const db = require("../../../config/db");
const { makeBaseController, getUserDisplayName } = require("../_shared/base.controller");

const baseController = makeBaseController(model);

async function validateTaxData(req, isEdit = false) {
  const { tax_code, tax_name, tax_rate, start_date, expire_date } = req.body || {};
  const id = req.params?.id;

  // 1. Tax Code validation
  const codeRaw = tax_code !== undefined && tax_code !== null ? String(tax_code) : "";
  const trimmedCode = codeRaw.trim();
  if (!trimmedCode) {
    return "Tax Code is required and cannot be blank spaces.";
  }
  if (/\s/.test(codeRaw)) {
    return "Tax Code cannot contain blank spaces.";
  }
  if (!/^[a-zA-Z0-9]+$/.test(trimmedCode)) {
    return "Tax Code must be alphanumeric (letters and numbers only).";
  }

  // Duplicate Tax Code check in DB
  try {
    const query = isEdit
      ? "SELECT id FROM taxes WHERE LOWER(tax_code) = LOWER(?) AND id != ? AND (deleted_at IS NULL OR is_active != 0)"
      : "SELECT id FROM taxes WHERE LOWER(tax_code) = LOWER(?) AND (deleted_at IS NULL OR is_active != 0)";
    const params = isEdit ? [trimmedCode, id] : [trimmedCode];
    const [existingCode] = await db.query(query, params);
    if (existingCode && existingCode.length > 0) {
      return `Tax Code '${trimmedCode}' already exists. Duplicate tax codes are not allowed.`;
    }
  } catch (dbErr) {
    console.warn("DB check warning for tax_code:", dbErr.message);
  }

  // 2. Tax Name validation
  const nameRaw = tax_name !== undefined && tax_name !== null ? String(tax_name) : "";
  const trimmedName = nameRaw.trim();
  if (!trimmedName) {
    return "Tax Name is required and cannot be blank spaces.";
  }
  if (/\s/.test(nameRaw)) {
    return "Tax Name cannot contain blank spaces.";
  }
  if (!/^[a-zA-Z0-9]+$/.test(trimmedName)) {
    return "Tax Name must be alphanumeric (letters and numbers only).";
  }

  // Duplicate Tax Name check in DB
  try {
    const query = isEdit
      ? "SELECT id FROM taxes WHERE LOWER(tax_name) = LOWER(?) AND id != ? AND (deleted_at IS NULL OR is_active != 0)"
      : "SELECT id FROM taxes WHERE LOWER(tax_name) = LOWER(?) AND (deleted_at IS NULL OR is_active != 0)";
    const params = isEdit ? [trimmedName, id] : [trimmedName];
    const [existingName] = await db.query(query, params);
    if (existingName && existingName.length > 0) {
      return `Tax Name '${trimmedName}' already exists. Duplicate tax names are not allowed.`;
    }
  } catch (dbErr) {
    console.warn("DB check warning for tax_name:", dbErr.message);
  }

  // 3. Tax Rate validation
  if (tax_rate === undefined || tax_rate === null || String(tax_rate).trim() === "") {
    return "Tax Rate is required.";
  }
  const rate = Number(tax_rate);
  if (isNaN(rate)) {
    return "Tax Rate must be a valid number.";
  }
  if (rate <= 0) {
    return "Tax Rate must be a positive number greater than 0.";
  }
  if (rate > 100) {
    return "Tax Rate cannot exceed 100%.";
  }

  // 4. Start Date & Expire Date validation
  if (!start_date || String(start_date).trim() === "") {
    return "Start Date is required.";
  }

  if (expire_date && String(expire_date).trim() !== "") {
    const start = new Date(start_date);
    const expire = new Date(expire_date);
    if (!isNaN(start.getTime()) && !isNaN(expire.getTime())) {
      const sDate = new Date(start.getFullYear(), start.getMonth(), start.getDate());
      const eDate = new Date(expire.getFullYear(), expire.getMonth(), expire.getDate());
      const diffDays = (eDate.getTime() - sDate.getTime()) / (1000 * 3600 * 24);
      if (diffDays < 1) {
        return "Expire Date must be at least one day after the Start Date.";
      }
    }
  }

  return null;
}

module.exports = {
  ...baseController,

  async create(req, res) {
    try {
      const valError = await validateTaxData(req, false);
      if (valError) {
        return res.status(400).json({ ok: false, message: valError });
      }

      const userName = getUserDisplayName(req);
      req.body.created_by = userName;
      req.body.updated_by = userName;
      req.body.tax_code = String(req.body.tax_code).trim();
      req.body.tax_name = String(req.body.tax_name).trim();

      const created = await model.create(req.body);
      res.status(201).json({ ok: true, data: created });
    } catch (err) {
      console.error("CREATE TAX ERROR:", err);
      res.status(500).json({ ok: false, message: err?.message || "Internal server error" });
    }
  },

  async update(req, res) {
    try {
      const valError = await validateTaxData(req, true);
      if (valError) {
        return res.status(400).json({ ok: false, message: valError });
      }

      const userName = getUserDisplayName(req);
      req.body.updated_by = userName;
      req.body.tax_code = String(req.body.tax_code).trim();
      req.body.tax_name = String(req.body.tax_name).trim();

      const updated = await model.update(req.params.id, req.body);
      if (!updated) return res.status(404).json({ ok: false, message: "Tax record not found" });

      res.json({ ok: true, data: updated });
    } catch (err) {
      console.error("UPDATE TAX ERROR:", err);
      res.status(500).json({ ok: false, message: err?.message || "Internal server error" });
    }
  }
};
