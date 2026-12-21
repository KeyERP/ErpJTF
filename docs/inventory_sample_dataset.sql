-- Sample Dataset for VIS_ERP_system Inventory Module

-- 1. Insert Warehouses
INSERT INTO warehouses (warehouse_code, warehouse_name, created_at, is_active) VALUES
('WH-001', 'Main Headquarter Warehouse', NOW(), 1),
('WH-002', 'Secondary Facility', NOW(), 1);

-- 2. Insert Locations
INSERT INTO locations (location_code, location_name, warehouse_id, is_active, created_at) VALUES
('LOC-A1', 'Zone A - Rack 1', 1, 1, NOW()),
('LOC-A2', 'Zone A - Rack 2', 1, 1, NOW()),
('LOC-B1', 'Zone B - Overflow', 2, 1, NOW());

-- 3. Insert Stock Items
INSERT INTO stock_items (product_category_id, stock_number, description, item_type_id, uom, unit_price, cost_price, minimum_level, maximum_level, is_active, created_at) VALUES
(1, 'ITEM-1001', 'Logitech Wireless Mouse M185', 1, 'PCS', 15.00, 10.00, 20, 200, 1, NOW()),
(1, 'ITEM-1002', 'Dell XPS 13 Battery Replacement', 1, 'PCS', 55.00, 45.00, 5, 50, 1, NOW()),
(2, 'ITEM-1003', 'HDMI Cable 2m Braided', 1, 'PCS', 5.00, 2.50, 50, 500, 1, NOW());

-- 4. Insert Initial Stock Balances
INSERT INTO stock_balances (item_id, warehouse_id, location_id, qty_on_hand, qty_reserved, created_at) VALUES
(1, 1, 1, 150, 0, NOW()),
(2, 1, 2, 40, 5, NOW()),
(3, 2, 3, 300, 0, NOW());

-- 5. Insert History / Activity (Transactions)
INSERT INTO stock_transactions (txn_date, reference_doc_id, txn_type, quantity, item_id, to_warehouse_id, to_location_id, lot_number) VALUES
(DATE_SUB(NOW(), INTERVAL 5 DAY), 101, 'GRN', 200, 1, 1, 1, 'LOT-001'),
(DATE_SUB(NOW(), INTERVAL 4 DAY), 102, 'ISSUE', -50, 1, 1, 1, 'LOT-001'),
(DATE_SUB(NOW(), INTERVAL 3 DAY), 103, 'GRN', 50, 2, 1, 2, 'LOT-002'),
(DATE_SUB(NOW(), INTERVAL 1 DAY), 104, 'ISSUE', -10, 2, 1, 2, 'LOT-002'),
(DATE_SUB(NOW(), INTERVAL 2 DAY), 105, 'GRN', 300, 3, 2, 3, 'LOT-003');

-- Note: Ensure 'reference_doc_id' mapping aligns with your actual ID logic (either GRN IDs or Issue IDs).
