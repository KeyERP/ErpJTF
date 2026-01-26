-- Phase 2 Migration: Special Discounts and Balance Orders

-- 1. Special Discounts Table
CREATE TABLE IF NOT EXISTS special_discounts (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    customer_id BIGINT UNSIGNED NULL,
    invoice_id BIGINT UNSIGNED NULL,
    discount_date DATE NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    reason TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT UNSIGNED NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX (customer_id),
    INDEX (invoice_id)
) ENGINE=InnoDB;

-- 2. Balance Orders Table (Backorders)
CREATE TABLE IF NOT EXISTS balance_orders (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    invoice_id BIGINT UNSIGNED NOT NULL,
    bo_number VARCHAR(50) NOT NULL UNIQUE,
    bo_date DATE NOT NULL,
    status ENUM('Pending', 'Partially Fulfilled', 'Closed') DEFAULT 'Pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT UNSIGNED NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX (invoice_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS balance_order_items (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    balance_order_id BIGINT UNSIGNED NOT NULL,
    item_id BIGINT UNSIGNED NOT NULL,
    item_name VARCHAR(255),
    quantity DECIMAL(15,2) NOT NULL,
    uom VARCHAR(50),
    FOREIGN KEY (balance_order_id) REFERENCES balance_orders(id) ON DELETE CASCADE,
    INDEX (item_id)
) ENGINE=InnoDB;

-- 3. Update Invoice items for Balance Order tracking (if not already present from phase 1)
-- Assuming Phase 1 migration was already run or intended to be run.
-- If Phase 1 was skipped, we should ensure the columns exist.
ALTER TABLE invoice_items 
ADD COLUMN IF NOT EXISTS delivered_qty DECIMAL(15,2) DEFAULT 0.00,
ADD COLUMN IF NOT EXISTS returned_qty DECIMAL(15,2) DEFAULT 0.00;

-- 4. Credit Note Enhancement for "Remaining Balance"
ALTER TABLE credit_notes
ADD COLUMN IF NOT EXISTS credit_note_type ENUM('Refund', 'Remaining Balance', 'Discount') DEFAULT 'Refund';
