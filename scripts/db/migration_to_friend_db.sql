-- =============================================================================
-- DATABASE MIGRATION SCRIPT FOR FRIEND'S DATABASE
-- Source: vis_erp_db.sql (Your modified database schema)
-- Target: vis_erp_db (1).sql (Friend's database containing active records)
-- Purpose: Safely apply schema changes to friend's database without erasing data.
-- =============================================================================

-- IMPORTANT: Make a backup of the target database before running this script!
-- Command: mysqldump -u [username] -p [database_name] > backup_before_migration.sql

-- 1. UPDATE `employees` TABLE
-- Adds 38 new columns for Leave balance, Salary/Allowances/Deductions, Medical/Emergency details, Bank info, Photo, Qualifications & Experience.
ALTER TABLE `employees`
  ADD COLUMN `casual_leaves` int(11) DEFAULT 0 AFTER `is_active`,
  ADD COLUMN `medical_leaves` int(11) DEFAULT 0 AFTER `casual_leaves`,
  ADD COLUMN `other_leave_1` int(11) DEFAULT 0 AFTER `medical_leaves`,
  ADD COLUMN `other_leave_2` int(11) DEFAULT 0 AFTER `other_leave_1`,
  ADD COLUMN `basic_salary` varchar(50) DEFAULT NULL AFTER `other_leave_2`,
  ADD COLUMN `allowance_transport` varchar(50) DEFAULT NULL AFTER `basic_salary`,
  ADD COLUMN `allowance_food` varchar(50) DEFAULT NULL AFTER `allowance_transport`,
  ADD COLUMN `allowance_budget` varchar(50) DEFAULT NULL AFTER `allowance_food`,
  ADD COLUMN `incentive` varchar(50) DEFAULT NULL AFTER `allowance_budget`,
  ADD COLUMN `commission` varchar(50) DEFAULT NULL AFTER `incentive`,
  ADD COLUMN `fuel_allowance` varchar(50) DEFAULT NULL AFTER `commission`,
  ADD COLUMN `traveling_allowance` varchar(50) DEFAULT NULL AFTER `fuel_allowance`,
  ADD COLUMN `stationary_allowance` varchar(50) DEFAULT NULL AFTER `traveling_allowance`,
  ADD COLUMN `other_allowance_1` varchar(50) DEFAULT NULL AFTER `stationary_allowance`,
  ADD COLUMN `other_allowance_2` varchar(50) DEFAULT NULL AFTER `other_allowance_1`,
  ADD COLUMN `other_allowance_3` varchar(50) DEFAULT NULL AFTER `other_allowance_2`,
  ADD COLUMN `epf_deduction` varchar(50) DEFAULT NULL AFTER `other_allowance_3`,
  ADD COLUMN `tax_deduction` varchar(50) DEFAULT NULL AFTER `epf_deduction`,
  ADD COLUMN `net_payment` varchar(50) DEFAULT NULL AFTER `tax_deduction`,
  ADD COLUMN `blood_group` varchar(20) DEFAULT NULL AFTER `net_payment`,
  ADD COLUMN `food_allergies` varchar(255) DEFAULT NULL AFTER `blood_group`,
  ADD COLUMN `special_medical_care` varchar(255) DEFAULT NULL AFTER `food_allergies`,
  ADD COLUMN `emergency_contact_name` varchar(255) DEFAULT NULL AFTER `special_medical_care`,
  ADD COLUMN `emergency_contact_phone` varchar(50) DEFAULT NULL AFTER `emergency_contact_name`,
  ADD COLUMN `emergency_contact_relation` varchar(100) DEFAULT NULL AFTER `emergency_contact_phone`,
  ADD COLUMN `bank_name` varchar(255) DEFAULT NULL AFTER `emergency_contact_relation`,
  ADD COLUMN `bank_branch` varchar(255) DEFAULT NULL AFTER `bank_name`,
  ADD COLUMN `bank_account_type` varchar(50) DEFAULT NULL AFTER `bank_branch`,
  ADD COLUMN `bank_account_number` varchar(100) DEFAULT NULL AFTER `bank_account_type`,
  ADD COLUMN `employee_photo` longtext DEFAULT NULL AFTER `bank_account_number`,
  ADD COLUMN `academic_qualification_1` varchar(255) DEFAULT NULL AFTER `employee_photo`,
  ADD COLUMN `academic_qualification_2` varchar(255) DEFAULT NULL AFTER `academic_qualification_1`,
  ADD COLUMN `academic_qualification_3` varchar(255) DEFAULT NULL AFTER `academic_qualification_2`,
  ADD COLUMN `academic_qualification_4` varchar(255) DEFAULT NULL AFTER `academic_qualification_3`,
  ADD COLUMN `academic_qualification_5` varchar(255) DEFAULT NULL AFTER `academic_qualification_4`,
  ADD COLUMN `professional_qualification` varchar(255) DEFAULT NULL AFTER `academic_qualification_5`,
  ADD COLUMN `contract_type` varchar(50) DEFAULT NULL AFTER `professional_qualification`,
  ADD COLUMN `previous_experience` varchar(255) DEFAULT NULL AFTER `contract_type`;

-- 2. UPDATE `fleets` TABLE
-- Changes `loading_capacity` datatype from decimal(10,2) to varchar(50).
ALTER TABLE `fleets`
  MODIFY COLUMN `loading_capacity` varchar(50) DEFAULT NULL;

-- 3. UPDATE `suppliers` TABLE
-- Adds credit terms & address line 3, modifies registration/image types to varchar(255)/varchar(100).
ALTER TABLE `suppliers`
  MODIFY COLUMN `business_registration_image` varchar(255) DEFAULT NULL,
  MODIFY COLUMN `supplier_registration_type` varchar(100) DEFAULT NULL,
  ADD COLUMN `supplier_address_line3` varchar(255) DEFAULT NULL AFTER `supplier_address_line2`,
  MODIFY COLUMN `supplier_type` varchar(100) DEFAULT NULL,
  ADD COLUMN `supplier_payment_terms` varchar(255) DEFAULT NULL AFTER `supplier_bank_account_number`,
  ADD COLUMN `supplier_credit_limit` decimal(15,2) DEFAULT 0.00 AFTER `supplier_payment_terms`,
  ADD COLUMN `supplier_credit_period` int(11) DEFAULT 0 AFTER `supplier_credit_limit`;

-- OPTIONAL: Uncomment the following line ONLY if you explicitly want to drop the supplier_web_address column:
-- ALTER TABLE `suppliers` DROP COLUMN `supplier_web_address`;

-- 4. UPDATE `users` TABLE
-- Adds `permissions` JSON string storage and `must_change_password` flag.
ALTER TABLE `users`
  ADD COLUMN `permissions` longtext DEFAULT NULL AFTER `role`,
  ADD COLUMN `must_change_password` tinyint(1) DEFAULT 1 AFTER `permissions`;

-- 5. UPDATE `warehouses` TABLE
-- Changes dimensions (height, width, length, floor area) from decimal to varchar(50).
ALTER TABLE `warehouses`
  MODIFY COLUMN `warehouse_height` varchar(50) DEFAULT NULL,
  MODIFY COLUMN `warehouse_width` varchar(50) DEFAULT NULL,
  MODIFY COLUMN `warehouse_length` varchar(50) DEFAULT NULL,
  MODIFY COLUMN `warehouse_floor_area` varchar(50) DEFAULT NULL;
