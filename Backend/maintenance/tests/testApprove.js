const issueController = require('../../src/modules/inventory/issue/issue.controller');
const stockTransactionService = require('../../src/modules/inventory/stock_transaction/stock_transaction.service');

async function testApprove() {
    // mock req, res
    const req = {
        params: { id: 6 }, // using the issue ID we saw earlier in issues.json
        user: { id: 343525 }
    };
    const res = {
        status: (code) => {
            console.log("Status:", code);
            return res;
        },
        json: (data) => {
            console.log("JSON:", data);
        }
    };
    
    // We can directly trace where it's failing
    try {
        await issueController.approveIssue(req, res);
        process.exit(0);
    } catch(err) {
        console.error("Test Error:", err);
        process.exit(1);
    }
}

testApprove();
