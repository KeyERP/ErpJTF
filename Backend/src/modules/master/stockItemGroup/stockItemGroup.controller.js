const { makeBaseController, getUserDisplayName } = require("../_shared/base.controller");
const model = require("./stockItemGroup.model");
const db = require("../../../config/db");
const baseController = makeBaseController(model);

const ALPHANUMERIC_REGEX = /^[a-zA-Z0-9]+$/;

module.exports = {
  ...baseController,

  async list(req, res) {
    try {
      const items = await model.findAll();
      // Sort numerically or alphanumerically by group_code
      items.sort((a, b) => {
        const numA = parseInt(a.group_code, 10);
        const numB = parseInt(b.group_code, 10);
        if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
        return String(a.group_code || "").localeCompare(String(b.group_code || ""));
      });
      return res.json({ ok: true, data: items });
    } catch (err) {
      console.error("STOCK ITEM GROUP LIST ERROR:", err);
      return res.status(500).json({ ok: false, message: err?.message || "Failed to list groups" });
    }
  },

  async tree(req, res) {
    try {
      const [groups] = await db.query(
        `SELECT * FROM stock_item_groups WHERE deleted_at IS NULL AND is_active = 1 ORDER BY group_code ASC`
      );
      const [classes] = await db.query(
        `SELECT * FROM stock_item_classes WHERE deleted_at IS NULL AND is_active = 1 ORDER BY class_code ASC`
      );
      const [subclasses] = await db.query(
        `SELECT * FROM stock_item_subclasses WHERE deleted_at IS NULL AND is_active = 1 ORDER BY subclass_code ASC`
      );

      // Build hierarchy
      const tree = groups.map((g) => {
        const groupClasses = classes
          .filter((c) => String(c.group_code) === String(g.group_code) || (c.group_id && Number(c.group_id) === Number(g.id)))
          .map((c) => {
            const classSubclasses = subclasses.filter(
              (s) =>
                (String(s.group_code) === String(g.group_code) && String(s.class_code) === String(c.class_code)) ||
                (s.class_id && Number(s.class_id) === Number(c.id))
            );
            return {
              ...c,
              subclasses: classSubclasses,
              subclasses_count: classSubclasses.length,
            };
          });

        return {
          ...g,
          classes: groupClasses,
          classes_count: groupClasses.length,
        };
      });

      return res.json({ ok: true, data: tree });
    } catch (err) {
      console.error("STOCK ITEM GROUP TREE ERROR:", err);
      return res.status(500).json({ ok: false, message: err?.message || "Failed to fetch classification tree" });
    }
  },

  async create(req, res) {
    try {
      const groupCode = req.body?.group_code ? String(req.body.group_code).trim().toUpperCase() : "";
      const groupName = req.body?.group_name ? String(req.body.group_name).trim() : "";

      if (!groupCode) {
        return res.status(400).json({ ok: false, message: "Group code (GG) is required." });
      }

      if (!ALPHANUMERIC_REGEX.test(groupCode)) {
        return res.status(400).json({ ok: false, message: "Group code must contain only alphanumeric characters." });
      }

      if (!groupName) {
        return res.status(400).json({ ok: false, message: "Group name is required." });
      }

      // Uniqueness check
      const existing = await model.findAll();
      const duplicate = existing.find(
        (g) => String(g.group_code).toUpperCase() === groupCode
      );

      if (duplicate) {
        return res.status(400).json({ ok: false, message: `Group code '${groupCode}' already exists.` });
      }

      const userName = getUserDisplayName(req);
      req.body.group_code = groupCode;
      req.body.group_name = groupName;
      req.body.created_by = userName;
      req.body.updated_by = userName;

      const created = await model.create(req.body);
      return res.status(201).json({ ok: true, data: created });
    } catch (err) {
      console.error("STOCK ITEM GROUP CREATE ERROR:", err);
      return res.status(500).json({ ok: false, message: err?.message || "Failed to create group" });
    }
  },

  async update(req, res) {
    try {
      const { id } = req.params;
      const groupCode = req.body?.group_code ? String(req.body.group_code).trim().toUpperCase() : undefined;
      const groupName = req.body?.group_name ? String(req.body.group_name).trim() : undefined;

      if (groupCode !== undefined) {
        if (!groupCode) {
          return res.status(400).json({ ok: false, message: "Group code cannot be empty." });
        }
        if (!ALPHANUMERIC_REGEX.test(groupCode)) {
          return res.status(400).json({ ok: false, message: "Group code must contain only alphanumeric characters." });
        }

        const existing = await model.findAll();
        const duplicate = existing.find(
          (g) => String(g.id) !== String(id) && String(g.group_code).toUpperCase() === groupCode
        );

        if (duplicate) {
          return res.status(400).json({ ok: false, message: `Group code '${groupCode}' already exists.` });
        }
        req.body.group_code = groupCode;
      }

      if (groupName !== undefined && !groupName) {
        return res.status(400).json({ ok: false, message: "Group name cannot be empty." });
      }

      req.body.updated_by = getUserDisplayName(req);
      const updated = await model.update(id, req.body);
      return res.json({ ok: true, data: updated });
    } catch (err) {
      console.error("STOCK ITEM GROUP UPDATE ERROR:", err);
      return res.status(500).json({ ok: false, message: err?.message || "Failed to update group" });
    }
  }
};
