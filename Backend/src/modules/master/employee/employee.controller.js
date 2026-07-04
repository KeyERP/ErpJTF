const { makeBaseController } = require("../_shared/base.controller");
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

			if (req.user && req.user.id) {
				req.body.created_by = req.user.id;
				req.body.updated_by = req.user.id;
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

			if (req.user && req.user.id) {
				req.body.updated_by = req.user.id;
			}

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
			const userId = req.user ? req.user.id : null;
			await model.softDelete(req.params.id, userId);
			res.json({ ok: true, message: "Deactivated" });
		} catch (err) {
			console.error("REMOVE ERROR:", err);
			res.status(500).json({ ok: false, message: err?.message || "Internal server error" });
		}
	},

	// keep base methods if needed
	...base,
};

