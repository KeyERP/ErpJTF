const { makeBaseController } = require("../../master/_shared/base.controller");
const { structureModel, slipModel } = require("./payroll.model");

const structureController = makeBaseController(structureModel);
const slipBaseController = makeBaseController(slipModel);

module.exports = {
    // --- Structure Methods ---
    async getStructureByEmployee(req, res) {
        try {
            const { employeeId } = req.params;
            const rows = await structureModel.findAll({ employee_id: employeeId });
            res.json({ ok: true, data: rows.length ? rows[0] : null });
        } catch (err) {
            console.error("GET STRUCTURE ERROR:", err);
            res.status(500).json({ ok: false, message: err?.message || "Internal server error" });
        }
    },

    async createOrUpdateStructure(req, res) {
        try {
            const { employee_id, ...data } = req.body;
            if (!employee_id) return res.status(400).json({ ok: false, message: "employee_id is required" });

            if (req.user && req.user.id) {
                data.updated_by = req.user.id;
            }

            // Check if exists
            const existing = await structureModel.findAll({ employee_id });
            let result;
            if (existing.length > 0) {
                result = await structureModel.update(existing[0].id, data);
            } else {
                if (req.user && req.user.id) data.created_by = req.user.id;
                data.employee_id = employee_id;
                result = await structureModel.create(data);
            }
            res.json({ ok: true, data: result });
        } catch (err) {
            console.error("CREATE/UPDATE STRUCTURE ERROR:", err);
            res.status(500).json({ ok: false, message: err?.message || "Internal server error" });
        }
    },

    // --- Slip Methods ---
    async generateSlip(req, res) {
        try {
            const { employee_id, month, year } = req.body;
            if (!employee_id || !month || !year) {
                return res.status(400).json({ ok: false, message: "employee_id, month, and year are required" });
            }

            // 1. Get structure
            const structures = await structureModel.findAll({ employee_id });
            if (!structures || structures.length === 0) {
                return res.status(404).json({ ok: false, message: "Payroll structure not found for employee" });
            }
            const struct = structures[0];

            // 2. Check if slip already exists
            const existingSlip = await slipModel.findByEmployeeAndMonth(employee_id, month, year);
            if (existingSlip && existingSlip.status !== 'Draft') {
                return res.status(400).json({ ok: false, message: "Salary slip already generated and is not in Draft state." });
            }

            // 3. Calculate Pay
            const basic = parseFloat(struct.basic_salary) || 0;
            const allowances = 
                (parseFloat(struct.transport_allowance) || 0) +
                (parseFloat(struct.food_allowance) || 0) +
                (parseFloat(struct.budget_allowance) || 0) +
                (parseFloat(struct.incentive) || 0) +
                (parseFloat(struct.commission) || 0) +
                (parseFloat(struct.fuel_allowance) || 0) +
                (parseFloat(struct.traveling_allowance) || 0) +
                (parseFloat(struct.stationary_allowance) || 0) +
                (parseFloat(struct.other_allowance_1) || 0) +
                (parseFloat(struct.other_allowance_2) || 0) +
                (parseFloat(struct.other_allowance_3) || 0);

            const gross = basic + allowances;
            
            const epfRate = parseFloat(struct.epf_deduction_rate) || 8.00;
            const epfAmount = (basic * epfRate) / 100;
            const taxAmount = parseFloat(struct.tax_deduction) || 0;
            
            const netSalary = gross - epfAmount - taxAmount;

            const slipData = {
                employee_id,
                month,
                year,
                basic_salary: basic,
                total_allowances: allowances,
                gross_salary: gross,
                epf_amount: epfAmount,
                tax_amount: taxAmount,
                net_salary: netSalary,
                status: 'Draft'
            };

            if (req.user && req.user.id) slipData.updated_by = req.user.id;

            let result;
            if (existingSlip) {
                result = await slipModel.update(existingSlip.id, slipData);
            } else {
                if (req.user && req.user.id) slipData.created_by = req.user.id;
                result = await slipModel.create(slipData);
            }

            res.json({ ok: true, data: result });
        } catch (err) {
            console.error("GENERATE SLIP ERROR:", err);
            res.status(500).json({ ok: false, message: err?.message || "Internal server error" });
        }
    },

    async getSlipsByEmployee(req, res) {
        try {
            const { employeeId } = req.params;
            const rows = await slipModel.findAll({ employee_id: employeeId });
            res.json({ ok: true, data: rows });
        } catch (err) {
            console.error("GET SLIPS ERROR:", err);
            res.status(500).json({ ok: false, message: err?.message || "Internal server error" });
        }
    },

    // Extend with basic slip controllers
    listSlips: slipBaseController.list,
    getSlipById: slipBaseController.getById,
    updateSlipStatus: async (req, res) => {
        try {
            const { status } = req.body;
            const result = await slipModel.update(req.params.id, { status });
            res.json({ ok: true, data: result });
        } catch (err) {
            console.error("UPDATE SLIP STATUS ERROR:", err);
            res.status(500).json({ ok: false, message: err?.message || "Internal server error" });
        }
    }
};
