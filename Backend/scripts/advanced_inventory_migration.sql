-- Advanced Inventory Control Management Migration
-- This script adds Lot/Serial tracking and new processes (Issue/Dispatch/Location).

-- 1. Create Locations table for granular tracking within Warehouses
CREATE TABLE IF NOT EXISTS `locations` (
  `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `warehouse_id` BIGINT UNSIGNED NOT NULL,
  `location_code` VARCHAR(50) NOT NULL,
  `location_name` VARCHAR(100) NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY `uq_warehouse_location` (`warehouse_id`, `location_code`)
) ENGINE=InnoDB;

-- 2. Update stock_balances to handle Lot, Serial, and Location
ALTER TABLE `stock_balances` 
  ADD COLUMN `lot_number` VARCHAR(100) NULL AFTER `location_id`,
  ADD COLUMN `batch_number` VARCHAR(100) NULL AFTER `lot_number`,
  ADD COLUMN `serial_number` VARCHAR(100) NULL AFTER `batch_number`,
  ADD COLUMN `expiry_date` DATE NULL AFTER `serial_number`,
  DROP INDEX `unique_stock`,
  ADD UNIQUE KEY `unique_stock_advanced` (`item_id`, `warehouse_id`, `location_id`, `lot_number`, `serial_number`);

-- 3. Update stock_transactions for flow tracking
ALTER TABLE `stock_transactions`
  ADD COLUMN `from_location_id` BIGINT UNSIGNED NULL AFTER `from_warehouse_id`,
  ADD COLUMN `to_location_id` BIGINT UNSIGNED NULL AFTER `to_warehouse_id`,
  ADD COLUMN `lot_number` VARCHAR(100) NULL AFTER `quantity`,
  ADD COLUMN `batch_number` VARCHAR(100) NULL AFTER `lot_number`,
  ADD COLUMN `serial_number` VARCHAR(100) NULL AFTER `batch_number`,
  ADD COLUMN `expiry_date` DATE NULL AFTER `serial_number`;

-- 4. Update GRN items for capturing Lot/Serial
ALTER TABLE `grn_items`
  ADD COLUMN `lot_number` VARCHAR(100) NULL AFTER `quantity`,
  ADD COLUMN `batch_number` VARCHAR(100) NULL AFTER `lot_number`,
  ADD COLUMN `serial_number` VARCHAR(100) NULL AFTER `batch_number`,
  ADD COLUMN `expiry_date` DATE NULL AFTER `serial_number`,
  ADD COLUMN `location_id` BIGINT UNSIGNED NULL AFTER `expiry_date`;

-- 5. Create Inventory Issue (Dispatch) process
CREATE TABLE IF NOT EXISTS `inventory_issues` (
  `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `issue_number` VARCHAR(50) NOT NULL UNIQUE,
  `issue_date` DATE NOT NULL,
  `warehouse_id` BIGINT UNSIGNED NOT NULL,
  `to_department_id` BIGINT UNSIGNED NULL,
  `to_customer_id` BIGINT UNSIGNED NULL,
  `issue_type` VARCHAR(50) DEFAULT 'INTERNAL' COMMENT 'INTERNAL, SALES, RETURN_TO_SUPPLIER',
  `status` TINYINT DEFAULT 1 COMMENT '1: Draft, 2: Approved, 3: Posted',
  `created_by` BIGINT UNSIGNED NULL,
  `updated_by` BIGINT UNSIGNED NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `inventory_issue_items` (
  `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `issue_id` BIGINT UNSIGNED NOT NULL,
  `item_id` BIGINT UNSIGNED NOT NULL,
  `quantity` DECIMAL(15, 2) NOT NULL,
  `uom` VARCHAR(50) NULL,
  `lot_number` VARCHAR(100) NULL,
  `serial_number` VARCHAR(100) NULL,
  `location_id` BIGINT UNSIGNED NULL,
  FOREIGN KEY (`issue_id`) REFERENCES `inventory_issues`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 6. Update Adjustments and Transfers for advanced tracking
ALTER TABLE `stock_adjustment_items`
  ADD COLUMN `lot_number` VARCHAR(100) NULL,
  ADD COLUMN `serial_number` VARCHAR(100) NULL,
  ADD COLUMN `location_id` BIGINT UNSIGNED NULL;

ALTER TABLE `stock_transfer_items`
  ADD COLUMN `lot_number` VARCHAR(100) NULL,
  ADD COLUMN `serial_number` VARCHAR(100) NULL,
  ADD COLUMN `from_location_id` BIGINT UNSIGNED NULL,
  ADD COLUMN `to_location_id` BIGINT UNSIGNED NULL;
