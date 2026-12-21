CREATE TABLE IF NOT EXISTS `demand_forecasts` (
  `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `forecast_period` VARCHAR(20) NOT NULL COMMENT 'e.g., 2026-M04 or Q2-2026',
  `item_id` BIGINT UNSIGNED NOT NULL,
  `warehouse_id` BIGINT UNSIGNED NOT NULL,
  
  `past_consumption_qty` DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  `reorder_level_qty` DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  `customer_demand_qty` DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  
  `planner_manual_qty` DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  `system_suggested_qty` DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  `final_adjusted_qty` DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  
  `current_stock` DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  `pending_po_qty` DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  `pending_wo_qty` DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  
  `status` ENUM('Draft', 'Pending Approval', 'Approved', 'Converted', 'Rejected') DEFAULT 'Draft',
  `remarks` TEXT NULL,
  
  `created_by` BIGINT UNSIGNED NULL,
  `updated_by` BIGINT UNSIGNED NULL,
  `approved_by` BIGINT UNSIGNED NULL,
  
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  UNIQUE KEY `unique_forecast_period` (`forecast_period`, `item_id`, `warehouse_id`)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `demand_forecast_approvals` (
  `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `forecast_id` BIGINT UNSIGNED NOT NULL,
  `action` VARCHAR(50) NOT NULL COMMENT 'SUBMITTED, APPROVED, REJECTED, CONVERTED',
  `action_by` BIGINT UNSIGNED NOT NULL,
  `comments` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`forecast_id`) REFERENCES `demand_forecasts`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;
