const { v4: uuidv4 } = require("uuid");
const QueryFeature = require('../../../utils/queryFeatures');
//const { applyQueryFeatures } = require("src/utils/queryFeatures");

function makeBaseController(model) {
  return {
    list(req, res) {
      const rows = model.findAll();
      const result = applyQueryFeatures(rows, req.query);
      res.json(result);
    },

    getById(req, res) {
      const id = String(req.params.id);
      const rows = model.findAll();
      const found = rows.find((r) => String(r.id) === id);
      if (!found) return res.status(404).json({ message: "Not found" });
      res.json(found);
    },

    create(req, res) {
      const rows = model.findAll();

      const now = new Date().toISOString();
      const payload = req.body || {};

      // Minimal validation (because your form is dynamic):
      // require at least one meaningful key
      const keys = Object.keys(payload || {});
      if (!keys.length) return res.status(400).json({ message: "Body is required" });

      const newRow = {
        id: uuidv4(),
        ...payload,
        is_active: payload.is_active ?? true,
        created_at: now,
        updated_at: now
      };

      rows.push(newRow);
      model.saveAll(rows);

      res.status(201).json(newRow);
    },

    update(req, res) {
      const id = String(req.params.id);
      const rows = model.findAll();
      const index = rows.findIndex((r) => String(r.id) === id);

      if (index === -1) return res.status(404).json({ message: "Not found" });

      const now = new Date().toISOString();
      const payload = req.body || {};

      rows[index] = {
        ...rows[index],
        ...payload,
        id: rows[index].id, // prevent changing id
        updated_at: now
      };

      model.saveAll(rows);
      res.json(rows[index]);
    },

    remove(req, res) {
      const id = String(req.params.id);
      const rows = model.findAll();
      const index = rows.findIndex((r) => String(r.id) === id);

      if (index === -1) return res.status(404).json({ message: "Not found" });

      // Soft delete (ERP style)
      rows[index] = {
        ...rows[index],
        is_active: false,
        updated_at: new Date().toISOString()
      };

      model.saveAll(rows);
      res.json({ message: "Deactivated", id });
    }
  };
}

module.exports = { makeBaseController };
