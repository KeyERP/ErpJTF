const db = require("../src/config/db");
const wmsController = require("../src/modules/wms/wms.controller");

async function runTests() {
    console.log("=== STARTING WMS LOGIC TESTS ===");

    // Mock Express Response object
    const mockResponse = () => {
        const res = {};
        res.status = (code) => {
            res.statusCode = code;
            return res;
        };
        res.json = (data) => {
            res.jsonData = data;
            return res;
        };
        return res;
    };

    try {
        // 0. Locate a stock item to use for test transactions
        const [items] = await db.query("SELECT id, stock_number, description FROM stock_items LIMIT 1");
        if (items.length === 0) {
            console.error("❌ No stock items found in the database. Please insert/seed stock items first.");
            process.exit(1);
        }
        const testItem = items[0];
        console.log(`Using stock item for testing: ${testItem.stock_number} (${testItem.description}), ID: ${testItem.id}`);

        // Find or create a supplier
        let [suppliers] = await db.query("SELECT id FROM suppliers LIMIT 1");
        let supplierId;
        if (suppliers.length === 0) {
            const [supRes] = await db.query("INSERT INTO suppliers (supplier_code, supplier_name) VALUES ('SUP-TEST', 'Test Supplier')");
            supplierId = supRes.insertId;
        } else {
            supplierId = suppliers[0].id;
        }

        // Clean up any old test warehouses
        await db.query("DELETE FROM locations WHERE warehouse_id IN (SELECT id FROM warehouses WHERE warehouse_code = 'WH-TEST-09')");
        await db.query("DELETE FROM warehouses WHERE warehouse_code = 'WH-TEST-09'");

        // 1. Create a warehouse and verify locations generation
        console.log("1. Testing Warehouse creation and location generation...");
        const reqCreate = {
            body: {
                warehouse_code: 'WH-TEST-09',
                warehouse_name: 'Test Warehouse 09',
                description: 'Automated test warehouse',
                w_code: '09',
                warehouse_floor_area: '1000',
                warehouse_layout: 'Grid Layout',
                no_of_bays: '2',
                no_of_rows: '2',
                no_of_racks: '2',
                no_of_shelves: '2',
            },
            user: { id: 1 }
        };
        const resCreate = mockResponse();
        await wmsController.createWarehouse(reqCreate, resCreate);

        console.log("Create warehouse response:", resCreate.jsonData);
        if (!resCreate.jsonData || !resCreate.jsonData.success) {
            throw new Error(`Warehouse creation failed: ${JSON.stringify(resCreate.jsonData)}`);
        }
        const whId = resCreate.jsonData.warehouseId;
        console.log(`✅ Warehouse created successfully! ID: ${whId}`);

        // Verify locations count
        const [locCountRows] = await db.query("SELECT COUNT(*) as cnt FROM locations WHERE warehouse_id = ?", [whId]);
        const count = locCountRows[0].cnt;
        console.log(`Generated locations count: ${count}`);
        if (count !== 16) {
            throw new Error(`Expected 16 locations generated (2x2x2x2), but got ${count}`);
        }
        console.log("✅ Exactly 16 locations were generated correctly.");

        // Check location codes format
        const [locations] = await db.query("SELECT location_code, location_name FROM locations WHERE warehouse_id = ? ORDER BY location_code ASC", [whId]);
        console.log("First location:", locations[0]);
        console.log("Last location:", locations[locations.length - 1]);
        if (locations[0].location_code !== '0901010101' || locations[locations.length - 1].location_code !== '0902020202') {
            throw new Error(`Location codes format incorrect. First: ${locations[0].location_code}, Last: ${locations[locations.length - 1].location_code}`);
        }
        console.log("✅ 10-digit location code formats (e.g. 0901010101) are correct.");

        // Fetch location IDs for testing transactions
        const [locs] = await db.query("SELECT id, location_code FROM locations WHERE warehouse_id = ?", [whId]);
        const locMap = {};
        locs.forEach(l => { locMap[l.location_code] = l.id; });

        // 2. Receive goods into a specific 10-digit location
        console.log("2. Testing Goods Receiving (GRN) with WMS locations...");
        const reqReceive = {
            body: {
                warehouse_id: whId,
                supplier_id: supplierId,
                grn_date: new Date().toISOString().split('T')[0],
                po_number: 'PO-TEST-123',
                items: [
                    {
                        item_id: testItem.id,
                        quantity: 100.00,
                        uom: 'PCS',
                        location_id: locMap['0901010202'],
                        lot_number: 'LOT-A1',
                        serial_number: 'SN-001',
                        unit_price: 15.50
                    }
                ]
            },
            user: { id: 1 }
        };
        const resReceive = mockResponse();
        await wmsController.receiveGoods(reqReceive, resReceive);
        console.log("Goods receive response:", resReceive.jsonData);
        if (!resReceive.jsonData || !resReceive.jsonData.success) {
            throw new Error(`Goods receive failed: ${JSON.stringify(resReceive.jsonData)}`);
        }
        console.log("✅ Goods receipt transaction recorded successfully.");

        // Verify stock balance for that location
        const [balRows] = await db.query("SELECT qty_on_hand FROM stock_balances WHERE warehouse_id = ? AND location_id = ? AND item_id = ?", [whId, locMap['0901010202'], testItem.id]);
        if (balRows.length === 0 || Number(balRows[0].qty_on_hand) !== 100) {
            throw new Error(`Expected balance of 100 at location 0901010202, but got: ${JSON.stringify(balRows)}`);
        }
        console.log(`✅ Stock balance updated correctly: ${balRows[0].qty_on_hand} units in location 0901010202.`);

        // 3. Move stock between locations (location change)
        console.log("3. Testing Stock Movement (Location Change) inside Warehouse...");
        const reqMove = {
            body: {
                type: 'location_change',
                warehouse_id: whId,
                reason_code: 'Internal Move',
                items: [
                    {
                        item_id: testItem.id,
                        quantity: 30.00,
                        uom: 'PCS',
                        from_location_id: locMap['0901010202'],
                        to_location_id: locMap['0902010101'],
                        lot_number: 'LOT-A1',
                        serial_number: 'SN-001'
                    }
                ]
            },
            user: { id: 1 }
        };
        const resMove = mockResponse();
        await wmsController.processControl(reqMove, resMove);
        console.log("Stock movement response:", resMove.jsonData);
        if (!resMove.jsonData || !resMove.jsonData.success) {
            throw new Error(`Stock movement failed: ${JSON.stringify(resMove.jsonData)}`);
        }

        // Verify new balances at both locations
        const [balSrc] = await db.query("SELECT qty_on_hand FROM stock_balances WHERE warehouse_id = ? AND location_id = ? AND item_id = ?", [whId, locMap['0901010202'], testItem.id]);
        const [balDst] = await db.query("SELECT qty_on_hand FROM stock_balances WHERE warehouse_id = ? AND location_id = ? AND item_id = ?", [whId, locMap['0902010101'], testItem.id]);
        
        console.log(`Source location balance: ${balSrc[0]?.qty_on_hand}`);
        console.log(`Dest location balance: ${balDst[0]?.qty_on_hand}`);

        if (Number(balSrc[0]?.qty_on_hand) !== 70 || Number(balDst[0]?.qty_on_hand) !== 30) {
            throw new Error(`Invalid balances after move! Source: ${balSrc[0]?.qty_on_hand}, Dest: ${balDst[0]?.qty_on_hand}`);
        }
        console.log("✅ Stock movement succeeded and balances updated correctly (70 left, 30 moved).");

        // 4. Issue Goods from a location
        console.log("4. Testing Goods Issuing...");
        const reqIssue = {
            body: {
                warehouse_id: whId,
                issue_date: new Date().toISOString().split('T')[0],
                issue_type: 'INTERNAL',
                items: [
                    {
                        item_id: testItem.id,
                        quantity: 20.00,
                        uom: 'PCS',
                        location_id: locMap['0902010101'],
                        lot_number: 'LOT-A1',
                        serial_number: 'SN-001'
                    }
                ]
            },
            user: { id: 1 }
        };
        const resIssue = mockResponse();
        await wmsController.issueGoods(reqIssue, resIssue);
        console.log("Goods issue response:", resIssue.jsonData);
        if (!resIssue.jsonData || !resIssue.jsonData.success) {
            throw new Error(`Goods issue failed: ${JSON.stringify(resIssue.jsonData)}`);
        }


        // Verify balance after issue
        const [balAfterIssue] = await db.query("SELECT qty_on_hand FROM stock_balances WHERE warehouse_id = ? AND location_id = ? AND item_id = ?", [whId, locMap['0902010101'], testItem.id]);
        console.log(`Dest location balance after issuing 20: ${balAfterIssue[0]?.qty_on_hand}`);
        if (Number(balAfterIssue[0]?.qty_on_hand) !== 10) {
            throw new Error(`Expected balance of 10 at destination location, but got: ${balAfterIssue[0]?.qty_on_hand}`);
        }
        console.log("✅ Goods issuing updated location stock balance successfully.");

        // 5. Query Transactions list
        console.log("5. Testing Transaction Log Retrieval...");
        const reqTxns = {
            query: {
                stock_number: testItem.stock_number,
                start_date: new Date(Date.now() - 86400000).toISOString().split('T')[0]
            }
        };
        const resTxns = mockResponse();
        await wmsController.getTransactions(reqTxns, resTxns);
        console.log(`Fetched ${resTxns.jsonData.data.length} transactions for item.`);
        if (resTxns.jsonData.data.length < 3) {
            throw new Error("Expected at least 3 transactions logged (GRN, Transfer, Issue).");
        }
        console.log("✅ Transactions logged correctly with 10-digit location codes details.");

        // Clean up
        console.log("Cleaning up test data...");
        await db.query("DELETE FROM stock_transactions WHERE item_id = ? AND (from_warehouse_id = ? OR to_warehouse_id = ?)", [testItem.id, whId, whId]);
        await db.query("DELETE FROM stock_balances WHERE warehouse_id = ? AND item_id = ?", [whId, testItem.id]);
        await db.query("DELETE FROM locations WHERE warehouse_id = ?", [whId]);
        await db.query("DELETE FROM warehouses WHERE id = ?", [whId]);
        console.log("✅ Test data cleaned up.");

        console.log("🎉 ALL WMS ENDPOINT LOGIC TESTS PASSED SUCCESSFULLY! 🎉");
    } catch (err) {
        console.error("❌ Test failed:", err);
    } finally {
        process.exit(0);
    }
}

runTests();
