-- Demand and Distribution Module Tables
-- Prefix dd_ to avoid conflicts

-- 1. Demand Requests
CREATE TABLE IF NOT EXISTS `dd_requests` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `request_number` varchar(50) NOT NULL,
  `user_id` bigint(20) NOT NULL,
  `status` enum('Pending', 'Approved', 'Rejected', 'Delivered') DEFAULT 'Pending',
  `request_date` timestamp NOT NULL DEFAULT current_timestamp(),
  `notes` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `created_by` bigint(20) DEFAULT NULL,
  `updated_by` bigint(20) DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `request_number` (`request_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. Demand Request Items
CREATE TABLE IF NOT EXISTS `dd_request_items` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `request_id` int(11) NOT NULL,
  `item_id` bigint(20) UNSIGNED NOT NULL,
  `quantity` decimal(15,2) NOT NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `dd_request_items_ibfk_1` FOREIGN KEY (`request_id`) REFERENCES `dd_requests` (`id`) ON DELETE CASCADE,
  CONSTRAINT `dd_request_items_ibfk_2` FOREIGN KEY (`item_id`) REFERENCES `stock_items` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 3. Demand Distributions (Tracking)
CREATE TABLE IF NOT EXISTS `dd_distributions` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `request_id` int(11) NOT NULL,
  `tracking_number` varchar(100) DEFAULT NULL,
  `status` enum('Processing', 'Shipped', 'Delivered', 'Cancelled') DEFAULT 'Processing',
  `delivery_date` timestamp NULL DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  CONSTRAINT `dd_distributions_ibfk_1` FOREIGN KEY (`request_id`) REFERENCES `dd_requests` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
