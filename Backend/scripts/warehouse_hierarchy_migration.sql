-- Warehouse Hierarchy Migration Script
-- Creates 5-level location hierarchy: Warehouse -> Bay -> Row -> Rack -> Shelf
-- Date: 2026-05-25

-- 1. Create warehouse_bays table
CREATE TABLE IF NOT EXISTS `warehouse_bays` (
  `id` BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  `warehouse_id` BIGINT UNSIGNED NOT NULL,
  `bay_number` INT NOT NULL COMMENT 'Bay number (e.g., 01, 02, 03)',
  `bay_name` VARCHAR(100),
  `description` TEXT,
  `capacity` DECIMAL(15, 2) COMMENT 'Bay capacity in cubic meters or units',
  `is_active` TINYINT DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_by` BIGINT UNSIGNED,
  `updated_by` BIGINT UNSIGNED,
  `deleted_at` TIMESTAMP NULL,

  CONSTRAINT fk_warehouse_bays_warehouse FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses`(`id`),
  UNIQUE KEY `unique_warehouse_bay` (`warehouse_id`, `bay_number`),
  INDEX idx_warehouse_id (`warehouse_id`),
  INDEX idx_bay_number (`bay_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Create bay_rows table (rows within a bay)
CREATE TABLE IF NOT EXISTS `bay_rows` (
  `id` BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  `bay_id` BIGINT UNSIGNED NOT NULL,
  `row_number` INT NOT NULL COMMENT 'Row number within bay (e.g., 01, 02, 03)',
  `row_name` VARCHAR(100),
  `description` TEXT,
  `capacity` DECIMAL(15, 2) COMMENT 'Row capacity',
  `is_active` TINYINT DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_by` BIGINT UNSIGNED,
  `updated_by` BIGINT UNSIGNED,
  `deleted_at` TIMESTAMP NULL,

  CONSTRAINT fk_bay_rows_bay FOREIGN KEY (`bay_id`) REFERENCES `warehouse_bays`(`id`),
  UNIQUE KEY `unique_bay_row` (`bay_id`, `row_number`),
  INDEX idx_bay_id (`bay_id`),
  INDEX idx_row_number (`row_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Create row_racks table (racks within a row)
CREATE TABLE IF NOT EXISTS `row_racks` (
  `id` BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  `row_id` BIGINT UNSIGNED NOT NULL,
  `rack_number` INT NOT NULL COMMENT 'Rack number within row (e.g., 01, 02, 03)',
  `rack_name` VARCHAR(100),
  `description` TEXT,
  `capacity` DECIMAL(15, 2) COMMENT 'Rack capacity',
  `is_active` TINYINT DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_by` BIGINT UNSIGNED,
  `updated_by` BIGINT UNSIGNED,
  `deleted_at` TIMESTAMP NULL,

  CONSTRAINT fk_row_racks_row FOREIGN KEY (`row_id`) REFERENCES `bay_rows`(`id`),
  UNIQUE KEY `unique_row_rack` (`row_id`, `rack_number`),
  INDEX idx_row_id (`row_id`),
  INDEX idx_rack_number (`rack_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Create rack_shelves table (shelves within a rack)
CREATE TABLE IF NOT EXISTS `rack_shelves` (
  `id` BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  `rack_id` BIGINT UNSIGNED NOT NULL,
  `shelf_number` INT NOT NULL COMMENT 'Shelf number within rack (e.g., 01, 02, 03)',
  `shelf_name` VARCHAR(100),
  `description` TEXT,
  `capacity` DECIMAL(15, 2) COMMENT 'Shelf capacity',
  `is_active` TINYINT DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_by` BIGINT UNSIGNED,
  `updated_by` BIGINT UNSIGNED,
  `deleted_at` TIMESTAMP NULL,

  CONSTRAINT fk_rack_shelves_rack FOREIGN KEY (`rack_id`) REFERENCES `row_racks`(`id`),
  UNIQUE KEY `unique_rack_shelf` (`rack_id`, `shelf_number`),
  INDEX idx_rack_id (`rack_id`),
  INDEX idx_shelf_number (`shelf_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Modify locations table to support new hierarchy (if not already present)
ALTER TABLE `locations`
ADD COLUMN IF NOT EXISTS `bay_id` BIGINT UNSIGNED,
ADD COLUMN IF NOT EXISTS `row_id` BIGINT UNSIGNED,
ADD COLUMN IF NOT EXISTS `rack_id` BIGINT UNSIGNED,
ADD COLUMN IF NOT EXISTS `shelf_id` BIGINT UNSIGNED,
ADD COLUMN IF NOT EXISTS `location_code` VARCHAR(50) GENERATED ALWAYS AS (
  CONCAT(
    LPAD(COALESCE((SELECT `bay_number` FROM `warehouse_bays` WHERE `id` = `bay_id`), 0), 2, '0'), '-',
    LPAD(COALESCE((SELECT `row_number` FROM `bay_rows` WHERE `id` = `row_id`), 0), 2, '0'), '-',
    LPAD(COALESCE((SELECT `rack_number` FROM `row_racks` WHERE `id` = `rack_id`), 0), 2, '0'), '-',
    LPAD(COALESCE((SELECT `shelf_number` FROM `rack_shelves` WHERE `id` = `shelf_id`), 0), 2, '0')
  )
) STORED,
ADD INDEX IF NOT EXISTS idx_bay_id (`bay_id`),
ADD INDEX IF NOT EXISTS idx_row_id (`row_id`),
ADD INDEX IF NOT EXISTS idx_rack_id (`rack_id`),
ADD INDEX IF NOT EXISTS idx_shelf_id (`shelf_id`),
ADD INDEX IF NOT EXISTS idx_location_code (`location_code`),
ADD CONSTRAINT IF NOT EXISTS fk_locations_bay FOREIGN KEY (`bay_id`) REFERENCES `warehouse_bays`(`id`),
ADD CONSTRAINT IF NOT EXISTS fk_locations_row FOREIGN KEY (`row_id`) REFERENCES `bay_rows`(`id`),
ADD CONSTRAINT IF NOT EXISTS fk_locations_rack FOREIGN KEY (`rack_id`) REFERENCES `row_racks`(`id`),
ADD CONSTRAINT IF NOT EXISTS fk_locations_shelf FOREIGN KEY (`shelf_id`) REFERENCES `rack_shelves`(`id`);

-- 6. Add warehouse_number reference to warehouses if not present
ALTER TABLE `warehouses`
ADD COLUMN IF NOT EXISTS `warehouse_number` INT UNIQUE COMMENT 'Warehouse number for location code formatting (e.g., 01, 02)';

-- Sample data for testing (optional - comment out if not needed)
-- INSERT INTO `warehouse_bays` (`warehouse_id`, `bay_number`, `bay_name`)
-- SELECT id, 1, CONCAT('Bay-', id) FROM warehouses WHERE warehouse_id IS NULL LIMIT 1;
