-- Production System Tables Setup

-- 1. Job Orders
CREATE TABLE IF NOT EXISTS `production_job_orders` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `jo_number` varchar(50) NOT NULL UNIQUE,
  `demand_source` ENUM('Sales Order', 'Forecast', 'Manual') DEFAULT 'Manual',
  `reference_no` varchar(100) DEFAULT NULL,
  `stock_item_id` bigint(20) UNSIGNED NOT NULL,
  `quantity` decimal(15,2) NOT NULL,
  `uom` varchar(50) DEFAULT NULL,
  `status` varchar(50) DEFAULT 'Draft',
  `start_date` date DEFAULT NULL,
  `end_date` date DEFAULT NULL,
  `remarks` text DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `updated_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_by` bigint(20) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `deleted_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 2. Material Requests
CREATE TABLE IF NOT EXISTS `production_material_requests` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `mr_number` varchar(50) NOT NULL UNIQUE,
  `job_order_id` bigint(20) UNSIGNED NOT NULL,
  `status` varchar(50) DEFAULT 'Draft',
  `remarks` text DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `updated_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_by` bigint(20) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `deleted_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`job_order_id`) REFERENCES `production_job_orders`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 3. Material Request Items
CREATE TABLE IF NOT EXISTS `production_material_request_items` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `mr_id` bigint(20) UNSIGNED NOT NULL,
  `stock_item_id` bigint(20) UNSIGNED NOT NULL,
  `description` text DEFAULT NULL,
  `uom` varchar(50) DEFAULT NULL,
  `quantity` decimal(15,2) NOT NULL,
  `issued_quantity` decimal(15,2) DEFAULT 0.00,
  `serial_no` varchar(100) DEFAULT NULL,
  `lot_no` varchar(100) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  FOREIGN KEY (`mr_id`) REFERENCES `production_material_requests`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 4. Internal Issue Documents (IID)
CREATE TABLE IF NOT EXISTS `production_internal_issues` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `iid_number` varchar(50) NOT NULL UNIQUE,
  `mr_id` bigint(20) UNSIGNED NOT NULL,
  `job_order_id` bigint(20) UNSIGNED NOT NULL,
  `status` varchar(50) DEFAULT 'Issued',
  `warehouse_id` bigint(20) UNSIGNED DEFAULT NULL,
  `remarks` text DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  FOREIGN KEY (`mr_id`) REFERENCES `production_material_requests`(`id`),
  FOREIGN KEY (`job_order_id`) REFERENCES `production_job_orders`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 5. Internal Issue Items
CREATE TABLE IF NOT EXISTS `production_internal_issue_items` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `iid_id` bigint(20) UNSIGNED NOT NULL,
  `stock_item_id` bigint(20) UNSIGNED NOT NULL,
  `description` text DEFAULT NULL,
  `uom` varchar(50) DEFAULT NULL,
  `quantity_issued` decimal(15,2) NOT NULL,
  `serial_no` varchar(100) DEFAULT NULL,
  `lot_no` varchar(100) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  FOREIGN KEY (`iid_id`) REFERENCES `production_internal_issues`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 6. Finished Goods Receive Notes (FGRN)
CREATE TABLE IF NOT EXISTS `production_fgrns` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `fgrn_number` varchar(50) NOT NULL UNIQUE,
  `iid_id` bigint(20) UNSIGNED DEFAULT NULL,
  `job_order_id` bigint(20) UNSIGNED NOT NULL,
  `batch_no` varchar(100) DEFAULT NULL,
  `status` varchar(50) DEFAULT 'Received',
  `warehouse_id` bigint(20) UNSIGNED DEFAULT NULL,
  `remarks` text DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  FOREIGN KEY (`iid_id`) REFERENCES `production_internal_issues`(`id`),
  FOREIGN KEY (`job_order_id`) REFERENCES `production_job_orders`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 7. FGRN Items (Typically one per FGRN for the JOB's finished good)
CREATE TABLE IF NOT EXISTS `production_fgrn_items` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `fgrn_id` bigint(20) UNSIGNED NOT NULL,
  `stock_item_id` bigint(20) UNSIGNED NOT NULL,
  `description` text DEFAULT NULL,
  `uom` varchar(50) DEFAULT NULL,
  `quantity_produced` decimal(15,2) NOT NULL,
  `serial_no` varchar(100) DEFAULT NULL,
  `lot_no` varchar(100) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  FOREIGN KEY (`fgrn_id`) REFERENCES `production_fgrns`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
