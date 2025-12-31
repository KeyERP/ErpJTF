function makeBaseController(model) {
  return {
    async list(req, res) {
      try {
        const rows = await model.findAll();
        res.json({ ok: true, data: rows });
      } catch (err) {
        console.error(err);
        res.status(500).json({ ok: false, message: "Internal server error" });
      }
    },

    async getById(req, res) {
      try {
        const row = await model.findById(req.params.id);
        if (!row) return res.status(404).json({ ok: false, message: "Not found" });
        res.json({ ok: true, data: row });
      } catch (err) {
        console.error(err);
        res.status(500).json({ ok: false, message: "Internal server error" });
      }
    },

    async create(req, res) {
      try {
        if (!req.body || !Object.keys(req.body).length) {
          return res.status(400).json({ ok: false, message: "Body is required" });
        }

        const result = await model.create(req.body);
        const created = await model.findById(result.insertId);

        res.status(201).json({ ok: true, data: created });
      } catch (err) {
        console.error(err);
        res.status(500).json({ ok: false, message: "Internal server error" });
      }
    },

    async update(req, res) {
      try {
        await model.update(req.params.id, req.body);
        const updated = await model.findById(req.params.id);
        res.json({ ok: true, data: updated });
      } catch (err) {
        console.error(err);
        res.status(500).json({ ok: false, message: "Internal server error" });
      }
    },

    async remove(req, res) {
      try {
        await model.softDelete(req.params.id);
        res.json({ ok: true, message: "Deactivated" });
      } catch (err) {
        console.error(err);
        res.status(500).json({ ok: false, message: "Internal server error" });
      }
    }
  };
}

module.exports = { makeBaseController };
