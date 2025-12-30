const { v4: uuidv4 } = require("uuid");

function makeBaseController(model) {
  return {
    // GET / -> list all rows
    async list(req, res) {
      try {
        const rows = await model.findAll();
        res.json(rows);
      } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Internal server error" });
      }
    },

    // GET /:id -> get a row by ID
    async getById(req, res) {
      try {
        const id = String(req.params.id);
        const rows = await model.findAll();
        const found = rows.find(r => String(r.id) === id);

        if (!found) return res.status(404).json({ message: "Not found" });
        res.json(found);
      } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Internal server error" });
      }
    },

    // POST / -> create a new row
    async create(req, res) {
      try {
        const rows = await model.findAll();
        const payload = req.body || {};
        const keys = Object.keys(payload);

        if (!keys.length) return res.status(400).json({ message: "Body is required" });

        const now = new Date().toISOString();
        const newRow = {
          id: uuidv4(),
          ...payload,
          is_active: payload.is_active ?? true,
          created_at: now,
          updated_at: now
        };

        rows.push(newRow);
        await model.saveAll(rows);

        res.status(201).json(newRow);
      } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Internal server error" });
      }
    },

    // PUT /:id -> update a row
    async update(req, res) {
      try {
        const id = String(req.params.id);
        const rows = await model.findAll();
        const index = rows.findIndex(r => String(r.id) === id);

        if (index === -1) return res.status(404).json({ message: "Not found" });

        const payload = req.body || {};
        rows[index] = {
          ...rows[index],
          ...payload,
          id: rows[index].id, // prevent changing id
          updated_at: new Date().toISOString()
        };

        await model.saveAll(rows);
        res.json(rows[index]);
      } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Internal server error" });
      }
    },

    // DELETE /:id -> soft delete a row
    async remove(req, res) {
      try {
        const id = String(req.params.id);
        const rows = await model.findAll();
        const index = rows.findIndex(r => String(r.id) === id);

        if (index === -1) return res.status(404).json({ message: "Not found" });

        rows[index] = {
          ...rows[index],
          is_active: false,
          updated_at: new Date().toISOString()
        };

        await model.saveAll(rows);
        res.json({ message: "Deactivated", id });
      } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Internal server error" });
      }
    }
  };
}

module.exports = { makeBaseController };
