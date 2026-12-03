-- Add columns for IRD Compliance

-- 1. Update Invoice Table
ALTER TABLE invoice
ADD COLUMN invoice_type VARCHAR(50) DEFAULT 'Non-Tax Invoice',
ADD COLUMN place_of_supply VARCHAR(100) NULL,
ADD COLUMN date_of_delivery DATE NULL,
ADD COLUMN supplier_tin VARCHAR(50) NULL,
ADD COLUMN purchaser_tin VARCHAR(50) NULL,
ADD COLUMN mode_of_payment VARCHAR(50) NULL,
ADD COLUMN vat_amount DECIMAL(15, 2) DEFAULT 0.00,
ADD COLUMN amount_in_words VARCHAR(512) NULL;

-- 2. Update Customer Table
ALTER TABLE customers
ADD COLUMN tin_number VARCHAR(50) NULL;
