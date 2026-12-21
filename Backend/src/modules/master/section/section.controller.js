const { makeBaseController, getUserDisplayName } = require("../_shared/base.controller");
const model = require("./section.model");
const baseController = makeBaseController(model);

const alphaNumericRegex = /^[a-zA-Z0-9\s\-_]+$/;

async function validateSectionData(body, currentId = null) {
  const secNum = String(body.section_number || '').trim();
  const secName = String(body.section_name || '').trim();
  const deptNum = String(body.department_number || '').trim();

  if (!secNum) {
    throw new Error("Section Number is required.");
  }
  if (!alphaNumericRegex.test(secNum)) {
    throw new Error("Section Number must be alphanumeric (letters, numbers, spaces, hyphens, underscores only).");
  }

  if (!secName) {
    throw new Error("Section Name is required.");
  }
  if (!alphaNumericRegex.test(secName)) {
    throw new Error("Section Name must be alphanumeric (letters, numbers, spaces, hyphens, underscores only).");
  }

  if (deptNum && !alphaNumericRegex.test(deptNum)) {
    throw new Error("Department Number must be alphanumeric.");
  }

  // Check section_number uniqueness in DB
  const allSections = await model.findAll();
  const duplicate = allSections.find(
    s => String(s.section_number || '').trim().toLowerCase() === secNum.toLowerCase() &&
         String(s.id || '') !== String(currentId || '')
  );

  if (duplicate) {
    throw new Error(`Section Number '${secNum}' already exists. Section numbers must be unique.`);
  }
}

module.exports = {
  ...baseController,

  async create(req, res) {
    try {
      if (!req.body || !Object.keys(req.body).length) {
        return res.status(400).json({ ok: false, message: "Body is required" });
      }

      await validateSectionData(req.body);

      const userName = getUserDisplayName(req);
      req.body.created_by = userName;
      req.body.updated_by = userName;

      const created = await model.create(req.body);
      res.status(201).json({ ok: true, data: created });
    } catch (err) {
      console.error("SECTION CREATE ERROR:", err);
      res.status(400).json({
        ok: false,
        message: err?.message || "Failed to create section",
      });
    }
  },

  async update(req, res) {
    try {
      if (!req.body || !Object.keys(req.body).length) {
        return res.status(400).json({ ok: false, message: "Body is required" });
      }

      await validateSectionData(req.body, req.params.id);

      req.body.updated_by = getUserDisplayName(req);

      const updated = await model.update(req.params.id, req.body);
      res.json({ ok: true, data: updated });
    } catch (err) {
      console.error("SECTION UPDATE ERROR:", err);
      res.status(400).json({
        ok: false,
        message: err?.message || "Failed to update section",
      });
    }
  }
};
