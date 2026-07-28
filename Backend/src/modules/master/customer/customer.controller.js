const { makeBaseController } = require("../_shared/base.controller");
const model = require("./customer.model");
const baseController = makeBaseController(model);

function validateCustomerData(data) {
  const {
    customer_name,
    customer_mobile_number,
    customer_fixed_phone_number,
    customer_credit_limit,
    customer_credit_period
  } = data || {};

  // 1. Customer Name blank space validation
  const name = customer_name ? String(customer_name).trim() : "";
  if (!name) {
    return "Customer Name is required and cannot be blank spaces.";
  }

  // 2. Mobile Number validation
  if (customer_mobile_number !== undefined && customer_mobile_number !== null && customer_mobile_number !== "") {
    const mobStr = String(customer_mobile_number).trim();
    if (!/^\d{10}$/.test(mobStr)) {
      return "Mobile Number must contain exactly 10 numeric digits (no alphabets or special characters).";
    }
  }

  // 3. Fixed Phone Number validation
  if (customer_fixed_phone_number !== undefined && customer_fixed_phone_number !== null && customer_fixed_phone_number !== "") {
    const fixStr = String(customer_fixed_phone_number).trim();
    if (!/^\d{10}$/.test(fixStr)) {
      return "Fixed Phone Number must contain exactly 10 numeric digits (no alphabets or special characters).";
    }
  }

  // 4. Credit Limit validation
  if (customer_credit_limit !== undefined && customer_credit_limit !== null && customer_credit_limit !== "") {
    const strVal = String(customer_credit_limit);
    const limitNum = Number(customer_credit_limit);
    if (/[eE]/.test(strVal) || isNaN(limitNum) || limitNum < 0) {
      return "Credit Limit must be a non-negative number (0 or greater) without exponential characters (e/E).";
    }
  }

  // 5. Credit Period validation
  if (customer_credit_period !== undefined && customer_credit_period !== null && customer_credit_period !== "") {
    const strVal = String(customer_credit_period);
    const periodNum = Number(customer_credit_period);
    if (/[eE]/.test(strVal) || isNaN(periodNum) || periodNum < 0) {
      return "Credit Period must be a non-negative number of days (0 or greater).";
    }
  }

  return null;
}

module.exports = {
  ...baseController,

  async create(req, res) {
    try {
      const valError = validateCustomerData(req.body);
      if (valError) {
        return res.status(400).json({ ok: false, message: valError });
      }
      return await baseController.create(req, res);
    } catch (err) {
      console.error("Customer CREATE ERROR:", err);
      return res.status(500).json({ ok: false, message: err?.message || "Internal server error" });
    }
  },

  async update(req, res) {
    try {
      const valError = validateCustomerData(req.body);
      if (valError) {
        return res.status(400).json({ ok: false, message: valError });
      }
      return await baseController.update(req, res);
    } catch (err) {
      console.error("Customer UPDATE ERROR:", err);
      return res.status(500).json({ ok: false, message: err?.message || "Internal server error" });
    }
  }
};
