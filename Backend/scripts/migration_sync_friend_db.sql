-- ==============================================================================
-- VIS ERP SYSTEM - DATABASE MIGRATION SCRIPT
-- ==============================================================================
-- Source DB: Friend's Database (`vis_erp_db (6).sql`)
-- Target DB: Updated Database (`vis_erp_db (22).sql`)
-- Date: 2026-09-19
-- Description:
--   This script migrates the database schema from the friend's state to match
--   the updated VIS ERP schema without affecting or dropping any existing data.
-- ==============================================================================

USE `vis_erp_db`;

-- ------------------------------------------------------------------------------
-- 1. Table: `balance_orders`
-- Add `delivery_order_id` to link balance orders with delivery orders.
-- ------------------------------------------------------------------------------
ALTER TABLE `balance_orders`
  ADD COLUMN IF NOT EXISTS `delivery_order_id` bigint(20) UNSIGNED DEFAULT NULL AFTER `invoice_id`;

-- ------------------------------------------------------------------------------
-- 2. Table: `invoice_items`
-- Add warehouse and location tracking columns.
-- ------------------------------------------------------------------------------
ALTER TABLE `invoice_items`
  ADD COLUMN IF NOT EXISTS `warehouse_id` int(11) DEFAULT NULL AFTER `returned_qty`,
  ADD COLUMN IF NOT EXISTS `warehouse_name` varchar(255) DEFAULT NULL AFTER `warehouse_id`,
  ADD COLUMN IF NOT EXISTS `location_code` varchar(100) DEFAULT NULL AFTER `warehouse_name`,
  ADD COLUMN IF NOT EXISTS `location_name` varchar(255) DEFAULT NULL AFTER `location_code`;

-- ------------------------------------------------------------------------------
-- 3. Table: `production_fgrns`
-- Make `iid_id` and `job_order_id` nullable for flexible production flows.
-- ------------------------------------------------------------------------------
ALTER TABLE `production_fgrns`
  MODIFY COLUMN `iid_id` bigint(20) UNSIGNED DEFAULT NULL,
  MODIFY COLUMN `job_order_id` bigint(20) UNSIGNED DEFAULT NULL;

-- ------------------------------------------------------------------------------
-- 4. Table: `production_internal_issues`
-- Add `issued_date` and `issued_to` columns.
-- ------------------------------------------------------------------------------
ALTER TABLE `production_internal_issues`
  ADD COLUMN IF NOT EXISTS `issued_date` date DEFAULT NULL AFTER `updated_at`,
  ADD COLUMN IF NOT EXISTS `issued_to` varchar(255) DEFAULT NULL AFTER `issued_date`;

-- ------------------------------------------------------------------------------
-- 5. Table: `sales_order_items`
-- Add warehouse and location tracking columns.
-- ------------------------------------------------------------------------------
ALTER TABLE `sales_order_items`
  ADD COLUMN IF NOT EXISTS `warehouse_id` int(11) DEFAULT NULL AFTER `updated_at`,
  ADD COLUMN IF NOT EXISTS `warehouse_name` varchar(255) DEFAULT NULL AFTER `warehouse_id`,
  ADD COLUMN IF NOT EXISTS `location_code` varchar(100) DEFAULT NULL AFTER `warehouse_name`,
  ADD COLUMN IF NOT EXISTS `location_name` varchar(255) DEFAULT NULL AFTER `location_code`;

-- ------------------------------------------------------------------------------
-- 6. Table: `stock_items`
-- Add minimum selling price validation column `low_selling_price`.
-- ------------------------------------------------------------------------------
ALTER TABLE `stock_items`
  ADD COLUMN IF NOT EXISTS `low_selling_price` decimal(12,2) DEFAULT 0.00 AFTER `cost_price`;

-- ==============================================================================
-- End of Migration Script
-- ==============================================================================
