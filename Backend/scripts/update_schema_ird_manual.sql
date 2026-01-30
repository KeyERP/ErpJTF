-- SQL Script to update database for IRD Compliant Tax Invoice
-- Run this in your MySQL client (Workbench, phpMyAdmin, or CLI)

USE vis_erp_db; -- Ensure correct database is selected

-- 1. Add TIN Number to Customers
ALTER TABLE `customers` 
ADD COLUMN `tin_number` VARCHAR(50) DEFAULT NULL;

-- 2. Add New Columns to Invoice
-- We use separate statements to safely add columns (if they don't exist, ignore error or remove IF NOT EXISTS if using older MySQL)
-- MySQL 8.0+ supports IF NOT EXISTS for ADD COLUMN, but safe legacy way is just ADD and let it fail if exists (or check manually).
-- For this script, we assume columns might not exist.

ALTER TABLE `invoice` ADD COLUMN `invoice_type` VARCHAR(50) DEFAULT 'Non-Tax Invoice';
ALTER TABLE `invoice` ADD COLUMN `supplier_tin` VARCHAR(50) DEFAULT NULL;
ALTER TABLE `invoice` ADD COLUMN `purchaser_tin` VARCHAR(50) DEFAULT NULL;
ALTER TABLE `invoice` ADD COLUMN `place_of_supply` VARCHAR(100) DEFAULT NULL;
ALTER TABLE `invoice` ADD COLUMN `date_of_delivery` DATE DEFAULT NULL;
ALTER TABLE `invoice` ADD COLUMN `payment_mode` VARCHAR(50) DEFAULT NULL;
ALTER TABLE `invoice` ADD COLUMN `amount_in_words` VARCHAR(500) DEFAULT NULL;

-- Ensure standard columns exist (just in case)
ALTER TABLE `invoice` MODIFY COLUMN `vat_amount` DECIMAL(15,2) DEFAULT 0.00;
ALTER TABLE `invoice` MODIFY COLUMN `total_amount` DECIMAL(15,2) DEFAULT 0.00;
ALTER TABLE `invoice` MODIFY COLUMN `grand_total` DECIMAL(15,2) DEFAULT 0.00;

-- Verification
DESCRIBE invoice;
DESCRIBE customers;
