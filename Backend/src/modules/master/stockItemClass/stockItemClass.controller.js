const { makeBaseController, getUserDisplayName } = require("../_shared/base.controller");
const model = require("./stockItemClass.model");
const groupModel = require("../stockItemGroup/stockItemGroup.model");
const baseController = makeBaseController(model);

const ALPHANUMERIC_REGEX = /^[a-zA-Z0-9]+$/;

module.exports = {
  ...baseController,

  async list(req, res) {
    try {
      const { group_code, group_id } = req.query;
      let items = await model.findAll();

      if (group_code) {
        items = items.filter((i) => String(i.group_code).toUpperCase() === String(group_code).toUpperCase());
      } else if (group_id) {
        items = items.filter((i) => String(i.group_id) === String(group_id));
      }

      items.sort((a, b) => {
        const grpCompare = String(a.group_code || "").localeCompare(String(b.group_code || ""));
        if (grpCompare !== 0) return grpCompare;
        return String(a.class_code || "").localeCompare(String(b.class_code || ""));
      });

      return res.json({ ok: true, data: items });
    } catch (err) {
      console.error("STOCK ITEM CLASS LIST ERROR:", err);
      return res.status(500).json({ ok: false, message: err?.message || "Failed to list classes" });
    }
  },

  async create(req, res) {
    try {
      const groupCode = req.body?.group_code ? String(req.body.group_code).trim().toUpperCase() : "";
      const classCode = req.body?.class_code ? String(req.body.class_code).trim().toUpperCase() : "";
      const className = req.body?.class_name ? String(req.body.class_name).trim() : "";

      if (!groupCode) {
        return res.status(400).json({ ok: false, message: "Group code (GG) is required." });
      }

      if (!classCode) {
        return res.status(400).json({ ok: false, message: "Class code (CC) is required." });
      }

      if (!ALPHANUMERIC_REGEX.test(classCode)) {
        return res.status(400).json({ ok: false, message: "Class code must contain only alphanumeric characters." });
      }

      if (!className) {
        return res.status(400).json({ ok: false, message: "Class name is required." });
      }

      // Check if parent group exists
      const allGroups = await groupModel.findAll();
      const parentGroup = allGroups.find(
        (g) => String(g.group_code).toUpperCase() === groupCode || String(g.id) === String(req.body.group_id)
      );

      if (parentGroup && !req.body.group_id) {
        req.body.group_id = parentGroup.id;
      }

      // Check unique (group_code, class_code)
      const existing = await model.findAll();
      const duplicate = existing.find(
        (c) =>
          String(c.group_code).toUpperCase() === groupCode &&
          String(c.class_code).toUpperCase() === classCode
      );

      if (duplicate) {
        return res.status(400).json({
          ok: false,
          message: `Class code '${classCode}' already exists under Group '${groupCode}'.`
        });
      }

      const userName = getUserDisplayName(req);
      req.body.group_code = groupCode;
      req.body.class_code = classCode;
      req.body.class_name = className;
      req.body.created_by = userName;
      req.body.updated_by = userName;

      const created = await model.create(req.body);
      return res.status(201).json({ ok: true, data: created });
    } catch (err) {
      console.error("STOCK ITEM CLASS CREATE ERROR:", err);
      return res.status(500).json({ ok: false, message: err?.message || "Failed to create class" });
    }
  },

  async update(req, res) {
    try {
      const { id } = req.params;
      const classCode = req.body?.class_code ? String(req.body.class_code).trim().toUpperCase() : undefined;
      const groupCode = req.body?.group_code ? String(req.body.group_code).trim().toUpperCase() : undefined;
      const className = req.body?.class_name ? String(req.body.class_name).trim() : undefined;

      const existingClass = await model.findById(id);
      if (!existingClass) {
        return res.status(404).json({ ok: false, message: "Class not found." });
      }

      const effectiveGroupCode = groupCode || existingClass.group_code;

      if (classCode !== undefined) {
        if (!classCode) {
          return res.status(400).json({ ok: false, message: "Class code cannot be empty." });
        }
        if (!ALPHANUMERIC_REGEX.test(classCode)) {
          return res.status(400).json({ ok: false, message: "Class code must contain only alphanumeric characters." });
        }

        const all = await model.findAll();
        const duplicate = all.find(
          (c) =>
            String(c.id) !== String(id) &&
            String(c.group_code).toUpperCase() === String(effectiveGroupCode).toUpperCase() &&
            String(c.class_code).toUpperCase() === classCode
        );

        if (duplicate) {
          return res.status(400).json({
            ok: false,
            message: `Class code '${classCode}' already exists under Group '${effectiveGroupCode}'.`
          });
        }
        req.body.class_code = classCode;
      }

      if (className !== undefined && !className) {
        return res.status(400).json({ ok: false, message: "Class name cannot be empty." });
      }

      req.body.updated_by = getUserDisplayName(req);
      const updated = await model.update(id, req.body);
      return res.json({ ok: true, data: updated });
    } catch (err) {
      console.error("STOCK ITEM CLASS UPDATE ERROR:", err);
      return res.status(500).json({ ok: false, message: err?.message || "Failed to update class" });
    }
  }
};
