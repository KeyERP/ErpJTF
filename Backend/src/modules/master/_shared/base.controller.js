function getUserDisplayName(req) {
  if (!req || !req.user) return 'Admin User';
  const u = req.user;
  const name = u.name || u.fullname || u.employee_name || u.username || u.email;
  if (name && String(name).trim()) return String(name).trim();
  return 'Admin User';
}

function makeBaseController(model) {
  return {
    async list(req, res) {
      try {
        const rows = await model.findAll();
        res.json({ ok: true, data: rows });
      } catch (err) {
        console.error("LIST ERROR DETAILS:", err);
        res.status(500).json({
          ok: false,
          message: err?.message || "Internal server error",
          code: err?.code,
          stack: err?.stack // Temporarily include stack for debugging
        });
      }
    },

    async getById(req, res) {
      try {
        const row = await model.findById(req.params.id);
        if (!row) return res.status(404).json({ ok: false, message: "Not found" });
        res.json({ ok: true, data: row });
      } catch (err) {
        console.error("GETBYID ERROR:", err);
        res.status(500).json({
          ok: false,
          message: err?.message || "Internal server error",
          code: err?.code,
        });
      }
    },

    async create(req, res) {
      try {
        if (!req.body || !Object.keys(req.body).length) {
          return res.status(400).json({ ok: false, message: "Body is required" });
        }

        // Add Audit info with system user ID or name
        const userId = req.user?.id || req.user?.user_id;
        const userName = getUserDisplayName(req);
        const auditUser = userId !== undefined && userId !== null ? userId : userName;

        req.body.created_by = auditUser;
        req.body.updated_by = auditUser;
        if (!req.body.verified_by) {
          req.body.verified_by = auditUser;
        }
        if (!req.body.approved_by) {
          req.body.approved_by = auditUser;
        }

        const created = await model.create(req.body);
        res.status(201).json({ ok: true, data: created });
      } catch (err) {
        console.error("CREATE ERROR:", err);
        res.status(500).json({
          ok: false,
          message: err?.message || "Internal server error",
          code: err?.code,
        });
      }
    },

    async update(req, res) {
      try {
        if (!req.body || !Object.keys(req.body).length) {
          return res.status(400).json({ ok: false, message: "Body is required" });
        }

        // Add Audit info with system user ID or name
        const userId = req.user?.id || req.user?.user_id;
        const userName = getUserDisplayName(req);
        const auditUser = userId !== undefined && userId !== null ? userId : userName;

        req.body.updated_by = auditUser;
        if (!req.body.verified_by) {
          req.body.verified_by = auditUser;
        }
        if (!req.body.approved_by) {
          req.body.approved_by = auditUser;
        }

        const updated = await model.update(req.params.id, req.body);
        if (!updated) return res.status(404).json({ ok: false, message: "Not found" });

        res.json({ ok: true, data: updated });
      } catch (err) {
        console.error("UPDATE ERROR:", err);
        res.status(500).json({
          ok: false,
          message: err?.message || "Internal server error",
          code: err?.code,
        });
      }
    },

    async remove(req, res) {
      try {
        // Pass user ID/name for soft delete audit
        const userId = req.user?.id || req.user?.user_id;
        const userName = getUserDisplayName(req);
        const auditUser = userId !== undefined && userId !== null ? userId : userName;

        await model.softDelete(req.params.id, auditUser);
        res.json({ ok: true, message: "Deactivated" });
      } catch (err) {
        console.error("REMOVE ERROR:", err);
        res.status(500).json({
          ok: false,
          message: err?.message || "Internal server error",
          code: err?.code,
        });
      }
    },
  };
}

module.exports = { makeBaseController, getUserDisplayName };
