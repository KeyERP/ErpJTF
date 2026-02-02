const { makeBaseController } = require("../../master/_shared/base.controller");
const CreditNotesModel = require("./credit_notes.model");

const db = require("../../../config/db");

const baseController = makeBaseController(CreditNotesModel);

const CreditNotesController = {
    ...baseController,

    list: async (req, res) => {
        try {
            const [rows] = await db.query("SELECT * FROM credit_notes WHERE deleted_at IS NULL ORDER BY id DESC");
            res.json({ ok: true, data: rows });
        } catch (err) {
            console.error("GET CREDIT NOTES LIST ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        }
    },

    create: async (req, res) => {
        try {
            const data = req.body;

            // Senior Architect Rule: Mandatory Invoice Linkage
            if (!data.linked_invoice_id && !data.invoice_no) {
                return res.status(400).json({
                    ok: false,
                    message: "Credit Note must be linked to an originating Invoice."
                });
            }

            const result = await CreditNotesModel.create(data);
            res.status(201).json({
                success: true,
                message: "Credit Note generated successfully",
                id: result.insertId || result.id,
                credit_note_no: result.credit_note_no
            });
        } catch (err) {
            console.error("CREATE CREDIT NOTE ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        }
    }
};

module.exports = CreditNotesController;
