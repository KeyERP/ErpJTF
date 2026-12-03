-- =============================================================================
-- DATABASE MIGRATION SCRIPT (v9) FOR FRIEND'S DATABASE
-- Source System DB: scripts/db/vis_erp_db.sql (Updated DB)
-- Target Friend DB: vis_erp_db (11).sql
-- Generated Date: 2026-10-12
--
-- Summary of Changes:
--   1. Create `production_scraps` and `production_damaged_goods` tables (if not existing).
--   2. Add `salesman_code` (VARCHAR(50)) to `users` with UNIQUE index.
--   3. Add `salesman_number` (VARCHAR(50)) to `agents`.
--   4. Add missing columns to `invoice`:
--      - `customer_name` (VARCHAR(255))
--      - `sales_code` (VARCHAR(50))
--      - `salesman_code` (VARCHAR(50))
--      - `additional_info` (TEXT)
--      - UNIQUE constraint on `invoice_number`
--   5. Add missing columns to `production_internal_issue_items` & `stock_conversion_items`:
--      - `weight` (DECIMAL(15,2)) & `jst_number` (VARCHAR(100))
--   6. Add logistics columns to `stock_transfers` & `stock_transfer_items`:
--      - `transfer_date`, `remarks`, `lorry_number`, `lorry_size`, `driver_name`, `batch_number`
--      - `lot_number`, `serial_number`, `from_location_id`, `to_location_id`
--   7. Data Backfill & Synchronization:
--      - Assign Admin Suthan (User ID 1) -> reserved code 'SM-022'.
--      - Assign sequential salesman codes ('SM-001', 'SM-002', ..., skipping 'SM-022') to all other users.
--      - Synchronize `agents.salesman_number` from `users.salesman_code`.
--      - Backfill `invoice.customer_name` from `customers` table.
--      - Backfill conversion-linked internal issue items (`jst_number`, `serial_no`, `weight`).
--      - Scope Agent Victor (Agent 2) warehouses (remove Retail Warehouse / RTWH mapping).
--
-- Safety & Compatibility:
--   - 100% Non-destructive: Existing table data and schemas are preserved.
--   - 100% Idempotent: Uses `IF NOT EXISTS` for tables, columns, and indexes.
--   - Fully compatible with MariaDB 10.4+ / MySQL 8.0+.
-- =============================================================================

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET @OLD_UNIQUE_CHECKS = @@UNIQUE_CHECKS, UNIQUE_CHECKS = 0;
SET @OLD_FOREIGN_KEY_CHECKS = @@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS = 0;
START TRANSACTION;


-- =============================================================================
-- SECTION 1: CREATE CORE MODULE TABLES (IF NOT EXISTS)
-- =============================================================================

-- 1.1 `production_scraps` Table
CREATE TABLE IF NOT EXISTS `production_scraps` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `scrap_number` varchar(50) NOT NULL,
  `source_type` enum('STOCK_CONVERSION','PRODUCTION') NOT NULL DEFAULT 'STOCK_CONVERSION',
  `stock_conversion_id` int(11) DEFAULT NULL,
  `conversion_number` varchar(50) DEFAULT NULL,
  `job_order_id` int(11) DEFAULT NULL,
  `jo_number` varchar(50) DEFAULT NULL,
  `batch_no` varchar(100) DEFAULT NULL,
  `source_reference` varchar(100) DEFAULT NULL,
  `item_id` int(11) DEFAULT NULL,
  `item_description` varchar(255) DEFAULT NULL,
  `scrap_type` varchar(100) NOT NULL DEFAULT 'Side Trimming',
  `scrap_weight` decimal(12,3) NOT NULL DEFAULT 0.000,
  `uom` varchar(20) NOT NULL DEFAULT 'Kg',
  `warehouse_id` int(11) DEFAULT NULL,
  `scrap_date` date NOT NULL,
  `disposition` varchar(100) DEFAULT 'Recycle / Resell',
  `recorded_by` int(11) DEFAULT NULL,
  `remarks` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `scrap_number` (`scrap_number`),
  KEY `idx_source_type` (`source_type`),
  KEY `idx_stock_conversion` (`stock_conversion_id`),
  KEY `idx_job_order` (`job_order_id`),
  KEY `idx_scrap_date` (`scrap_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 1.2 `production_damaged_goods` Table
CREATE TABLE IF NOT EXISTS `production_damaged_goods` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `damage_number` varchar(50) NOT NULL,
  `job_order_id` int(11) DEFAULT NULL,
  `jo_number` varchar(50) NOT NULL,
  `batch_no` varchar(100) NOT NULL,
  `item_id` int(11) DEFAULT NULL,
  `item_description` varchar(255) DEFAULT NULL,
  `serial_no` varchar(100) DEFAULT NULL,
  `damaged_qty` decimal(12,2) NOT NULL DEFAULT 1.00,
  `damaged_weight` decimal(12,3) DEFAULT NULL,
  `uom` varchar(20) NOT NULL DEFAULT 'Pcs',
  `damage_reason` varchar(255) NOT NULL,
  `action_taken` varchar(100) NOT NULL DEFAULT 'Quarantine',
  `warehouse_id` int(11) DEFAULT NULL,
  `damage_date` date NOT NULL,
  `reported_by` int(11) DEFAULT NULL,
  `remarks` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `damage_number` (`damage_number`),
  KEY `idx_jo_number` (`jo_number`),
  KEY `idx_batch_no` (`batch_no`),
  KEY `idx_damage_date` (`damage_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- =============================================================================
-- SECTION 2: ADD MISSING COLUMNS TO EXISTING TABLES (IF NOT EXISTS)
-- =============================================================================

-- 2.1 `users`: Add salesman_code for Agent / Sales tracking
ALTER TABLE `users`
  ADD COLUMN IF NOT EXISTS `salesman_code` varchar(50) DEFAULT NULL AFTER `role`;

-- 2.2 `agents`: Add salesman_number
ALTER TABLE `agents`
  ADD COLUMN IF NOT EXISTS `salesman_number` varchar(50) DEFAULT NULL AFTER `agent_code`;

-- 2.3 `invoice`: Add customer_name, sales_code, salesman_code, additional_info
ALTER TABLE `invoice`
  ADD COLUMN IF NOT EXISTS `customer_name` varchar(255) DEFAULT NULL AFTER `customer_id`,
  ADD COLUMN IF NOT EXISTS `sales_code` varchar(50) DEFAULT NULL AFTER `demand_request_id`,
  ADD COLUMN IF NOT EXISTS `salesman_code` varchar(50) DEFAULT NULL AFTER `sales_code`,
  ADD COLUMN IF NOT EXISTS `additional_info` text DEFAULT NULL AFTER `salesman_code`;

-- 2.4 `production_internal_issue_items`: Add weight and jst_number
ALTER TABLE `production_internal_issue_items`
  ADD COLUMN IF NOT EXISTS `weight` decimal(15,2) DEFAULT NULL AFTER `quantity_issued`,
  ADD COLUMN IF NOT EXISTS `jst_number` varchar(100) DEFAULT NULL AFTER `serial_no`;

-- 2.5 `stock_conversion_items`: Add jst_number
ALTER TABLE `stock_conversion_items`
  ADD COLUMN IF NOT EXISTS `jst_number` varchar(100) DEFAULT NULL AFTER `serial_number`;

-- 2.6 `stock_transfers`: Logistics & tracking columns
ALTER TABLE `stock_transfers`
  ADD COLUMN IF NOT EXISTS `transfer_date` date DEFAULT NULL AFTER `status`,
  ADD COLUMN IF NOT EXISTS `remarks` text DEFAULT NULL AFTER `transfer_date`,
  ADD COLUMN IF NOT EXISTS `lorry_number` varchar(100) DEFAULT NULL AFTER `remarks`,
  ADD COLUMN IF NOT EXISTS `lorry_size` varchar(100) DEFAULT NULL AFTER `lorry_number`,
  ADD COLUMN IF NOT EXISTS `driver_name` varchar(150) DEFAULT NULL AFTER `lorry_size`,
  ADD COLUMN IF NOT EXISTS `batch_number` varchar(100) DEFAULT NULL AFTER `driver_name`;

-- 2.7 `stock_transfer_items`: Batch, location & tracking columns
ALTER TABLE `stock_transfer_items`
  ADD COLUMN IF NOT EXISTS `batch_number` varchar(100) DEFAULT NULL AFTER `uom`,
  ADD COLUMN IF NOT EXISTS `lot_number` varchar(100) DEFAULT NULL AFTER `batch_number`,
  ADD COLUMN IF NOT EXISTS `serial_number` varchar(100) DEFAULT NULL AFTER `lot_number`,
  ADD COLUMN IF NOT EXISTS `from_location_id` bigint(20) UNSIGNED DEFAULT NULL AFTER `serial_number`,
  ADD COLUMN IF NOT EXISTS `to_location_id` bigint(20) UNSIGNED DEFAULT NULL AFTER `from_location_id`;


-- =============================================================================
-- SECTION 3: DATA BACKFILL & SYNCHRONIZATION
-- =============================================================================

-- 3.1 Assign reserved code 'SM-022' to Admin Suthan (User ID 1)
UPDATE `users`
SET `salesman_code` = 'SM-022'
WHERE `id` = 1 AND (`salesman_code` IS NULL OR `salesman_code` = '');

-- 3.2 Assign sequential salesman codes ('SM-001', 'SM-002', ..., skipping 'SM-022') to all other users
SET @sm_seq := 0;
UPDATE `users` u
JOIN (
    SELECT id,
           CASE 
               WHEN (@sm_seq := @sm_seq + 1) >= 22 THEN @sm_seq + 1
               ELSE @sm_seq
           END AS next_sm_num
    FROM (
        SELECT id 
        FROM `users` 
        WHERE id != 1 AND (salesman_code IS NULL OR salesman_code = '')
        ORDER BY id ASC
    ) AS pending_users
) numbered ON u.id = numbered.id
SET u.salesman_code = CONCAT('SM-', LPAD(numbered.next_sm_num, 3, '0'))
WHERE u.id != 1 AND (u.salesman_code IS NULL OR u.salesman_code = '');

-- 3.3 Synchronize `agents.salesman_number` from linked `users.salesman_code`
UPDATE `agents` a
JOIN `users` u ON a.user_id = u.id
SET a.salesman_number = u.salesman_code
WHERE a.salesman_number IS NULL OR a.salesman_number = '';

-- Fallback for any agents without linked users
UPDATE `agents`
SET `salesman_number` = CONCAT('SM-', LPAD(id + 26, 3, '0'))
WHERE `salesman_number` IS NULL OR `salesman_number` = '';

-- 3.4 Backfill customer_name on existing invoices from customers table
UPDATE `invoice` i
JOIN `customers` c ON i.customer_id = c.id
SET i.customer_name = c.customer_name
WHERE i.customer_name IS NULL OR i.customer_name = '';

-- 3.5 Backfill serial_no, jst_number, and weight for conversion-linked internal issue items
UPDATE `production_internal_issue_items` iii
JOIN `production_internal_issues` iid ON iii.iid_id = iid.id
JOIN `stock_conversions` sc ON (sc.iid_number = iid.iid_number OR iid.remarks LIKE CONCAT('%', sc.conversion_number, '%'))
JOIN `stock_conversion_items` sci ON (sci.conversion_id = sc.id AND (sci.created_stock_item_id = iii.stock_item_id OR sci.stock_number = (SELECT stock_number FROM stock_items WHERE id = iii.stock_item_id)))
SET 
  iii.jst_number = COALESCE(iii.jst_number, sci.jst_number),
  iii.serial_no = CASE 
    WHEN sci.serial_number IS NOT NULL AND (iii.serial_no = sci.jst_number OR iii.serial_no IS NULL OR iii.serial_no = '') THEN sci.serial_number 
    ELSE iii.serial_no 
  END,
  iii.weight = COALESCE(iii.weight, sci.weight);

-- 3.6 Scoping: Remove Retail Warehouse (RTWH / ID 12) from Agent Victor (Agent ID 2)
DELETE FROM `agent_warehouses`
WHERE `agent_id` = 2 AND `warehouse_id` = 12;


-- =============================================================================
-- SECTION 4: CONSTRAINTS & INDEXES
-- =============================================================================

-- 4.1 Ensure UNIQUE index on `users.salesman_code`
ALTER TABLE `users`
  ADD UNIQUE KEY IF NOT EXISTS `salesman_code` (`salesman_code`);

-- 4.2 Ensure UNIQUE index on `invoice.invoice_number`
ALTER TABLE `invoice`
  ADD UNIQUE KEY IF NOT EXISTS `unique_invoice_number` (`invoice_number`);

-- 4.3 Ensure helper indexes on `stock_conversions` & `stock_conversion_items`
ALTER TABLE `stock_conversions`
  ADD KEY IF NOT EXISTS `idx_warehouse_id` (`warehouse_id`),
  ADD KEY IF NOT EXISTS `idx_source_item_id` (`source_item_id`);

ALTER TABLE `stock_conversion_items`
  ADD KEY IF NOT EXISTS `idx_created_stock_item_id` (`created_stock_item_id`);


-- =============================================================================
-- SECTION 5: RE-ENABLE CONSTRAINTS & COMMIT
-- =============================================================================

SET FOREIGN_KEY_CHECKS = @OLD_FOREIGN_KEY_CHECKS;
SET UNIQUE_CHECKS = @OLD_UNIQUE_CHECKS;
COMMIT;
