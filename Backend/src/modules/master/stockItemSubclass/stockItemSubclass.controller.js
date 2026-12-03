const { makeBaseController, getUserDisplayName } = require("../_shared/base.controller");
const model = require("./stockItemSubclass.model");
const classModel = require("../stockItemClass/stockItemClass.model");
const baseController = makeBaseController(model);

const ALPHANUMERIC_REGEX = /^[a-zA-Z0-9]+$/;

module.exports = {
  ...baseController,

  async list(req, res) {
    try {
      const { group_code, class_code, class_id } = req.query;
      let items = await model.findAll();

      if (group_code) {
        items = items.filter((i) => String(i.group_code).toUpperCase() === String(group_code).toUpperCase());
      }
      if (class_code) {
        items = items.filter((i) => String(i.class_code).toUpperCase() === String(class_code).toUpperCase());
      }
      if (class_id) {
        items = items.filter((i) => String(i.class_id) === String(class_id));
      }

      items.sort((a, b) => {
        const grpCompare = String(a.group_code || "").localeCompare(String(b.group_code || ""));
        if (grpCompare !== 0) return grpCompare;
        const clsCompare = String(a.class_code || "").localeCompare(String(b.class_code || ""));
        if (clsCompare !== 0) return clsCompare;
        return String(a.subclass_code || "").localeCompare(String(b.subclass_code || ""));
      });

      return res.json({ ok: true, data: items });
    } catch (err) {
      console.error("STOCK ITEM SUBCLASS LIST ERROR:", err);
      return res.status(500).json({ ok: false, message: err?.message || "Failed to list subclasses" });
    }
  },

  async create(req, res) {
    try {
      const groupCode = req.body?.group_code ? String(req.body.group_code).trim().toUpperCase() : "";
      const classCode = req.body?.class_code ? String(req.body.class_code).trim().toUpperCase() : "";
      const subClassCode = req.body?.subclass_code ? String(req.body.subclass_code).trim().toUpperCase() : "";
      const subClassName = req.body?.subclass_name ? String(req.body.subclass_name).trim() : "";

      if (!groupCode) {
        return res.status(400).json({ ok: false, message: "Group code (GG) is required." });
      }

      if (!classCode) {
        return res.status(400).json({ ok: false, message: "Class code (CC) is required." });
      }

      if (!subClassCode) {
        return res.status(400).json({ ok: false, message: "Subclass code (SS) is required." });
      }

      if (!ALPHANUMERIC_REGEX.test(subClassCode)) {
        return res.status(400).json({ ok: false, message: "Subclass code must contain only alphanumeric characters." });
      }

      if (!subClassName) {
        return res.status(400).json({ ok: false, message: "Subclass name is required." });
      }

      // Find parent class id if possible
      const allClasses = await classModel.findAll();
      const parentClass = allClasses.find(
        (c) =>
          String(c.group_code).toUpperCase() === groupCode &&
          String(c.class_code).toUpperCase() === classCode
      );

      if (parentClass && !req.body.class_id) {
        req.body.class_id = parentClass.id;
      }

      // Check unique (group_code, class_code, subclass_code)
      const existing = await model.findAll();
      const duplicate = existing.find(
        (s) =>
          String(s.group_code).toUpperCase() === groupCode &&
          String(s.class_code).toUpperCase() === classCode &&
          String(s.subclass_code).toUpperCase() === subClassCode
      );

      if (duplicate) {
        return res.status(400).json({
          ok: false,
          message: `Subclass code '${subClassCode}' already exists under Group '${groupCode}' and Class '${classCode}'.`
        });
      }

      const userName = getUserDisplayName(req);
      req.body.group_code = groupCode;
      req.body.class_code = classCode;
      req.body.subclass_code = subClassCode;
      req.body.subclass_name = subClassName;
      req.body.created_by = userName;
      req.body.updated_by = userName;

      const created = await model.create(req.body);
      return res.status(201).json({ ok: true, data: created });
    } catch (err) {
      console.error("STOCK ITEM SUBCLASS CREATE ERROR:", err);
      return res.status(500).json({ ok: false, message: err?.message || "Failed to create subclass" });
    }
  },

  async update(req, res) {
    try {
      const { id } = req.params;
      const subClassCode = req.body?.subclass_code ? String(req.body.subclass_code).trim().toUpperCase() : undefined;
      const subClassName = req.body?.subclass_name ? String(req.body.subclass_name).trim() : undefined;
      const groupCode = req.body?.group_code ? String(req.body.group_code).trim().toUpperCase() : undefined;
      const classCode = req.body?.class_code ? String(req.body.class_code).trim().toUpperCase() : undefined;

      const existingSub = await model.findById(id);
      if (!existingSub) {
        return res.status(404).json({ ok: false, message: "Subclass not found." });
      }

      const effGroup = groupCode || existingSub.group_code;
      const effClass = classCode || existingSub.class_code;

      if (subClassCode !== undefined) {
        if (!subClassCode) {
          return res.status(400).json({ ok: false, message: "Subclass code cannot be empty." });
        }
        if (!ALPHANUMERIC_REGEX.test(subClassCode)) {
          return res.status(400).json({ ok: false, message: "Subclass code must contain only alphanumeric characters." });
        }

        const all = await model.findAll();
        const duplicate = all.find(
          (s) =>
            String(s.id) !== String(id) &&
            String(s.group_code).toUpperCase() === String(effGroup).toUpperCase() &&
            String(s.class_code).toUpperCase() === String(effClass).toUpperCase() &&
            String(s.subclass_code).toUpperCase() === subClassCode
        );

        if (duplicate) {
          return res.status(400).json({
            ok: false,
            message: `Subclass code '${subClassCode}' already exists under Group '${effGroup}' and Class '${effClass}'.`
          });
        }
        req.body.subclass_code = subClassCode;
      }

      if (subClassName !== undefined && !subClassName) {
        return res.status(400).json({ ok: false, message: "Subclass name cannot be empty." });
      }

      req.body.updated_by = getUserDisplayName(req);
      const updated = await model.update(id, req.body);
      return res.json({ ok: true, data: updated });
    } catch (err) {
      console.error("STOCK ITEM SUBCLASS UPDATE ERROR:", err);
      return res.status(500).json({ ok: false, message: err?.message || "Failed to update subclass" });
    }
  }
};
