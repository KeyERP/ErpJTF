const BaseModel = require("../../master/_shared/base.model");
const db = require("../../../config/db");

const structureModel = new BaseModel("payroll_structure", {
    table: "payroll_structures",
});

const slipModel = new BaseModel("salary_slip", {
    table: "salary_slips",
});

// Custom logic for finding slip by employee and month
slipModel.findByEmployeeAndMonth = async (employeeId, month, year) => {
    const [rows] = await db.query(
        `SELECT * FROM salary_slips WHERE employee_id = ? AND month = ? AND year = ? AND is_active = 1`,
        [employeeId, month, year]
    );
    return rows[0];
};

module.exports = {
    structureModel,
    slipModel
};
