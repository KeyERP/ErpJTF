const { makeBaseController, getUserDisplayName } = require("../_shared/base.controller");
const model = require("./employee.model");

const JSON_FIELDS = [
	"contacts_json",
	"emergency_contact_json",
	"bank_details_json",
];

function parseJsonFields(row) {
	if (!row) return row;
	const clone = { ...row };
	for (const f of JSON_FIELDS) {
		if (clone[f] && typeof clone[f] === "string") {
			try {
				clone[f] = JSON.parse(clone[f]);
			} catch (e) {
				// leave as string
			}
		}
	}
	return clone;
}

function stringifyJsonFields(payload) {
	const clone = { ...payload };
	for (const f of JSON_FIELDS) {
		if (clone[f] && typeof clone[f] !== "string") {
			try {
				clone[f] = JSON.stringify(clone[f]);
			} catch (e) {}
		}
	}
	return clone;
}

const base = makeBaseController(model);

module.exports = {
	...base,

	async list(req, res) {
		try {
			const rows = await model.findAll();
			res.json({ ok: true, data: rows.map(parseJsonFields) });
		} catch (err) {
			console.error("LIST ERROR DETAILS:", err);
			res.status(500).json({ ok: false, message: err?.message || "Internal server error" });
		}
	},

	async getById(req, res) {
		try {
			const row = await model.findById(req.params.id);
			if (!row) return res.status(404).json({ ok: false, message: "Not found" });
			res.json({ ok: true, data: parseJsonFields(row) });
		} catch (err) {
			console.error("GETBYID ERROR:", err);
			res.status(500).json({ ok: false, message: err?.message || "Internal server error" });
		}
	},

	async create(req, res) {
		try {
			if (!req.body || !Object.keys(req.body).length) {
				return res.status(400).json({ ok: false, message: "Body is required" });
			}

			const db = require("../../../config/db");

			// Duplicate Check: employee_reg_no
			if (req.body.employee_reg_no && String(req.body.employee_reg_no).trim()) {
				const [dupReg] = await db.query(
					"SELECT id FROM employees WHERE LOWER(employee_reg_no) = LOWER(?) AND deleted_at IS NULL LIMIT 1",
					[String(req.body.employee_reg_no).trim()]
				);
				if (dupReg.length > 0) {
					return res.status(400).json({ ok: false, message: `Employee Registration Number (${req.body.employee_reg_no}) already exists.` });
				}
			}

			// Duplicate Check: employee_epf_no
			if (req.body.employee_epf_no && String(req.body.employee_epf_no).trim()) {
				const [dupEpf] = await db.query(
					"SELECT id FROM employees WHERE LOWER(employee_epf_no) = LOWER(?) AND deleted_at IS NULL LIMIT 1",
					[String(req.body.employee_epf_no).trim()]
				);
				if (dupEpf.length > 0) {
					return res.status(400).json({ ok: false, message: `Employee EPF Number (${req.body.employee_epf_no}) already exists.` });
				}
			}

			// Format & Duplicate Check: employee_nic_no
			if (req.body.employee_nic_no && String(req.body.employee_nic_no).trim()) {
				const nicTrimmed = String(req.body.employee_nic_no).trim();
				const NIC_REGEX = /^([0-9]{9}[vVxX]|[0-9]{12})$/;
				if (!NIC_REGEX.test(nicTrimmed)) {
					return res.status(400).json({ ok: false, message: "Invalid NIC format. NIC must be 9 digits followed by 'V' or 'X' (e.g. 901234567V), or 12 numeric digits (e.g. 200126600109)." });
				}

				const [dupNic] = await db.query(
					"SELECT id FROM employees WHERE LOWER(employee_nic_no) = LOWER(?) AND deleted_at IS NULL LIMIT 1",
					[nicTrimmed]
				);
				if (dupNic.length > 0) {
					return res.status(400).json({ ok: false, message: `Employee NIC Number (${req.body.employee_nic_no}) already exists.` });
				}
				req.body.employee_nic_no = nicTrimmed;
			}

			// Validate date_of_birth
			if (req.body.date_of_birth && String(req.body.date_of_birth).trim()) {
				const dob = new Date(req.body.date_of_birth);
				if (!isNaN(dob.getTime())) {
					const today = new Date();
					today.setHours(23, 59, 59, 999);
					if (dob > today) {
						return res.status(400).json({ ok: false, message: "Date of Birth cannot be a future date." });
					}
				}
			}

			// Validate fleet_number
			if (req.body.fleet_number && String(req.body.fleet_number).trim()) {
				const fleetTrimmed = String(req.body.fleet_number).trim();
				if (!/^[a-zA-Z0-9\-]+$/.test(fleetTrimmed)) {
					return res.status(400).json({ ok: false, message: "Fleet Number must contain only alphanumeric characters and '-' (dash)." });
				}
				req.body.fleet_number = fleetTrimmed;
			}

			const userName = getUserDisplayName(req);
			req.body.created_by = userName;
			req.body.updated_by = userName;

			if (req.body.is_active === undefined || req.body.is_active === null) {
				req.body.is_active = 1;
			}

			const payload = stringifyJsonFields(req.body);
			const created = await model.create(payload);
			res.status(201).json({ ok: true, data: parseJsonFields(created) });
		} catch (err) {
			console.error("CREATE ERROR:", err);
			res.status(500).json({ ok: false, message: err?.message || "Internal server error" });
		}
	},

	async update(req, res) {
		try {
			if (!req.body || !Object.keys(req.body).length) {
				return res.status(400).json({ ok: false, message: "Body is required" });
			}

			const db = require("../../../config/db");
			const empId = req.params.id;

			// Duplicate Check: employee_reg_no
			if (req.body.employee_reg_no && String(req.body.employee_reg_no).trim()) {
				const [dupReg] = await db.query(
					"SELECT id FROM employees WHERE LOWER(employee_reg_no) = LOWER(?) AND id != ? AND deleted_at IS NULL LIMIT 1",
					[String(req.body.employee_reg_no).trim(), empId]
				);
				if (dupReg.length > 0) {
					return res.status(400).json({ ok: false, message: `Employee Registration Number (${req.body.employee_reg_no}) already exists.` });
				}
			}

			// Duplicate Check: employee_epf_no
			if (req.body.employee_epf_no && String(req.body.employee_epf_no).trim()) {
				const [dupEpf] = await db.query(
					"SELECT id FROM employees WHERE LOWER(employee_epf_no) = LOWER(?) AND id != ? AND deleted_at IS NULL LIMIT 1",
					[String(req.body.employee_epf_no).trim(), empId]
				);
				if (dupEpf.length > 0) {
					return res.status(400).json({ ok: false, message: `Employee EPF Number (${req.body.employee_epf_no}) already exists.` });
				}
			}

			// Format & Duplicate Check: employee_nic_no
			if (req.body.employee_nic_no && String(req.body.employee_nic_no).trim()) {
				const nicTrimmed = String(req.body.employee_nic_no).trim();
				const NIC_REGEX = /^([0-9]{9}[vVxX]|[0-9]{12})$/;
				if (!NIC_REGEX.test(nicTrimmed)) {
					return res.status(400).json({ ok: false, message: "Invalid NIC format. NIC must be 9 digits followed by 'V' or 'X' (e.g. 901234567V), or 12 numeric digits (e.g. 200126600109)." });
				}

				const [dupNic] = await db.query(
					"SELECT id FROM employees WHERE LOWER(employee_nic_no) = LOWER(?) AND id != ? AND deleted_at IS NULL LIMIT 1",
					[nicTrimmed, empId]
				);
				if (dupNic.length > 0) {
					return res.status(400).json({ ok: false, message: `Employee NIC Number (${req.body.employee_nic_no}) already exists.` });
				}
				req.body.employee_nic_no = nicTrimmed;
			}

			// Validate date_of_birth
			if (req.body.date_of_birth && String(req.body.date_of_birth).trim()) {
				const dob = new Date(req.body.date_of_birth);
				if (!isNaN(dob.getTime())) {
					const today = new Date();
					today.setHours(23, 59, 59, 999);
					if (dob > today) {
						return res.status(400).json({ ok: false, message: "Date of Birth cannot be a future date." });
					}
				}
			}

			// Validate fleet_number
			if (req.body.fleet_number && String(req.body.fleet_number).trim()) {
				const fleetTrimmed = String(req.body.fleet_number).trim();
				if (!/^[a-zA-Z0-9\-]+$/.test(fleetTrimmed)) {
					return res.status(400).json({ ok: false, message: "Fleet Number must contain only alphanumeric characters and '-' (dash)." });
				}
				req.body.fleet_number = fleetTrimmed;
			}

			req.body.updated_by = getUserDisplayName(req);

			const payload = stringifyJsonFields(req.body);
			const updated = await model.update(req.params.id, payload);
			if (!updated) return res.status(404).json({ ok: false, message: "Not found" });
			res.json({ ok: true, data: parseJsonFields(updated) });
		} catch (err) {
			console.error("UPDATE ERROR:", err);
			res.status(500).json({ ok: false, message: err?.message || "Internal server error" });
		}
	},

	async remove(req, res) {
		try {
			const userName = getUserDisplayName(req);
			await model.softDelete(req.params.id, userName);
			res.json({ ok: true, message: "Deactivated" });
		} catch (err) {
			console.error("REMOVE ERROR:", err);
			res.status(500).json({ ok: false, message: err?.message || "Internal server error" });
		}
	},
};

