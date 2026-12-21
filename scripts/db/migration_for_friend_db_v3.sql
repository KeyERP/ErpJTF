-- =============================================================================
-- DATABASE MIGRATION SCRIPT (v3) FOR FRIEND'S DATABASE
-- Source System DB File: scripts/db/vis_erp_db.sql
-- Friend DB Target File: scripts/vis_erp_db (3).sql
-- Date: 2026-08-21
-- Purpose: Safely apply missing schema columns/defaults and insert missing master & transactional records.
-- =============================================================================

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET foreign_key_checks = 0;

-- =============================================================================
-- SECTION 1: SCHEMA MIGRATIONS (MISSING COLUMNS & COLUMN DEFINITION FIXES)
-- =============================================================================

-- 1.1 Update `material_returns` Table
-- Add missing `warehouse_id` column if it does not already exist
ALTER TABLE `material_returns` 
  ADD COLUMN IF NOT EXISTS `warehouse_id` bigint(20) UNSIGNED DEFAULT NULL AFTER `customer_id`;

-- 1.2 Update `crm_purchase_requests` Table
-- Allow customer_id to have DEFAULT 0 matching system schema definition
ALTER TABLE `crm_purchase_requests` 
  MODIFY COLUMN `customer_id` int(11) DEFAULT 0;

-- Optional: Drop supplier_web_address column from `suppliers` if strict schema parity is required
-- (Uncomment if needed):
-- ALTER TABLE `suppliers` DROP COLUMN IF EXISTS `supplier_web_address`;

-- =============================================================================
-- SECTION 2: DATA & RECORDS MIGRATIONS (MISSING SEED & SYSTEM DATA)
-- =============================================================================

-- 2.1 Master / Seed Data: stock_item_classes (2 records)
INSERT IGNORE INTO `stock_item_classes` (`id`, `group_id`, `group_code`, `class_code`, `class_name`, `description`, `created_by`, `updated_by`, `deleted_by`, `deleted_at`, `created_at`, `updated_at`, `is_active`) VALUES
(1, 23, '43', '01', 'Centrifugal Pumps', NULL, 'Admin User', 'Admin User', NULL, NULL, '2026-08-18 09:51:40', '2026-08-18 09:51:40', 1),
(2, 52, '75', '01', 'Computer', 'Computer and Accessories', 'Suthan', 'Suthan', NULL, NULL, '2026-08-18 11:21:34', '2026-08-18 11:21:34', 1);

-- 2.2 Master / Seed Data: stock_item_subclasses (2 records)
INSERT IGNORE INTO `stock_item_subclasses` (`id`, `class_id`, `group_code`, `class_code`, `subclass_code`, `subclass_name`, `description`, `created_by`, `updated_by`, `deleted_by`, `deleted_at`, `created_at`, `updated_at`, `is_active`) VALUES
(1, 1, '43', '01', '01', 'High Pressure Multistage', NULL, 'Admin User', 'Admin User', NULL, NULL, '2026-08-18 09:51:40', '2026-08-18 09:51:40', 1),
(2, 2, '75', '01', '01', 'Mouse', '', 'Suthan', 'Suthan', NULL, NULL, '2026-08-18 11:21:48', '2026-08-18 11:21:48', 1);

-- 2.3 Missing User Records (4 records)
INSERT IGNORE INTO `users` (`id`, `name`, `email`, `email_verified_at`, `password`, `remember_token`, `is_active`, `created_at`, `updated_at`, `role`, `permissions`, `must_change_password`, `deleted_at`, `created_by`, `updated_by`, `deleted_by`) VALUES
(343542, 'New First Time Employee', 'force_change_1785149896359@example.com', NULL, '', NULL, 1, '2026-07-27 10:58:16', '2026-07-27 11:05:20', 'user', NULL, 0, NULL, NULL, NULL, NULL),
(343543, 'New First Time Employee', 'force_change_1785149939493@example.com', NULL, '', NULL, 1, '2026-07-27 10:58:59', '2026-07-27 11:05:20', 'user', NULL, 0, NULL, NULL, NULL, NULL),
(343548, 'Vaish', 'vaish@gmail.com', NULL, '$2b$10$7Fkzo/wcOD9Xaoa6nToJ4eOiVNl.zLt0.pHnFZcqJXrLFzdz8uOKK', NULL, 1, '2026-07-27 11:03:05', '2026-07-28 05:27:15', 'user', '{\"stock-item\":[\"view\",\"add\"],\"supplier\":[\"view\",\"add\"],\"customer\":[\"view\",\"add\"],\"fleet-registration\":[\"view\",\"add\"],\"equipment-registration\":[\"view\",\"add\"],\"plant-registration\":[\"view\",\"add\"],\"warehouse\":[\"view\",\"add\"],\"location\":[\"view\",\"add\"],\"section\":[\"view\",\"add\"],\"departments\":[\"view\",\"add\"],\"employee\":[\"view\",\"add\"],\"tax-creation\":[\"view\",\"add\"]}', 0, NULL, 1, 0, NULL),
(343551, 'Niru', 'niru@gmail.com', NULL, '$2b$10$gHjBwbiicv7EZFLQFhyGve5OE4Cs5xAEtB8igUUgzRNVErCGjoX26', NULL, 1, '2026-08-12 07:24:26', '2026-08-20 05:39:19', 'user', '{\"stock-item\":[\"view\",\"add\"],\"supplier\":[\"view\",\"add\"],\"customer\":[\"view\",\"add\"],\"fleet-registration\":[\"view\",\"add\"],\"equipment-registration\":[\"view\",\"add\"],\"plant-registration\":[\"view\",\"add\"],\"warehouse\":[\"view\",\"add\"],\"location\":[\"view\",\"add\"],\"section\":[\"view\",\"add\"],\"departments\":[\"view\",\"add\"],\"employee\":[\"view\",\"add\"],\"tax-creation\":[\"view\",\"add\"],\"users\":[\"view\",\"add\"]}', 0, NULL, 1, 1, NULL);

-- 2.4 Missing Employee Records (3 records)
INSERT IGNORE INTO `employees` (`id`, `employee_reg_no`, `employee_epf_no`, `employee_fullname`, `employee_name_with_initial`, `residential_address_line1`, `residential_address_line2`, `postal_address_line1`, `postal_address_line2`, `date_of_birth`, `gender`, `civil_status`, `employee_nic_no`, `employee_mobile_number`, `employee_residential_phone_number`, `employee_email`, `employee_type_id`, `section_id`, `department_id`, `join_date`, `last_date`, `designation`, `remark`, `role_id`, `responsibility`, `fleet_number`, `employee_status`, `created_by`, `updated_by`, `deleted_by`, `deleted_at`, `created_at`, `updated_at`, `is_active`, `casual_leaves`, `medical_leaves`, `other_leave_1`, `other_leave_2`, `basic_salary`, `allowance_transport`, `allowance_food`, `allowance_budget`, `incentive`, `commission`, `fuel_allowance`, `traveling_allowance`, `stationary_allowance`, `other_allowance_1`, `other_allowance_2`, `other_allowance_3`, `epf_deduction`, `tax_deduction`, `net_payment`, `blood_group`, `food_allergies`, `special_medical_care`, `emergency_contact_name`, `emergency_contact_phone`, `emergency_contact_relation`, `bank_name`, `bank_branch`, `bank_account_type`, `bank_account_number`, `employee_photo`, `academic_qualification_1`, `academic_qualification_2`, `academic_qualification_3`, `academic_qualification_4`, `academic_qualification_5`, `professional_qualification`, `contract_type`, `previous_experience`) VALUES
(9, 'EMP-DUP-1785152775151', 'EPF-1785152775066', 'Duplicate EPF Test', 'D. Test', '12 Test St', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 1, 1, 1, NULL, NULL, '2026-07-27 11:46:15', '2026-07-27 11:46:15', 1, 0, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
(10, 'EMP-DUP-NIC-1785152775160', NULL, 'Duplicate NIC Test', 'D. NIC', '12 Test St', NULL, NULL, NULL, NULL, NULL, NULL, 'NIC1785152775066', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 1, 1, 1, NULL, NULL, '2026-07-27 11:46:15', '2026-07-27 11:46:15', 1, 0, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
(12, 'EMP-1785152775162', 'EPF-TEST-999', 'Emp 2', 'E. 2', 'Address 2', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 1, 1, 1, NULL, NULL, '2026-07-27 11:46:31', '2026-07-27 11:46:31', 1, 0, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL);

-- 2.5 Missing Location Records (1 records)
INSERT IGNORE INTO `locations` (`id`, `warehouse_id`, `location_code`, `location_name`, `is_active`, `created_at`, `updated_at`, `bay_code`, `row_code`, `rack_code`, `shelf_code`) VALUES
(2, 1, 'LOC-A2', 'Zone A - Rack 2', 1, '2026-04-06 04:48:24', '2026-04-06 04:48:24', NULL, NULL, NULL, NULL);

-- 2.6 Missing Fleet Records (1 records)
INSERT IGNORE INTO `fleets` (`id`, `fleet_number`, `fleet_name`, `fleet_registration_number`, `fleet_model_manufacture`, `category_of_fleet`, `current_meter_reading`, `type_of_fuel_consumption`, `loading_capacity`, `fleet_type`, `make`, `model`, `fleet_manufacture_year`, `colour`, `engine_capacity`, `engine_number`, `chassis_number`, `tax_period_from`, `tax_period_to`, `paid_amount`, `insured_company`, `insurance_policy`, `insurance_start_date`, `insurance_expire_date`, `amount`, `fleet_registration_status`, `created_by`, `updated_by`, `deleted_by`, `deleted`, `deleted_at`, `is_active`) VALUES
(21, '22', 'Hiace Van', 'PF-9495', 'Toyota', 'Van', 2578, 'Diesel', '5000', 'Van', '2012', '172', 2013, 'white', '2000', '200346638', 'MJH-40024-SH', '2026-08-12', '2027-08-12', 2000.00, 'SLIC', 'Custom', '2026-08-12', '2027-08-12', 4500.00, 'Active', 0, 0, NULL, 0, NULL, 1);

-- 2.7 Missing Customer Credit Limit Log Records (1 records)
INSERT IGNORE INTO `customer_credit_limit_logs` (`id`, `customer_code`, `customer_name`, `credit_limit`, `created_by`, `created_at`, `updated_at`, `deleted_at`, `is_active`, `updated_by`, `deleted_by`) VALUES
(4, 'Sanduni', 'Sanduni', 40000.00, 'Suthan', '2026-08-17 10:14:39', '2026-08-17 10:14:39', NULL, 1, NULL, NULL);

-- 2.8 Missing Payment Line Records (5 records)
INSERT IGNORE INTO `payment_lines` (`id`, `deposit_id`, `invoice_id`, `allocated_amount`, `created_by`, `updated_by`, `deleted_by`, `created_at`, `updated_at`, `deleted_at`) VALUES
(8, 2, 8, 100000.00, NULL, NULL, NULL, '2026-08-05 06:40:41', '2026-08-05 06:40:41', NULL),
(9, 2, 14, 300000.00, NULL, NULL, NULL, '2026-08-05 06:40:41', '2026-08-05 06:40:41', NULL),
(10, 2, 17, 400000.00, NULL, NULL, NULL, '2026-08-05 06:40:41', '2026-08-05 06:40:41', NULL),
(11, 3, 27, 700000.00, NULL, NULL, NULL, '2026-08-05 06:45:57', '2026-08-05 06:45:57', NULL),
(12, 3, 28, 800000.00, NULL, NULL, NULL, '2026-08-05 06:45:57', '2026-08-05 06:45:57', NULL);

-- 2.9 Missing Balance Order Item Records (10 records)
INSERT IGNORE INTO `balance_order_items` (`id`, `balance_order_id`, `item_id`, `item_name`, `quantity`, `uom`, `deleted_at`, `delivered_qty`) VALUES
(1, 1, 1, 'the way', 4.00, '45', NULL, 0.00),
(2, 1, 2, 'swert', 3.00, 'kg', NULL, 0.00),
(3, 2, 1, 'the way', 3.00, '45', NULL, 0.00),
(4, 2, 2, 'swert', 4.00, 'kg', NULL, 0.00),
(5, 3, 1, 'the way', 10.00, '45', NULL, 0.00),
(6, 3, 2, 'swert', 4.00, 'kg', NULL, 0.00),
(7, 4, 135, 'Air Filter, P5104005', 3.00, 'Each', NULL, 0.00),
(8, 4, 339, 'Compressor Oil, VDL68', 1.00, 'Liter', NULL, 0.00),
(9, 4, 437, 'Indicator Bulb, blue, 220V', 10.00, 'Each', NULL, 0.00),
(10, 5, 185, 'Battery, 6V', 10.00, 'Each', NULL, 0.00);

-- 2.10 Missing CRM Request Item Records (4 records)
INSERT IGNORE INTO `crm_request_items` (`id`, `request_id`, `item_id`, `quantity`, `quoted_price`, `final_price`, `created_by`, `updated_by`, `deleted_by`, `created_at`, `updated_at`, `deleted_at`) VALUES
(50, 31, 152, 1.00, 2000.00, 2000.00, NULL, NULL, NULL, '2026-08-19 11:21:12', '2026-08-19 11:21:12', NULL),
(51, 32, 133, 1.00, 3000.00, 3000.00, NULL, NULL, NULL, '2026-08-19 11:23:42', '2026-08-19 11:23:42', NULL),
(52, 32, 152, 1.00, 2000.00, 2000.00, NULL, NULL, NULL, '2026-08-19 11:23:42', '2026-08-19 11:23:42', NULL),
(53, 32, 354, 1.00, 2000.00, 2000.00, NULL, NULL, NULL, '2026-08-19 11:23:42', '2026-08-19 11:23:42', NULL);

-- 2.11 Missing GRN Header Records (1 records)
INSERT IGNORE INTO `grn_header` (`id`, `grn_number`, `supplier_id`, `warehouse_id`, `po_number`, `grn_date`, `status`, `created_by`, `updated_by`, `deleted_by`, `deleted_at`, `is_active`, `created_at`, `updated_at`) VALUES
(52, 'RET-GRN-147401', 5, NULL, 'RET-PO', '2026-08-20', 1, NULL, NULL, NULL, NULL, 1, '2026-08-20 09:45:47', '2026-08-20 09:45:47');

-- 2.12 Missing Invoice Applied Tax Records (2 records)
INSERT IGNORE INTO `invoice_applied_taxes` (`id`, `invoice_id`, `tax_id`, `tax_name`, `tax_rate`, `tax_amount`, `created_at`) VALUES
(15, 62, 3, 'July tax', 15.00, 150.00, '2026-08-21 07:27:17'),
(16, 63, 2, 'New tax ', 5.00, 50.00, '2026-08-21 07:27:58');

-- 2.13 Missing Invoice Item Records (7 records)
INSERT IGNORE INTO `invoice_items` (`id`, `invoice_id`, `item_id`, `item_name`, `quantity`, `uom`, `price`, `discount_percentage`, `discount_amount`, `total`, `deleted_at`, `is_active`, `updated_by`, `deleted_by`, `delivered_qty`, `returned_qty`) VALUES
(270, 51, 9, 'GI Coil, 0.7 MM x 62 MM', 1.00, 'Kg', 1000.00, 0.00, 0.00, 1000.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(278, 53, 9, 'GI Coil, 0.7 MM x 62 MM', 1.00, 'Kg', 1000.00, 0.00, 0.00, 1000.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(279, 53, 57, 'HR Coil, 2.8 MM x 196 MM', 1.00, 'Kg', 1000.00, 0.00, 0.00, 1000.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(280, 53, 133, 'Air Filter, A1126', 1.00, 'Each', 2000.00, 0.00, 0.00, 2000.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(281, 55, 673, 'V-Belt, A117', 1.00, 'Each', 2000.00, 0.00, 0.00, 2000.00, NULL, 1, NULL, NULL, 0.00, 2.00),
(282, 55, 185, 'Battery, 6V', 1.00, 'Each', 2000.00, 0.00, 0.00, 2000.00, NULL, 1, NULL, NULL, 0.00, 2.00),
(283, 59, 133, 'Air Filter, A1126', 1.00, 'Each', 3000.00, 0.00, 0.00, 3000.00, NULL, 1, NULL, NULL, 0.00, 0.00);

-- 2.14 Missing Material Return Records (1 records)
INSERT IGNORE INTO `material_returns` (`id`, `invoice_id`, `do_id`, `return_date`, `return_number`, `remarks`, `created_at`, `created_by`, `updated_by`, `deleted_by`, `deleted_at`, `customer_id`, `warehouse_id`) VALUES
(7, 40, 10, '2026-08-21', 'SLR-000007', 'Expired ', '2026-08-21 05:38:46', NULL, NULL, NULL, NULL, 1, 4);

-- =============================================================================
-- SECTION 3: TRANSACTION COMMIT & RE-ENABLE FOREIGN KEYS
-- =============================================================================

SET foreign_key_checks = 1;
COMMIT;

-- =============================================================================
-- END OF MIGRATION SCRIPT
-- =============================================================================
