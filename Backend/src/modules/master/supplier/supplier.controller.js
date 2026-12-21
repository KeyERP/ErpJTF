const { makeBaseController } = require("../_shared/base.controller");
const model = require("./supplier.model");
const db = require("../../../config/db");
const baseController = makeBaseController(model);

const BIZ_REG_REGEX = /^[A-Z]{2}\d{8}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function validateSupplierData(req, isEdit = false) {
  const data = req.body || {};
  const id = req.params?.id;

  const {
    supplier_name,
    business_registration_number,
    tin_number,
    supplier_vat_number,
    supplier_svat_number,
    supplier_address_line1,
    supplier_mobile_number,
    supplier_fixedphone_number,
    supplier_email,
    supplier_contact_person_mobile_number,
    supplier_contact_person_email,
    supplier_bank_account_number,
    supplier_credit_limit,
    supplier_credit_period
  } = data;

  // 1. Supplier Name validation
  const name = supplier_name ? String(supplier_name).trim() : "";
  if (!name) {
    return "Supplier Name is required and cannot be blank spaces.";
  }
  if (!/^[a-zA-Z0-9\s&.,'()\-]+$/.test(name)) {
    return "Supplier Name can only contain letters, numbers, spaces, and standard punctuation (&.,'()-).";
  }

  // Supplier Name Duplicate check in DB
  try {
    const query = isEdit
      ? "SELECT id FROM suppliers WHERE LOWER(supplier_name) = LOWER(?) AND id != ? AND (deleted_at IS NULL OR is_active != 0)"
      : "SELECT id FROM suppliers WHERE LOWER(supplier_name) = LOWER(?) AND (deleted_at IS NULL OR is_active != 0)";
    const params = isEdit ? [name, id] : [name];
    const [existingName] = await db.query(query, params);
    if (existingName && existingName.length > 0) {
      return `Supplier Name '${name}' already exists. Duplicate supplier names are not allowed.`;
    }
  } catch (dbErr) {
    console.warn("DB duplicate check warning for supplier_name:", dbErr.message);
  }

  // 2. Business Registration Number validation (e.g. PV00299370)
  const bizReg = business_registration_number ? String(business_registration_number).trim() : "";
  if (!bizReg) {
    return "Business Registration Number is required.";
  }
  if (!BIZ_REG_REGEX.test(bizReg)) {
    return "Business Registration Number must consist of 2 uppercase letters followed by 8 numbers (e.g. PV00299370).";
  }

  // Business Registration Number Duplicate check in DB
  try {
    const query = isEdit
      ? "SELECT id FROM suppliers WHERE LOWER(business_registration_number) = LOWER(?) AND id != ? AND (deleted_at IS NULL OR is_active != 0)"
      : "SELECT id FROM suppliers WHERE LOWER(business_registration_number) = LOWER(?) AND (deleted_at IS NULL OR is_active != 0)";
    const params = isEdit ? [bizReg, id] : [bizReg];
    const [existingBiz] = await db.query(query, params);
    if (existingBiz && existingBiz.length > 0) {
      return `Business Registration Number '${bizReg}' already exists. Duplicate registration numbers are not allowed.`;
    }
  } catch (dbErr) {
    console.warn("DB duplicate check warning for business_registration_number:", dbErr.message);
  }

  // 3. Address Line 1
  const addr1 = supplier_address_line1 ? String(supplier_address_line1).trim() : "";
  if (!addr1) {
    return "Address Line 1 is required and cannot be blank spaces.";
  }

  // 4. TIN Number
  const tinStr = tin_number !== undefined && tin_number !== null ? String(tin_number).trim() : "";
  if (!tinStr) {
    return "TIN Number is required.";
  }
  if (!/^\d+$/.test(tinStr)) {
    return "TIN Number must contain only numeric digits.";
  }

  // 5. VAT Number
  if (supplier_vat_number !== undefined && supplier_vat_number !== null && String(supplier_vat_number).trim() !== "") {
    const vatStr = String(supplier_vat_number).trim();
    if (!/^[0-9\-]+$/.test(vatStr)) {
      return "VAT Number can only contain numeric digits and hyphens (-).";
    }
  }

  // 6. SVAT Number
  if (supplier_svat_number !== undefined && supplier_svat_number !== null && String(supplier_svat_number).trim() !== "") {
    const svatStr = String(supplier_svat_number).trim();
    if (!/^\d+$/.test(svatStr)) {
      return "SVAT Number must contain only numeric digits.";
    }
  }

  // 7. Mobile Number
  const mobStr = supplier_mobile_number !== undefined && supplier_mobile_number !== null ? String(supplier_mobile_number).trim() : "";
  if (!mobStr) {
    return "Mobile Number is required.";
  }
  if (!/^\d{10}$/.test(mobStr)) {
    return "Mobile Number must be exactly a 10-digit number.";
  }

  // 8. Fixed Phone Number
  if (supplier_fixedphone_number !== undefined && supplier_fixedphone_number !== null && String(supplier_fixedphone_number).trim() !== "") {
    const fixStr = String(supplier_fixedphone_number).trim();
    if (!/^\d{10}$/.test(fixStr)) {
      return "Fixed Phone Number must be exactly a 10-digit number.";
    }
  }

  // 9. Supplier Email
  const emailStr = supplier_email !== undefined && supplier_email !== null ? String(supplier_email).trim() : "";
  if (!emailStr) {
    return "Supplier Email is required.";
  }
  if (!EMAIL_REGEX.test(emailStr)) {
    return "Supplier Email must be a valid email address.";
  }

  // 10. Contact Person Mobile Number
  if (supplier_contact_person_mobile_number !== undefined && supplier_contact_person_mobile_number !== null && String(supplier_contact_person_mobile_number).trim() !== "") {
    const cpMobStr = String(supplier_contact_person_mobile_number).trim();
    if (!/^\d{10}$/.test(cpMobStr)) {
      return "Contact Person Mobile Number must be exactly a 10-digit number.";
    }
  }

  // 11. Contact Person Email
  if (supplier_contact_person_email !== undefined && supplier_contact_person_email !== null && String(supplier_contact_person_email).trim() !== "") {
    const cpEmailStr = String(supplier_contact_person_email).trim();
    if (!EMAIL_REGEX.test(cpEmailStr)) {
      return "Contact Person Email must be a valid email address.";
    }
  }

  // 12. Bank Account Number
  if (supplier_bank_account_number !== undefined && supplier_bank_account_number !== null && String(supplier_bank_account_number).trim() !== "") {
    const bankAcc = String(supplier_bank_account_number).trim();
    if (!/^[a-zA-Z0-9\-]+$/.test(bankAcc)) {
      return "Bank Account Number must contain only alphanumeric characters or dashes.";
    }
  }

  // 13. Credit Limit
  if (supplier_credit_limit !== undefined && supplier_credit_limit !== null && String(supplier_credit_limit).trim() !== "") {
    const strVal = String(supplier_credit_limit);
    if (/[eE]/.test(strVal)) {
      return "Credit Limit cannot contain exponential characters (e/E).";
    }
    const limit = Number(supplier_credit_limit);
    if (isNaN(limit) || limit < 0) {
      return "Credit Limit must be a non-negative number (0 or greater).";
    }
  }

  // 14. Credit Period
  if (supplier_credit_period !== undefined && supplier_credit_period !== null && String(supplier_credit_period).trim() !== "") {
    const strVal = String(supplier_credit_period);
    if (/[eE]/.test(strVal)) {
      return "Credit Period cannot contain exponential characters (e/E).";
    }
    const period = Number(supplier_credit_period);
    if (isNaN(period) || period < 0 || !Number.isInteger(period)) {
      return "Credit Period must be a non-negative integer representing number of days.";
    }
  }

  return null;
}

module.exports = {
  ...baseController,

  async create(req, res) {
    try {
      const valError = await validateSupplierData(req, false);
      if (valError) {
        return res.status(400).json({ ok: false, message: valError });
      }
      return await baseController.create(req, res);
    } catch (err) {
      console.error("Supplier CREATE ERROR:", err);
      return res.status(500).json({ ok: false, message: err?.message || "Internal server error" });
    }
  },

  async update(req, res) {
    try {
      const valError = await validateSupplierData(req, true);
      if (valError) {
        return res.status(400).json({ ok: false, message: valError });
      }
      return await baseController.update(req, res);
    } catch (err) {
      console.error("Supplier UPDATE ERROR:", err);
      return res.status(500).json({ ok: false, message: err?.message || "Internal server error" });
    }
  }
};
