const { makeBaseController } = require("../../master/_shared/base.controller");
const model = require("./attendance.model");

const baseController = makeBaseController(model);

module.exports = {
    ...baseController,

    async logAttendance(req, res) {
        try {
            const { employee_id, date, check_in_time, check_out_time, status } = req.body;
            if (!employee_id || !date) {
                return res.status(400).json({ ok: false, message: "employee_id and date are required" });
            }

            // Check if already exists for this date
            const existing = await model.findByEmployeeAndDate(employee_id, date);

            let total_hours = 0;
            const inTime = check_in_time ? new Date(check_in_time) : (existing && existing.check_in_time ? new Date(existing.check_in_time) : null);
            const outTime = check_out_time ? new Date(check_out_time) : (existing && existing.check_out_time ? new Date(existing.check_out_time) : null);

            if (inTime && outTime && outTime > inTime) {
                total_hours = ((outTime - inTime) / (1000 * 60 * 60)).toFixed(2);
            }

            const payload = {
                employee_id,
                date,
                check_in_time: inTime ? inTime.toISOString().slice(0, 19).replace('T', ' ') : null,
                check_out_time: outTime ? outTime.toISOString().slice(0, 19).replace('T', ' ') : null,
                total_hours,
                status: status || (existing ? existing.status : 'Present')
            };

            if (req.user && req.user.id) payload.updated_by = req.user.id;

            let result;
            if (existing) {
                result = await model.update(existing.id, payload);
            } else {
                if (req.user && req.user.id) payload.created_by = req.user.id;
                result = await model.create(payload);
            }

            res.json({ ok: true, data: result });
        } catch (err) {
            console.error("LOG ATTENDANCE ERROR:", err);
            res.status(500).json({ ok: false, message: err?.message || "Internal server error" });
        }
    },

    async getAttendanceByEmployee(req, res) {
        try {
            const { employeeId } = req.params;
            const rows = await model.findAll({ employee_id: employeeId });
            res.json({ ok: true, data: rows });
        } catch (err) {
            console.error("GET ATTENDANCE BY EMPLOYEE ERROR:", err);
            res.status(500).json({ ok: false, message: err?.message || "Internal server error" });
        }
    }
};
