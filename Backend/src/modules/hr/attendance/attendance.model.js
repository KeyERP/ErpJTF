const BaseModel = require("../../master/_shared/base.model");
const db = require("../../../config/db");

const attendanceModel = new BaseModel("attendance_log", {
    table: "attendance_logs",
});

attendanceModel.findByEmployeeAndDate = async (employeeId, date) => {
    const [rows] = await db.query(
        `SELECT * FROM attendance_logs WHERE employee_id = ? AND date = ? AND is_active = 1`,
        [employeeId, date]
    );
    return rows[0];
};

module.exports = attendanceModel;
