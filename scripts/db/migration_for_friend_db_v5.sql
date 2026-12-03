-- =============================================================================
-- DATABASE MIGRATION SCRIPT (v5) FOR FRIEND'S DATABASE
-- Source System DB File: scripts/db/vis_erp_db.sql (Updated DB)
-- Friend DB Target File: vis_erp_db (8).sql
-- Generated Date: 2026-09-25
-- Purpose:
--   1. Create `stock_conversions` table for Stock Conversion / Coil Slitting module.
--   2. Create `stock_conversion_items` table with foreign key cascading.
--   3. Modify `production_internal_issues.mr_id` to allow NULL values (flexible flow).
-- =============================================================================

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET foreign_key_checks = 0;

-- =============================================================================
-- SECTION 1: CREATE NEW TABLES FOR STOCK CONVERSION MODULE
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1.1 Create `stock_conversions` Table
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `stock_conversions` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `conversion_number` varchar(50) NOT NULL,
  `conversion_date` date NOT NULL,
  `warehouse_id` bigint(20) UNSIGNED DEFAULT NULL,
  `po_number` varchar(100) DEFAULT NULL,
  `grn_number` varchar(100) DEFAULT NULL,
  `source_item_id` bigint(20) UNSIGNED DEFAULT NULL,
  `source_stock_number` varchar(100) NOT NULL,
  `source_description` text DEFAULT NULL,
  `source_uom` varchar(50) DEFAULT NULL,
  `source_weight` decimal(15,2) DEFAULT 0.00,
  `source_original_serial` varchar(100) DEFAULT NULL,
  `source_transformed_serial` varchar(100) DEFAULT NULL,
  `source_lot_number` varchar(100) DEFAULT NULL,
  `split_count` int(11) NOT NULL DEFAULT 4,
  `extension_pattern` varchar(50) DEFAULT '/{n}',
  `total_output_weight` decimal(15,2) DEFAULT 0.00,
  `scrap_weight` decimal(15,2) DEFAULT 0.00,
  `status` varchar(50) DEFAULT 'Converted',
  `iid_number` varchar(100) DEFAULT NULL,
  `remarks` text DEFAULT NULL,
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `conversion_number` (`conversion_number`),
  KEY `idx_warehouse_id` (`warehouse_id`),
  KEY `idx_source_item_id` (`source_item_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- -----------------------------------------------------------------------------
-- 1.2 Create `stock_conversion_items` Table
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `stock_conversion_items` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `conversion_id` bigint(20) UNSIGNED NOT NULL,
  `item_index` int(11) NOT NULL,
  `stock_number` varchar(100) NOT NULL,
  `description` text DEFAULT NULL,
  `uom` varchar(50) DEFAULT NULL,
  `weight` decimal(15,2) DEFAULT 0.00,
  `serial_number` varchar(100) NOT NULL,
  `jst_number` varchar(100) DEFAULT NULL,
  `lot_number` varchar(100) DEFAULT NULL,
  `created_stock_item_id` bigint(20) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `conversion_id` (`conversion_id`),
  KEY `idx_created_stock_item_id` (`created_stock_item_id`),
  CONSTRAINT `stock_conversion_items_ibfk_1` FOREIGN KEY (`conversion_id`) REFERENCES `stock_conversions` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;


-- =============================================================================
-- SECTION 2: COLUMN MODIFICATIONS IN EXISTING TABLES
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 2.1 Update `production_internal_issues`: Make `mr_id` Nullable
-- -----------------------------------------------------------------------------
ALTER TABLE `production_internal_issues`
  MODIFY COLUMN `mr_id` bigint(20) UNSIGNED DEFAULT NULL;


-- =============================================================================
-- SECTION 3: RE-ENABLE CONSTRAINTS & COMMIT
-- =============================================================================
SET foreign_key_checks = 1;
COMMIT;
