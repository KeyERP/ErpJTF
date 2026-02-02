-- Migration v5: Advanced Logistics Flows
USE vis_erp_db;

-- 1. Dispatch Notes Table
CREATE TABLE IF NOT EXISTS `dispatch_notes` (
    `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `dn_number` VARCHAR(50) NOT NULL UNIQUE,
    `dn_date` DATE NOT NULL,
    `employee_id` BIGINT UNSIGNED NULL, -- Sales person
    `warehouse_id` BIGINT UNSIGNED NULL,
    `remarks` TEXT NULL,
    `status` ENUM('Open', 'Partial', 'Fulfilled', 'Cancelled') DEFAULT 'Open',
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    `deleted_at` TIMESTAMP NULL,
    INDEX (`status`),
    INDEX (`dn_date`)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `dispatch_note_items` (
    `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `dispatch_note_id` BIGINT UNSIGNED NOT NULL,
    `item_id` BIGINT UNSIGNED NOT NULL,
    `item_name` VARCHAR(255) NOT NULL,
    `quantity` DECIMAL(15, 2) NOT NULL,
    `delivered_qty` DECIMAL(15, 2) DEFAULT 0.00,
    `invoiced_qty` DECIMAL(15, 2) DEFAULT 0.00,
    `uom` VARCHAR(50) NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    `deleted_at` TIMESTAMP NULL,

    FOREIGN KEY (`dispatch_note_id`) REFERENCES `dispatch_notes`(`id`) ON DELETE CASCADE,
    INDEX (`item_id`)
) ENGINE=InnoDB;

-- 2. Enhance Delivery Orders
ALTER TABLE `delivery_orders` 
ADD COLUMN IF NOT EXISTS `dispatch_note_id` BIGINT UNSIGNED NULL,
ADD INDEX (`dispatch_note_id`);

ALTER TABLE `delivery_order_items_detail` 
ADD COLUMN IF NOT EXISTS `dispatch_note_item_id` BIGINT UNSIGNED NULL,
ADD INDEX (`dispatch_note_item_id`);

-- 3. Enhance Material Returns & Credit Notes
ALTER TABLE `credit_notes`
ADD COLUMN IF NOT EXISTS `return_id` BIGINT UNSIGNED NULL,
ADD INDEX (`return_id`);

-- 4. Enhance Invoices
ALTER TABLE `invoice`
ADD COLUMN IF NOT EXISTS `do_id` BIGINT UNSIGNED NULL,
ADD COLUMN IF NOT EXISTS `dispatch_note_id` BIGINT UNSIGNED NULL,
ADD INDEX (`do_id`),
ADD INDEX (`dispatch_note_id`);
