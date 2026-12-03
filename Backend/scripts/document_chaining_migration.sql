-- Phase 1 Migration: ERP Document Chaining & Stock Management
-- Run this in your phpMyAdmin SQL tab to enable workflow tracking

-- 1. Update Invoice Table for Delivery Tracking
ALTER TABLE invoice 
ADD COLUMN IF NOT EXISTS delivery_status ENUM('Open', 'Partial', 'Fulfilled') DEFAULT 'Open',
ADD INDEX (delivery_status);

-- 2. Update Invoice Items for Quantity Tracking
ALTER TABLE invoice_items 
ADD COLUMN IF NOT EXISTS delivered_qty DECIMAL(15,2) DEFAULT 0.00,
ADD COLUMN IF NOT EXISTS returned_qty DECIMAL(15,2) DEFAULT 0.00;

-- 3. Link Delivery Orders back to Invoices
ALTER TABLE delivery_orders 
ADD COLUMN IF NOT EXISTS invoice_id BIGINT UNSIGNED NULL,
ADD INDEX (invoice_id);

-- 4. Link Delivery Order Items to specific Invoice Lines
ALTER TABLE delivery_order_items_detail 
ADD COLUMN IF NOT EXISTS invoice_item_id BIGINT UNSIGNED NULL,
ADD INDEX (invoice_item_id);

-- 5. Stock Ledger for Warehouse Execution & Audit Trail
CREATE TABLE IF NOT EXISTS stock_ledger (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    item_id BIGINT UNSIGNED NOT NULL,
    warehouse_id BIGINT UNSIGNED NULL,
    transaction_type ENUM('IN', 'OUT', 'RETURN', 'ADJUST') NOT NULL,
    quantity DECIMAL(15,2) NOT NULL,
    reference_doc_type VARCHAR(50) NULL, -- 'Invoice', 'DO', 'Return'
    reference_doc_id BIGINT UNSIGNED NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT UNSIGNED NULL,
    INDEX (item_id),
    INDEX (warehouse_id),
    INDEX (reference_doc_id)
) ENGINE=InnoDB;

-- 6. Material Returns Table
CREATE TABLE IF NOT EXISTS material_returns (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    invoice_id BIGINT UNSIGNED NOT NULL,
    do_id BIGINT UNSIGNED NULL,
    return_date DATE NOT NULL,
    return_number VARCHAR(50) UNIQUE NOT NULL,
    remarks TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT UNSIGNED NULL,
    INDEX (invoice_id),
    INDEX (do_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS material_return_items (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    return_id BIGINT UNSIGNED NOT NULL,
    item_id BIGINT UNSIGNED NOT NULL,
    quantity DECIMAL(15,2) NOT NULL,
    uom VARCHAR(50),
    FOREIGN KEY (return_id) REFERENCES material_returns(id) ON DELETE CASCADE,
    INDEX (item_id)
) ENGINE=InnoDB;

-- 7. Ensure Credit Notes are linked correctly
ALTER TABLE credit_notes
ADD COLUMN IF NOT EXISTS linked_invoice_id BIGINT UNSIGNED NULL,
ADD INDEX (linked_invoice_id);
