-- =============================================================================
-- DATABASE MIGRATION SCRIPT (v4) FOR FRIEND'S DATABASE
-- Source System DB File: scripts/db/vis_erp_db.sql (Updated DB)
-- Friend DB Target File: g:\vis_erp_db (7).sql
-- Generated Date: 2026-09-23
-- Purpose: 
--   1. Create missing tables (`agents` and `agent_warehouses`) with full schema,
--      indexes, constraints, and auto-increment definitions.
--   2. Safely populate necessary agent accounts, dedicated agent warehouses,
--      and initial agent data using INSERT IGNORE.
-- =============================================================================

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET foreign_key_checks = 0;

-- =============================================================================
-- SECTION 1: SCHEMA MIGRATIONS (NEW TABLES & INDEXES)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1.1 Create `agents` Table
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `agents` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) NOT NULL,
  `agent_code` varchar(50) NOT NULL,
  `agent_name` varchar(255) NOT NULL,
  `phone` varchar(50) DEFAULT NULL,
  `nic` varchar(50) DEFAULT NULL,
  `vehicle_no` varchar(50) DEFAULT NULL,
  `commission_rate` decimal(5,2) DEFAULT 0.00,
  `address` text DEFAULT NULL,
  `status` enum('Active','Inactive','Suspended') DEFAULT 'Active',
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `updated_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_id` (`user_id`),
  UNIQUE KEY `agent_code` (`agent_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 1.2 Create `agent_warehouses` Table
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `agent_warehouses` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `agent_id` bigint(20) UNSIGNED NOT NULL,
  `warehouse_id` bigint(20) UNSIGNED NOT NULL,
  `is_primary` tinyint(1) DEFAULT 0,
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_agent_warehouse` (`agent_id`,`warehouse_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- =============================================================================
-- SECTION 2: SEED / MASTER DATA MIGRATION (USERS, WAREHOUSES & AGENTS)
-- Using INSERT IGNORE to ensure non-destructive and idempotent application.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 2.1 Add Agent User Account (Victor) if not exists
-- -----------------------------------------------------------------------------
INSERT IGNORE INTO `users` (`id`, `name`, `email`, `email_verified_at`, `password`, `remember_token`, `is_active`, `created_at`, `updated_at`, `role`, `permissions`, `must_change_password`, `deleted_at`, `created_by`, `updated_by`, `deleted_by`) VALUES
(343553, 'Victor', 'victor@gmail.com', NULL, '$2b$10$bZgnK6wUEVGkChS2CtYiwunBwxhoJr90smTdGVuvMkUn49lDWPThS', NULL, 1, '2026-09-22 05:28:59', '2026-09-22 07:15:48', 'agent', NULL, 0, NULL, 1, 343553, NULL);

-- -----------------------------------------------------------------------------
-- 2.2 Add Dedicated Agent Warehouses if not exist
-- -----------------------------------------------------------------------------
INSERT IGNORE INTO `warehouses` (`id`, `warehouse_code`, `warehouse_name`, `warehouse_description`, `warehouse_height`, `warehouse_length`, `warehouse_width`, `warehouse_capacity`, `warehouse_status`, `created_by`, `updated_by`, `deleted_by`, `deleted_at`, `created_at`, `updated_at`, `is_active`, `warehouse_layout_type`, `warehouse_layout_name`, `warehouse_row_count`, `warehouse_column_count`, `warehouse_bay_count`, `warehouse_shelf_count`) VALUES
(13, 'AWH-002', 'Agent: Victor Warehouse', 'Dedicated warehouse for Agent Victor', NULL, NULL, NULL, NULL, 1, 1, NULL, NULL, NULL, '2026-09-22 05:28:59', '2026-09-22 05:28:59', 1, NULL, NULL, 0, 0, 0, 0),
(14, 'AWH01', 'Agent: Victor Warehouse', 'Dedicated warehouse for Agent Victor', NULL, NULL, NULL, NULL, 1, 343553, NULL, NULL, NULL, '2026-09-22 07:13:43', '2026-09-22 07:13:43', 1, NULL, NULL, 0, 0, 0, 0);

-- -----------------------------------------------------------------------------
-- 2.3 Populate `agents` Records
-- -----------------------------------------------------------------------------
INSERT IGNORE INTO `agents` (`id`, `user_id`, `agent_code`, `agent_name`, `phone`, `nic`, `vehicle_no`, `commission_rate`, `address`, `status`, `created_by`, `updated_by`, `deleted_by`, `deleted_at`, `created_at`, `updated_at`) VALUES
(1, 343552, 'AGT-001', 'Kamal Perera (Test Agent)', '+94 77 987 6543', '199212345678', 'WP CAB-8899', 2.50, NULL, 'Active', NULL, NULL, NULL, NULL, '2026-09-21 08:11:38', '2026-09-21 08:11:38'),
(2, 343553, 'AGT-002', 'Victor', '0765778174', '199926600109', 'WP CBL 5376', 6.20, 'Ramakrishna Road, Colombo', 'Active', 1, 343553, NULL, NULL, '2026-09-22 05:28:59', '2026-09-22 07:15:48');

-- -----------------------------------------------------------------------------
-- 2.4 Populate `agent_warehouses` Mapping Records
-- -----------------------------------------------------------------------------
INSERT IGNORE INTO `agent_warehouses` (`id`, `agent_id`, `warehouse_id`, `is_primary`, `created_by`, `created_at`) VALUES
(1, 1, 1, 1, NULL, '2026-09-21 08:11:38'),
(2, 1, 2, 0, NULL, '2026-09-21 08:11:38'),
(6, 2, 14, 0, NULL, '2026-09-22 07:15:48'),
(7, 2, 13, 1, NULL, '2026-09-22 07:15:48'),
(8, 2, 12, 0, NULL, '2026-09-22 07:15:48');

-- Reset AUTO_INCREMENT values to ensure correct next IDs
ALTER TABLE `agents` AUTO_INCREMENT = 3;
ALTER TABLE `agent_warehouses` AUTO_INCREMENT = 9;

SET foreign_key_checks = 1;
COMMIT;
