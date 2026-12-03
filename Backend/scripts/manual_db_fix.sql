-- FINAL Manual SQL Update for VIS ERP
-- Run this in your phpMyAdmin SQL tab

-- 1. Add missing columns to the 'invoice' table
ALTER TABLE invoice
ADD invoice_type VARCHAR(50) DEFAULT 'Non-Tax Invoice',
ADD place_of_supply VARCHAR(100) NULL,
ADD date_of_delivery DATE NULL,
ADD supplier_tin VARCHAR(50) NULL,
ADD purchaser_tin VARCHAR(50) NULL,
ADD mode_of_payment VARCHAR(50) NULL,
ADD amount_in_words VARCHAR(512) NULL;

-- 2. Add missing column to the 'customers' table
ALTER TABLE customers
ADD tin_number VARCHAR(50) NULL;

-- 3. Ensure 'invoice_items' table is aligned
ALTER TABLE invoice_items
MODIFY uom VARCHAR(50) NULL,
MODIFY price DECIMAL(15, 2) DEFAULT 0.00,
MODIFY item_name VARCHAR(255) NOT NULL;
