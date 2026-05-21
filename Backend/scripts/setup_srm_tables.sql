-- Run this to set up all SRM tables and fix any missing constraints

-- 1. Create main supply requests table
CREATE TABLE IF NOT EXISTS `srm_supply_requests` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `request_number` VARCHAR(50) NOT NULL,
  `supplier_id` INT(11) NOT NULL,
  `date_needed` DATE NOT NULL,
  `priority` VARCHAR(20) DEFAULT 'Normal',
  `status` VARCHAR(20) DEFAULT 'Pending',
  `remarks` TEXT,
  `total_amount` DECIMAL(15,2) DEFAULT 0,
  `created_by` INT(11) DEFAULT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_by` INT(11) DEFAULT NULL,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_by` INT(11) DEFAULT NULL,
  `deleted_at` DATETIME DEFAULT NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  PRIMARY KEY (`id`)
);

-- 2. Create request items table
CREATE TABLE IF NOT EXISTS `srm_request_items` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `request_id` INT(11) NOT NULL,
  `item_id` INT(11) NOT NULL,
  `quantity` DECIMAL(15,2) NOT NULL,
  `uom` VARCHAR(50),
  `quoted_price` DECIMAL(15,2) DEFAULT 0,
  `final_price` DECIMAL(15,2) DEFAULT 0,
  `description` TEXT,
  PRIMARY KEY (`id`)
);

-- 3. Create catalog items table (with UNIQUE constraint for ON DUPLICATE KEY UPDATE)
CREATE TABLE IF NOT EXISTS `srm_catalog_items` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `supplier_id` INT(11) NOT NULL,
  `item_id` INT(11) NOT NULL,
  `show_price` TINYINT(1) DEFAULT 1,
  `show_qty` TINYINT(1) DEFAULT 1,
  `override_qty_default` INT DEFAULT NULL,
  `price` DECIMAL(15,2) DEFAULT NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_catalog_item_supplier` (`item_id`, `supplier_id`)
);

-- 4. Create SRM price/discount rules table
CREATE TABLE IF NOT EXISTS `srm_rules` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `supplier_id` INT(11) DEFAULT NULL,
  `item_category_id` INT(11) DEFAULT NULL,
  `discount_percent` DECIMAL(5,2) DEFAULT 0,
  `markup_percent` DECIMAL(5,2) DEFAULT 0,
  `is_active` TINYINT(1) DEFAULT 1,
  PRIMARY KEY (`id`)
);

-- 5. Add missing columns if tables already exist
ALTER TABLE `srm_supply_requests`
  ADD COLUMN IF NOT EXISTS `total_amount` DECIMAL(15,2) DEFAULT 0;

ALTER TABLE `srm_request_items`
  ADD COLUMN IF NOT EXISTS `quoted_price` DECIMAL(15,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS `final_price` DECIMAL(15,2) DEFAULT 0;

-- 6. Add unique constraint to catalog items if not already present
-- (Safe to run even if it already exists)
ALTER TABLE `srm_catalog_items`
  ADD UNIQUE IF NOT EXISTS `uq_catalog_item_supplier` (`item_id`, `supplier_id`);
