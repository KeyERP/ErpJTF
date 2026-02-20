const db = require("../src/config/db");
const crmService = require("../src/modules/crm/crm.service");
const crmController = require("../src/modules/crm/crm.controller");
const stockItemModel = require("../src/modules/master/stockItem/stockItem.model");
const customerModel = require("../src/modules/master/customer/customer.model");
const crmCatalogModel = require("../src/modules/crm/crm_catalog.model");

// Mock Req/Res
const mockRes = {
    json: (data) => console.log("Response JSON:", JSON.stringify(data, null, 2)),
    status: (code) => ({ json: (data) => console.log(`Response Status ${code}:`, data) })
};

(async () => {
    try {
        console.log("Starting CRM Flow Test...");

        // 1. Setup Data
        // Create/Get Test Item
        let item = await stockItemModel.findWhere({ stock_number: "TEST-CRM-001" });
        if (item.length === 0) {
            item = await stockItemModel.create({ description: "CRM Test Item", stock_number: "TEST-CRM-001", cost_price: 100 });
        } else {
            item = item[0];
        }
        console.log("Item ID:", item.id);

        // Create/Get Test Customer
        let customer = await customerModel.findWhere({ customer_name: "CRM Test Customer" });
        if (customer.length === 0) {
            customer = await customerModel.create({ customer_name: "CRM Test Customer" });
        } else {
            customer = customer[0];
        }
        console.log("Customer ID:", customer.id);

        // Add to Catalog
        const catalogItem = await crmCatalogModel.create({
            item_id: item.id,
            is_visible: true,
            show_price: true,
            display_order: 1
        });
        console.log("Catalog Item Created");

        // 2. Test Price Resolution
        const price = await crmService.resolvePrice(item.id, customer.id);
        console.log("Resolved Price:", price);

        // 3. Test Create Request
        const reqMock = {
            user: { id: 1, customer_id: customer.id },
            body: {
                items: [{ item_id: item.id, quantity: 5 }]
            }
        };

        console.log("Creating Request...");
        await crmController.createRequest(reqMock, mockRes);

        // Wait for async DB ops if any (though createRequest awaits)

        // 4. Test Conversion (Need the request ID manually or capture from mock, assuming 1 for now or fetching latest)
        const requests = await require("../src/modules/crm/crm_request.model").findAll();
        const latestRequest = requests[requests.length - 1];
        console.log("Latest Request ID:", latestRequest.id);

        // Approve it first
        await require("../src/modules/crm/crm_request.model").update(latestRequest.id, { status: 'Approved' });
        console.log("Request Approved");

        // Convert
        const convertReqMock = {
            params: { id: latestRequest.id },
            user: { id: 1 }
        };
        console.log("Converting Request...");
        await crmController.convertRequestToOrder(convertReqMock, mockRes);

        console.log("Test Complete");
        process.exit(0);
    } catch (err) {
        console.error("Test Failed:", err);
        process.exit(1);
    }
})();
