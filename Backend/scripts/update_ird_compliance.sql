-- IRD Compliance Schema Update
-- Run this in phpMyAdmin to update your existing tables

-- 1. Update Invoice Table
ALTER TABLE invoice
ADD COLUMN IF NOT EXISTS invoice_type VARCHAR(50) DEFAULT 'Non-Tax Invoice',
ADD COLUMN IF NOT EXISTS place_of_supply VARCHAR(100) NULL,
ADD COLUMN IF NOT EXISTS date_of_delivery DATE NULL,
ADD COLUMN IF NOT EXISTS supplier_tin VARCHAR(50) NULL,
ADD COLUMN IF NOT EXISTS purchaser_tin VARCHAR(50) NULL,
ADD COLUMN IF NOT EXISTS mode_of_payment VARCHAR(50) NULL,
ADD COLUMN IF NOT EXISTS amount_in_words VARCHAR(512) NULL;

-- 2. Update Customer Table
ALTER TABLE customers
ADD COLUMN IF NOT EXISTS tin_number VARCHAR(50) NULL;

-- 3. Ensure Invoice Items has correct fields
ALTER TABLE invoice_items
MODIFY COLUMN uom VARCHAR(50) NULL,
MODIFY COLUMN price DECIMAL(15, 2) DEFAULT 0.00,
MODIFY COLUMN item_name VARCHAR(255) NOT NULL;
