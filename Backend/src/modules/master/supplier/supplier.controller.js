const { makeBaseController } = require("../_shared/base.controller");
const model = require("./supplier.model");
const baseController = makeBaseController(model);

const BIZ_REG_REGEX = /^[A-Z]{2}\d{8}$/;

function validateSupplierData(data) {
  const {
    supplier_name,
    business_registration_number,
    supplier_mobile_number,
    supplier_fixedphone_number,
    supplier_contact_person_mobile_number,
    tin_number
  } = data || {};

  // 1. Supplier Name validation
  const name = supplier_name ? String(supplier_name).trim() : "";
  if (!name) {
    return "Supplier Name is required and cannot be blank spaces.";
  }

  // 2. Business Registration Number validation (e.g. PV00299370)
  const bizReg = business_registration_number ? String(business_registration_number).trim() : "";
  if (!bizReg) {
    return "Business Registration Number is required.";
  }
  if (!BIZ_REG_REGEX.test(bizReg)) {
    return "Business Registration Number must consist of 2 uppercase letters followed by 8 numbers (e.g. PV00299370).";
  }

  // 3. TIN Number validation
  if (tin_number !== undefined && tin_number !== null && tin_number !== "") {
    const tinStr = String(tin_number).trim();
    if (!/^\d+$/.test(tinStr)) {
      return "TIN Number must contain only numeric digits.";
    }
  }

  // 4. Mobile Number validation
  if (supplier_mobile_number !== undefined && supplier_mobile_number !== null && supplier_mobile_number !== "") {
    const mobStr = String(supplier_mobile_number).trim();
    if (!/^\d{10}$/.test(mobStr)) {
      return "Mobile Number must contain exactly 10 numeric digits.";
    }
  }

  // 5. Fixed Phone Number validation
  if (supplier_fixedphone_number !== undefined && supplier_fixedphone_number !== null && supplier_fixedphone_number !== "") {
    const fixStr = String(supplier_fixedphone_number).trim();
    if (!/^\d{10}$/.test(fixStr)) {
      return "Fixed Phone Number must contain exactly 10 numeric digits.";
    }
  }

  // 6. Contact Person Mobile Number validation
  if (supplier_contact_person_mobile_number !== undefined && supplier_contact_person_mobile_number !== null && supplier_contact_person_mobile_number !== "") {
    const cpMobStr = String(supplier_contact_person_mobile_number).trim();
    if (!/^\d{10}$/.test(cpMobStr)) {
      return "Contact Person Mobile Number must contain exactly 10 numeric digits.";
    }
  }

  return null;
}

module.exports = {
  ...baseController,

  async create(req, res) {
    try {
      const valError = validateSupplierData(req.body);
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
      const valError = validateSupplierData(req.body);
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
