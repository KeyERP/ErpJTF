-- Migration script for Advanced Taxes and VAT Toggle
USE vis_erp_db;

-- 1. Add include_vat column to invoice table
SET @dbname = 'vis_erp_db';
SET @tablename = 'invoice';
SET @columnname = 'include_vat';
SET @preparedStatement = (SELECT IF(
  (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
   WHERE TABLE_SCHEMA = @dbname
     AND TABLE_NAME = @tablename
     AND COLUMN_NAME = @columnname
  ) > 0,
  'SELECT 1',
  'ALTER TABLE invoice ADD COLUMN include_vat TINYINT(1) DEFAULT 1'
));
PREPARE stmt FROM @preparedStatement;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 2. Create junction table for applied taxes on invoices
CREATE TABLE IF NOT EXISTS invoice_applied_taxes (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    invoice_id INT(11) NOT NULL, -- Matches invoice.id (int(11))
    tax_id BIGINT UNSIGNED NOT NULL, -- Matches taxes.id (bigint(20) unsigned)
    tax_name VARCHAR(255) NOT NULL,
    tax_rate DECIMAL(6,2) NOT NULL,
    tax_amount DECIMAL(15,2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (invoice_id) REFERENCES invoice(id) ON DELETE CASCADE,
    FOREIGN KEY (tax_id) REFERENCES taxes(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
