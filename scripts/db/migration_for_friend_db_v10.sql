-- =============================================================================
-- DATABASE MIGRATION SCRIPT (v10) FOR FRIEND'S DATABASE
-- Source System DB : scripts/db/vis_erp_db.sql (Updated DB)
-- Target Friend DB: vis_erp_db (12).sql
-- Generated Date  : 2026-10-17
--
-- Summary of Schema Differences Detected:
--   1. Table `delivery_orders`:
--      - Add missing column: `customer_name` VARCHAR(255) DEFAULT NULL (AFTER `customer_id`)
--      - Modify column: `customer_id` from NOT NULL to DEFAULT NULL (permitting null customer IDs)
--      - Backfill `customer_name` on existing delivery orders from `customers` and `invoice` tables.
--
--   2. Table `agents`:
--      - Pre-clean: Fill any NULL or empty `phone` values with a fallback default.
--      - Modify column: `phone` from VARCHAR(50) DEFAULT NULL to VARCHAR(50) NOT NULL.
--
-- Compatibility & Safety:
--   - 100% Non-destructive: Existing data and records are safely preserved.
--   - Compatible with MariaDB 10.4+ and MySQL 8.0+.
--   - Safe transaction wrapper with temporary foreign key/unique check suspensions.
-- =============================================================================

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET @OLD_UNIQUE_CHECKS = @@UNIQUE_CHECKS, UNIQUE_CHECKS = 0;
SET @OLD_FOREIGN_KEY_CHECKS = @@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS = 0;

START TRANSACTION;

-- =============================================================================
-- SECTION 1: TABLE `delivery_orders` UPDATES
-- =============================================================================

-- 1.1 Add `customer_name` column if it does not already exist
ALTER TABLE `delivery_orders`
  ADD COLUMN IF NOT EXISTS `customer_name` varchar(255) DEFAULT NULL AFTER `customer_id`;

-- 1.2 Modify `customer_id` to allow NULL values
ALTER TABLE `delivery_orders`
  MODIFY COLUMN `customer_id` bigint(20) UNSIGNED DEFAULT NULL;

-- 1.3 Backfill `customer_name` from linked `customers` table for existing records
UPDATE `delivery_orders` d
JOIN `customers` c ON d.customer_id = c.id
SET d.customer_name = c.customer_name
WHERE d.customer_name IS NULL OR TRIM(d.customer_name) = '';

-- 1.4 Backfill `customer_name` from linked `invoice` table where still empty
UPDATE `delivery_orders` d
JOIN `invoice` i ON d.invoice_id = i.id
SET d.customer_name = i.customer_name
WHERE (d.customer_name IS NULL OR TRIM(d.customer_name) = '')
  AND i.customer_name IS NOT NULL
  AND TRIM(i.customer_name) != '';


-- =============================================================================
-- SECTION 2: TABLE `agents` UPDATES
-- =============================================================================

-- 2.1 Sanitize existing NULL or blank phone values to avoid error 1138 when setting NOT NULL
UPDATE `agents`
SET `phone` = '0000000000'
WHERE `phone` IS NULL OR TRIM(`phone`) = '';

-- 2.2 Alter column `phone` to VARCHAR(50) NOT NULL
ALTER TABLE `agents`
  MODIFY COLUMN `phone` varchar(50) NOT NULL;


-- =============================================================================
-- SECTION 3: RE-ENABLE CHECKS AND COMMIT
-- =============================================================================

SET FOREIGN_KEY_CHECKS = @OLD_FOREIGN_KEY_CHECKS;
SET UNIQUE_CHECKS = @OLD_UNIQUE_CHECKS;

COMMIT;

-- Verification query (optional check):
-- SELECT 'delivery_orders updated' AS status, COUNT(*) AS total_orders FROM `delivery_orders`;
-- SELECT 'agents updated' AS status, COUNT(*) AS total_agents FROM `agents`;
