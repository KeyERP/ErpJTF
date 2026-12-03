const axios = require('axios');

async function testFlow() {
  const HOST = 'http://localhost:5000/api/demand-forecasts';
  const period = '2026-04';
  
  try {
    console.log("1. Fetching Suggestions...");
    const resSug = await axios.get(`${HOST}/suggestions?period=${period}`);
    let suggestions = resSug.data;
    console.log(`Found ${suggestions.length} suggestions.`);
    
    if (suggestions.length === 0) {
      console.log("No items to forecast. Test ends.");
      return;
    }
    
    console.log("2. Saving Drafts (Planner Manual Entry)...");
    suggestions[0].planner_manual_qty = 100;
    
    await axios.post(`${HOST}`, { period, forecasts: [suggestions[0]] });
    console.log("Draft saved successfully.");
    
    console.log("3. Fetching Drafts for Review...");
    const resReview = await axios.get(`${HOST}?period=${period}&status=Draft`);
    const drafts = resReview.data;
    console.log(`Found ${drafts.length} drafts for review.`);
    
    console.log("4. Submitting Review (Manager Adjustment)...");
    const idToReview = drafts[0].id;
    await axios.put(`${HOST}/review`, { 
      period, 
      updates: [{ id: idToReview, final_adjusted_qty: 150 }] 
    });
    console.log("Review submitted successfully.");
    
    console.log("5. Fetching Pending Approvals...");
    const resApproveList = await axios.get(`${HOST}?period=${period}&status=Pending Approval`);
    const pendings = resApproveList.data;
    console.log(`Found ${pendings.length} pending approvals.`);
    
    console.log("6. Approving...");
    await axios.post(`${HOST}/approve`, {
      forecastIds: [pendings[0].id],
      action: 'Approved',
      remarks: 'Looks good.'
    });
    console.log("Forecast approved successfully.");
    
  } catch (error) {
    console.error("Test Failed:", error.response?.data || error.message);
  }
}

testFlow();
