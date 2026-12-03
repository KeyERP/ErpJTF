-- ============================================================
-- Demand Workflow Migration
-- Establishes the document chain:
--   dd_requests → delivery_orders → invoice
-- ============================================================

-- 1. Add Processing status to dd_requests
ALTER TABLE dd_requests
  MODIFY COLUMN status ENUM('Pending','Approved','Rejected','Processing','Delivered') DEFAULT 'Pending';

-- 2. Link delivery_orders back to demand requests
ALTER TABLE delivery_orders
  ADD COLUMN IF NOT EXISTS demand_request_id INT(11) NULL DEFAULT NULL,
  ADD INDEX idx_do_demand_request (demand_request_id);

-- 3. Link invoice to demand request (for full chain visibility)
ALTER TABLE invoice
  ADD COLUMN IF NOT EXISTS demand_request_id INT(11) NULL DEFAULT NULL,
  ADD INDEX idx_invoice_demand_request (demand_request_id);

SELECT 'Migration complete: demand_workflow_migration' AS status;
