-- Add audit and soft delete columns to inventory tables

ALTER TABLE `stock_balances` 
ADD COLUMN `created_by` BIGINT UNSIGNED DEFAULT NULL AFTER `qty_reserved`,
ADD COLUMN `updated_by` BIGINT UNSIGNED DEFAULT NULL AFTER `created_by`,
ADD COLUMN `deleted_by` BIGINT UNSIGNED DEFAULT NULL AFTER `updated_by`,
ADD COLUMN `deleted_at` TIMESTAMP NULL DEFAULT NULL AFTER `deleted_by`,
ADD COLUMN `is_active` TINYINT(1) DEFAULT 1 AFTER `deleted_at`;

ALTER TABLE `stock_transactions` 
ADD COLUMN `updated_by` BIGINT UNSIGNED DEFAULT NULL AFTER `created_by`,
ADD COLUMN `deleted_by` BIGINT UNSIGNED DEFAULT NULL AFTER `updated_by`,
ADD COLUMN `deleted_at` TIMESTAMP NULL DEFAULT NULL AFTER `deleted_by`,
ADD COLUMN `is_active` TINYINT(1) DEFAULT 1 AFTER `deleted_at`;

ALTER TABLE `grn_header` 
ADD COLUMN `deleted_by` BIGINT UNSIGNED DEFAULT NULL AFTER `updated_by`,
ADD COLUMN `deleted_at` TIMESTAMP NULL DEFAULT NULL AFTER `deleted_by`,
ADD COLUMN `is_active` TINYINT(1) DEFAULT 1 AFTER `deleted_at`;

ALTER TABLE `stock_adjustments` 
ADD COLUMN `updated_by` BIGINT UNSIGNED DEFAULT NULL AFTER `created_by`,
ADD COLUMN `deleted_by` BIGINT UNSIGNED DEFAULT NULL AFTER `updated_by`,
ADD COLUMN `deleted_at` TIMESTAMP NULL DEFAULT NULL AFTER `deleted_by`,
ADD COLUMN `is_active` TINYINT(1) DEFAULT 1 AFTER `deleted_at`;

ALTER TABLE `stock_transfers` 
ADD COLUMN `updated_by` BIGINT UNSIGNED DEFAULT NULL AFTER `created_by`,
ADD COLUMN `deleted_by` BIGINT UNSIGNED DEFAULT NULL AFTER `updated_by`,
ADD COLUMN `deleted_at` TIMESTAMP NULL DEFAULT NULL AFTER `deleted_by`,
ADD COLUMN `is_active` TINYINT(1) DEFAULT 1 AFTER `deleted_at`;
