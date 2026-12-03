-- Add distributor fields to customers
ALTER TABLE customers ADD COLUMN IF NOT EXISTS is_distributor TINYINT(1) DEFAULT 0;
ALTER TABLE customers ADD COLUMN IF NOT EXISTS virtual_warehouse_id INT NULL;

-- Create Distribution Issues table (Tracks sales/issues by distributors)
CREATE TABLE IF NOT EXISTS distribution_issues (
    id INT AUTO_INCREMENT PRIMARY KEY,
    issue_number VARCHAR(20) UNIQUE NOT NULL,
    distributor_id INT NOT NULL,
    customer_id INT NULL, -- End customer
    issue_date DATE NOT NULL,
    status TINYINT DEFAULT 1, -- 1: Draft, 2: Dispatched, 3: Invoiced
    invoice_id INT NULL,
    total_amount DECIMAL(15,2) DEFAULT 0,
    remarks TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (distributor_id) REFERENCES customers(id),
    FOREIGN KEY (invoice_id) REFERENCES invoice(id)
);

-- Create Distribution Issue Items
CREATE TABLE IF NOT EXISTS distribution_issue_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    issue_id INT NOT NULL,
    item_id INT NOT NULL,
    quantity DECIMAL(15,2) NOT NULL,
    unit_price DECIMAL(15,2) NOT NULL,
    uom VARCHAR(20),
    FOREIGN KEY (issue_id) REFERENCES distribution_issues(id) ON DELETE CASCADE,
    FOREIGN KEY (item_id) REFERENCES stock_items(id)
);
