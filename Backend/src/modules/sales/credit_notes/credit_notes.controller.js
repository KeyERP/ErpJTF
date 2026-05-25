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
    },

    getById: async (req, res) => {
        try {
            const { id } = req.params;
            const [rows] = await db.query(`
                SELECT cn.*, c.customer_name, c.tin_number as customer_tin,
                       CONCAT(c.customer_address_line1, ', ', IFNULL(c.customer_address_line2, '')) as customer_address, 
                       COALESCE(c.customer_email, c.email) as customer_email, 
                       c.customer_mobile_number as customer_tel
                FROM credit_notes cn
                LEFT JOIN invoice i ON cn.linked_invoice_id = i.id
                LEFT JOIN customers c ON i.customer_id = c.id
                WHERE cn.id = ?
            `, [id]);
            
            if (rows.length === 0) {
                return res.status(404).json({ message: "Credit Note not found" });
            }
            res.json(rows[0]);
        } catch (err) {
            console.error("GET CREDIT NOTE BY ID ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        }
    }
};

module.exports = CreditNotesController;
