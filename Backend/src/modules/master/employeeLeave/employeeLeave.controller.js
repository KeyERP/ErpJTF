const { makeBaseController } = require("../_shared/base.controller");
const model = require("./employeeLeave.model");

const base = makeBaseController(model);

module.exports = {
  ...base,

  async findByEmployee(req, res) {
    try {
      const rows = await model.findWhere({ employee_id: req.params.employeeId });
      res.json({ ok: true, data: rows });
    } catch (err) {
      console.error("findByEmployee ERROR:", err);
      res.status(500).json({ ok: false, message: err?.message || "Internal server error" });
    }
  }
};
