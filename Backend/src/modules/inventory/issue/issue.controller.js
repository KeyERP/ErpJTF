const issueModel = require("./issue.model");
const issueItemsModel = require("./issue_items.model");
const stockTransactionService = require("../stock_transaction/stock_transaction.service");
const db = require("../../../config/db");

exports.createIssue = async (req, res) => {
    try {
        const { warehouse_id, issue_date, request_number, issue_type, to_department_id, to_customer_id, items, status } = req.body;
        const userId = req.user.id;

        // 1. Create Header
        const issue = await issueModel.create({
            warehouse_id,
            request_number,
            issue_date,
            issue_type: issue_type || 'INTERNAL',
            to_department_id,
            to_customer_id,
            status: status || 1, // Draft
            created_by: userId
        });

        const issueId = issue.id;

        // 2. Create Items
        if (items && items.length > 0) {
            for (const item of items) {
                await issueItemsModel.create({
                    issue_id: issueId,
                    item_id: item.item_id,
                    quantity: item.quantity,
                    uom: item.uom,
                    lot_number: item.lot_number,
                    serial_number: item.serial_number,
                    location_id: item.location_id
                });
            }
        }

        res.status(201).json({ message: "Material Issue created", issueId });

    } catch (error) {
        console.error("Error creating issue:", error);
        res.status(500).json({ error: "Failed to create material issue" });
    }
};

exports.approveIssue = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const issue = await issueModel.findById(id);

        if (!issue) return res.status(404).json({ error: "Issue not found" });
        if (issue.status !== 1) return res.status(400).json({ error: "Issue already approved" });

        const items = await issueItemsModel.findWhere({ issue_id: id });

        for (const item of items) {
            await stockTransactionService.createTransaction({
                txn_type: 'ISSUE',
                item_id: item.item_id,
                from_warehouse_id: issue.warehouse_id,
                from_location_id: item.location_id,
                quantity: item.quantity,
                lot_number: item.lot_number,
                serial_number: item.serial_number,
                reference_doc_type: 'ISSUE',
                reference_doc_id: id,
                created_by: userId
            });
        }

        await issueModel.update(id, { status: 2, updated_by: userId });

        res.status(200).json({ message: "Issue approved and stock updated" });

    } catch (error) {
        console.error("Error approving issue:", error);
        res.status(500).json({ error: error.message || "Failed to approve issue" });
    }
};

exports.getAllIssues = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;

        // 1. Get Total Count
        const [countRes] = await db.query(`SELECT COUNT(*) as total FROM inventory_issues`);
        const total = countRes[0].total;

        // 2. Get Paginated Data with Warehouse Name
        const [issues] = await db.query(`
            SELECT i.*, w.warehouse_name 
            FROM inventory_issues i
            LEFT JOIN warehouses w ON i.warehouse_id = w.id
            ORDER BY i.created_at DESC
            LIMIT ? OFFSET ?
        `, [limit, offset]);

        res.status(200).json({
            data: issues,
            meta: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error("Error fetching issues:", error);
        res.status(500).json({ error: "Failed to fetch issues" });
    }
};

exports.getIssueById = async (req, res) => {
    try {
        const { id } = req.params;
        const issue = await issueModel.findById(id);
        if (!issue) return res.status(404).json({ error: "Issue not found" });

        const [items] = await db.query(`
            SELECT ii.*, s.description as item_name 
            FROM inventory_issue_items ii
            LEFT JOIN stock_items s ON ii.item_id = s.id
            WHERE ii.issue_id = ?
        `, [id]);
        
        issue.items = items;
        res.status(200).json(issue);
    } catch (error) {
        console.error("Error fetching issue by id:", error);
        res.status(500).json({ error: "Failed to fetch issue" });
    }
};
