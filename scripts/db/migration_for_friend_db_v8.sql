-- =============================================================================
-- DATABASE MIGRATION SCRIPT (v8) FOR FRIEND'S DATABASE
-- Source System DB: scripts/db/vis_erp_db.sql (Updated DB)
-- Target Friend DB: vis_erp_db (10).sql
-- Generated Date: 2026-10-07
--
-- Summary of Changes:
--   1. Create `production_scraps` table with indexes & auto_increment.
--   2. Create `production_damaged_goods` table with indexes & auto_increment.
--   3. Add `customer_name` (VARCHAR(255)) to `invoice`.
--   4. Add `weight` (DECIMAL(15,2)) and `jst_number` (VARCHAR(100)) to `production_internal_issue_items`.
--   5. Add `jst_number` (VARCHAR(100)) to `stock_conversion_items`.
--   6. Backfill invoice customer names from `customers` table.
--   7. Backfill conversion-linked internal issue items (`jst_number`, `serial_no`, `weight`).
--
-- Safety & Compatibility:
--   - 100% Non-destructive: Existing table data and schemas are preserved.
--   - Idempotent: Uses `IF NOT EXISTS` for tables and columns.
--   - Fully compatible with MariaDB 10.4+ / MySQL 8.0+.
-- =============================================================================

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET foreign_key_checks = 0;

-- =============================================================================
-- SECTION 1: CREATE `production_scraps` TABLE
-- =============================================================================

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


-- =============================================================================
-- SECTION 2: CREATE `production_damaged_goods` TABLE
-- =============================================================================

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
-- SECTION 3: ADD MISSING COLUMNS TO EXISTING TABLES
-- =============================================================================

-- 3.1 `invoice`: Add customer_name
ALTER TABLE `invoice`
  ADD COLUMN IF NOT EXISTS `customer_name` varchar(255) DEFAULT NULL AFTER `customer_id`;

-- 3.2 `production_internal_issue_items`: Add weight and jst_number
ALTER TABLE `production_internal_issue_items`
  ADD COLUMN IF NOT EXISTS `weight` decimal(15,2) DEFAULT NULL AFTER `quantity_issued`,
  ADD COLUMN IF NOT EXISTS `jst_number` varchar(100) DEFAULT NULL AFTER `serial_no`;

-- 3.3 `stock_conversion_items`: Add jst_number
ALTER TABLE `stock_conversion_items`
  ADD COLUMN IF NOT EXISTS `jst_number` varchar(100) DEFAULT NULL AFTER `serial_number`;


-- =============================================================================
-- SECTION 4: DATA BACKFILL & SYNCHRONIZATION
-- =============================================================================

-- 4.1 Backfill customer_name on existing invoices from customers table
UPDATE `invoice` i
JOIN `customers` c ON i.customer_id = c.id
SET i.customer_name = c.customer_name
WHERE i.customer_name IS NULL OR i.customer_name = '';

-- 4.2 Backfill serial_no, jst_number, and weight for conversion-linked internal issue items
UPDATE production_internal_issue_items iii
JOIN production_internal_issues iid ON iii.iid_id = iid.id
JOIN stock_conversions sc ON (sc.iid_number = iid.iid_number OR iid.remarks LIKE CONCAT('%', sc.conversion_number, '%'))
JOIN stock_conversion_items sci ON (sci.conversion_id = sc.id AND (sci.created_stock_item_id = iii.stock_item_id OR sci.stock_number = (SELECT stock_number FROM stock_items WHERE id = iii.stock_item_id)))
SET 
  iii.jst_number = COALESCE(iii.jst_number, sci.jst_number),
  iii.serial_no = CASE 
    WHEN sci.serial_number IS NOT NULL AND (iii.serial_no = sci.jst_number OR iii.serial_no IS NULL OR iii.serial_no = '') THEN sci.serial_number 
    ELSE iii.serial_no 
  END,
  iii.weight = COALESCE(iii.weight, sci.weight);


-- =============================================================================
-- SECTION 5: RE-ENABLE CONSTRAINTS & COMMIT
-- =============================================================================

SET foreign_key_checks = 1;
COMMIT;
