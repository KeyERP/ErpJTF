const { makeBaseController } = require("../_shared/base.controller");
const model = require("./plantRegistration.model");
const baseController = makeBaseController(model);

const ALPHANUMERIC_REGEX = /^[a-zA-Z0-9\s\-_.#/]+$/;
const MEASUREMENT_REGEX = /^[a-zA-Z0-9\s\-_.#/xX*]+$/;

function validatePlantData(data, isEdit = false) {
  const { plant_number, capacity, maintenance_period, size, weight } = data || {};

  if (!isEdit || plant_number !== undefined) {
    if (!plant_number || String(plant_number).trim() === "") {
      return "Plant number is required and cannot be blank spaces.";
    }
  }

  if (capacity !== undefined && capacity !== null && String(capacity).trim() !== "") {
    const val = String(capacity).trim();
    if (!ALPHANUMERIC_REGEX.test(val)) {
      return "Capacity must be a positive value containing only numbers, spaces, and alphabetic characters.";
    }
  }

  if (maintenance_period !== undefined && maintenance_period !== null && String(maintenance_period).trim() !== "") {
    const val = String(maintenance_period).trim();
    if (!ALPHANUMERIC_REGEX.test(val)) {
      return "Maintenance period must be a positive value containing only numbers, spaces, and alphabetic characters.";
    }
  }

  if (size !== undefined && size !== null && String(size).trim() !== "") {
    const val = String(size).trim();
    if (!MEASUREMENT_REGEX.test(val)) {
      return "Size must be a positive value containing only numbers, decimals, spaces, and alphabetic characters.";
    }
  }

  if (weight !== undefined && weight !== null && String(weight).trim() !== "") {
    const val = String(weight).trim();
    if (!MEASUREMENT_REGEX.test(val)) {
      return "Weight must be a positive value containing only numbers, decimals, spaces, and alphabetic characters.";
    }
  }

  return null;
}

async function checkDuplicates(data, currentId = null) {
  const allPlants = await model.findAll();
  const uniqueFields = [
    { field: "plant_number", label: "Plant number" },
    { field: "plant_serial_number", label: "Serial number" },
    { field: "asset_code", label: "Asset code" },
    { field: "tag_number", label: "Tag number" },
  ];

  for (const { field, label } of uniqueFields) {
    const val = data[field];
    if (val !== undefined && val !== null && String(val).trim() !== "") {
      const strVal = String(val).trim().toLowerCase();
      const isDuplicate = allPlants.some((item) => {
        if (currentId && String(item.id) === String(currentId)) return false;
        const itemVal = item[field];
        return itemVal !== undefined && itemVal !== null && String(itemVal).trim().toLowerCase() === strVal;
      });

      if (isDuplicate) {
        return `${label} already exists. Duplicate values are not allowed.`;
      }
    }
  }

  return null;
}

module.exports = {
  ...baseController,

  async create(req, res) {
    try {
      if (req.body && req.body.plant_number) {
        req.body.plant_number = String(req.body.plant_number).trim();
      }

      const valErr = validatePlantData(req.body, false);
      if (valErr) {
        return res.status(400).json({ ok: false, message: valErr });
      }

      const dupErr = await checkDuplicates(req.body, null);
      if (dupErr) {
        return res.status(400).json({ ok: false, message: dupErr });
      }

      return await baseController.create(req, res);
    } catch (err) {
      console.error("Plant CREATE ERROR:", err);
      return res.status(500).json({ ok: false, message: err?.message || "Internal server error" });
    }
  },

  async update(req, res) {
    try {
      const { id } = req.params;

      if (req.body && req.body.plant_number !== undefined) {
        req.body.plant_number = String(req.body.plant_number).trim();
      }

      const valErr = validatePlantData(req.body, true);
      if (valErr) {
        return res.status(400).json({ ok: false, message: valErr });
      }

      const dupErr = await checkDuplicates(req.body, id);
      if (dupErr) {
        return res.status(400).json({ ok: false, message: dupErr });
      }

      return await baseController.update(req, res);
    } catch (err) {
      console.error("Plant UPDATE ERROR:", err);
      return res.status(500).json({ ok: false, message: err?.message || "Internal server error" });
    }
  },
};
