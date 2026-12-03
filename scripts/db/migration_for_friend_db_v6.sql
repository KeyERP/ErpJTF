-- =============================================================================
-- DATABASE MIGRATION SCRIPT (v6) FOR FRIEND'S DATABASE
-- Source System DB File: scripts/db/vis_erp_db.sql (Updated DB)
-- Friend DB Target File: f:\vis_erp_db (9).sql
-- Generated Date: 2026-09-30
-- Purpose:
--   1. Add logistics and tracking columns to `stock_transfers`:
--      - `transfer_date` (DATE)
--      - `remarks` (TEXT)
--      - `lorry_number` (VARCHAR(100))
--      - `lorry_size` (VARCHAR(100))
--      - `driver_name` (VARCHAR(150))
--      - `batch_number` (VARCHAR(100))
--   2. Add batch, lot, serial, and location columns to `stock_transfer_items`:
--      - `batch_number` (VARCHAR(100))
--      - `lot_number` (VARCHAR(100))
--      - `serial_number` (VARCHAR(100))
--      - `from_location_id` (BIGINT(20) UNSIGNED)
--      - `to_location_id` (BIGINT(20) UNSIGNED)
--   3. Add performance index on location lookups in `stock_transfer_items`.
-- Safe & non-destructive: Preserves all existing records in friend's database.
-- =============================================================================

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET foreign_key_checks = 0;

-- =============================================================================
-- SECTION 1: UPDATE `stock_transfers` TABLE
-- =============================================================================

ALTER TABLE `stock_transfers`
  ADD COLUMN IF NOT EXISTS `transfer_date` date DEFAULT NULL AFTER `updated_at`,
  ADD COLUMN IF NOT EXISTS `remarks` text DEFAULT NULL AFTER `transfer_date`,
  ADD COLUMN IF NOT EXISTS `lorry_number` varchar(100) DEFAULT NULL AFTER `remarks`,
  ADD COLUMN IF NOT EXISTS `lorry_size` varchar(100) DEFAULT NULL AFTER `lorry_number`,
  ADD COLUMN IF NOT EXISTS `driver_name` varchar(150) DEFAULT NULL AFTER `lorry_size`,
  ADD COLUMN IF NOT EXISTS `batch_number` varchar(100) DEFAULT NULL AFTER `driver_name`;


-- =============================================================================
-- SECTION 2: UPDATE `stock_transfer_items` TABLE
-- =============================================================================

ALTER TABLE `stock_transfer_items`
  ADD COLUMN IF NOT EXISTS `batch_number` varchar(100) DEFAULT NULL AFTER `uom`,
  ADD COLUMN IF NOT EXISTS `lot_number` varchar(100) DEFAULT NULL AFTER `batch_number`,
  ADD COLUMN IF NOT EXISTS `serial_number` varchar(100) DEFAULT NULL AFTER `lot_number`,
  ADD COLUMN IF NOT EXISTS `from_location_id` bigint(20) UNSIGNED DEFAULT NULL AFTER `serial_number`,
  ADD COLUMN IF NOT EXISTS `to_location_id` bigint(20) UNSIGNED DEFAULT NULL AFTER `from_location_id`;


-- =============================================================================
-- SECTION 3: RE-ENABLE CONSTRAINTS & COMMIT
-- =============================================================================

SET foreign_key_checks = 1;
COMMIT;
