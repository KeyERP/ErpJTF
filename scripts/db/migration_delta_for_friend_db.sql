-- =============================================================================
-- DELTA MIGRATION SCRIPT FOR FRIEND'S DATABASE (APPLY ON TOP OF vis_erp_db (2).sql)
-- Target: vis_erp_db (2).sql (Already has the first migration applied)
-- Purpose: Complete the remaining 4 table column datatype updates safely.
-- =============================================================================

-- 1. UPDATE `employees` TABLE
-- Modify fleet_number to varchar(50)
ALTER TABLE `employees`
  MODIFY COLUMN `fleet_number` varchar(50) DEFAULT NULL;

-- 2. UPDATE `equipments` TABLE
-- Change equipment_type, power_source, and audit tracking columns from BIGINT to VARCHAR
ALTER TABLE `equipments`
  MODIFY COLUMN `equipment_type` varchar(100) DEFAULT NULL,
  MODIFY COLUMN `power_source` varchar(100) DEFAULT NULL,
  MODIFY COLUMN `created_by` varchar(255) DEFAULT NULL,
  MODIFY COLUMN `updated_by` varchar(255) DEFAULT NULL,
  MODIFY COLUMN `deleted_by` varchar(255) DEFAULT NULL;

-- 3. UPDATE `plants` TABLE
-- Change size and weight from DECIMAL(10,2) to VARCHAR(100)
ALTER TABLE `plants`
  MODIFY COLUMN `size` varchar(100) DEFAULT NULL,
  MODIFY COLUMN `weight` varchar(100) DEFAULT NULL;

-- 4. UPDATE `customer_credit_limit_logs` TABLE
-- Change audit user tracking columns from INT to VARCHAR(255)
ALTER TABLE `customer_credit_limit_logs`
  MODIFY COLUMN `created_by` varchar(255) DEFAULT NULL,
  MODIFY COLUMN `updated_by` varchar(255) DEFAULT NULL;
