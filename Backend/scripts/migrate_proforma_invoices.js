// scripts/migrate_proforma_invoices.js
/**
 * Safe, idempotent migration – runs on every server startup.
 * Creates proforma_invoices, proforma_invoice_items, and proforma_invoice_applied_taxes tables.
 */

const db = require("../src/config/db");

async function migrateProformaInvoices() {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS \`proforma_invoices\` (
        \`id\` INT AUTO_INCREMENT PRIMARY KEY,
        \`proforma_number\` VARCHAR(50) NOT NULL UNIQUE,
        \`proforma_date\` DATE NOT NULL,
        \`valid_until\` DATE NULL DEFAULT NULL,
        \`customer_id\` INT NULL DEFAULT NULL,
        \`customer_name\` VARCHAR(255) NULL DEFAULT NULL,
        \`purchaser_tin\` VARCHAR(50) NULL DEFAULT NULL,
        \`supplier_tin\` VARCHAR(50) NULL DEFAULT NULL,
        \`ref_number\` VARCHAR(100) NULL DEFAULT NULL,
        \`po_number\` VARCHAR(100) NULL DEFAULT NULL,
        \`payment_mode\` VARCHAR(50) NULL DEFAULT NULL,
        \`payment_terms\` VARCHAR(100) NULL DEFAULT NULL,
        \`place_of_supply\` VARCHAR(100) NULL DEFAULT NULL,
        \`date_of_delivery\` DATE NULL DEFAULT NULL,
        \`invoice_type\` VARCHAR(50) DEFAULT 'Tax Invoice',
        \`include_vat\` TINYINT(1) DEFAULT 1,
        \`vat_rate\` DECIMAL(5,2) DEFAULT 18.00,
        \`sub_total\` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
        \`vat_amount\` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
        \`net_total\` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
        \`discount_percentage\` DECIMAL(5,2) DEFAULT 0.00,
        \`discount_amount\` DECIMAL(15,2) DEFAULT 0.00,
        \`discount\` DECIMAL(15,2) DEFAULT 0.00,
        \`grand_total\` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
        \`amount_in_words\` VARCHAR(512) NULL DEFAULT NULL,
        \`sales_code\` VARCHAR(50) NULL DEFAULT NULL,
        \`salesman_code\` VARCHAR(50) NULL DEFAULT NULL,
        \`additional_info\` TEXT NULL,
        \`remarks\` TEXT NULL,
        \`status\` VARCHAR(30) DEFAULT 'Draft',
        \`converted_invoice_id\` INT NULL DEFAULT NULL,
        \`converted_invoice_number\` VARCHAR(50) NULL DEFAULT NULL,
        \`converted_at\` DATETIME NULL DEFAULT NULL,
        \`created_by\` INT NULL DEFAULT NULL,
        \`updated_by\` INT NULL DEFAULT NULL,
        \`deleted_by\` INT NULL DEFAULT NULL,
        \`created_at\` DATETIME DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\` DATETIME NULL DEFAULT NULL,
        \`is_active\` TINYINT(1) DEFAULT 1
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS \`proforma_invoice_items\` (
        \`id\` INT AUTO_INCREMENT PRIMARY KEY,
        \`proforma_invoice_id\` INT NOT NULL,
        \`item_id\` INT NOT NULL,
        \`item_name\` VARCHAR(255) NOT NULL,
        \`stock_number\` VARCHAR(100) NULL DEFAULT NULL,
        \`quantity\` DECIMAL(15,2) NOT NULL DEFAULT 1.00,
        \`uom\` VARCHAR(50) NULL DEFAULT NULL,
        \`price\` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
        \`original_price\` DECIMAL(15,2) NULL DEFAULT NULL,
        \`discount_percentage\` DECIMAL(5,2) DEFAULT 0.00,
        \`discount_amount\` DECIMAL(15,2) DEFAULT 0.00,
        \`total\` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
        \`warehouse_id\` INT NULL DEFAULT NULL,
        \`warehouse_name\` VARCHAR(150) NULL DEFAULT NULL,
        \`location_code\` VARCHAR(50) NULL DEFAULT NULL,
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX \`idx_pi_items_header\` (\`proforma_invoice_id\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS \`proforma_invoice_applied_taxes\` (
        \`id\` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        \`proforma_invoice_id\` INT NOT NULL,
        \`tax_id\` BIGINT UNSIGNED NOT NULL,
        \`tax_name\` VARCHAR(255) NOT NULL,
        \`tax_rate\` DECIMAL(6,2) NOT NULL,
        \`tax_amount\` DECIMAL(15,2) NOT NULL,
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX \`idx_pi_taxes_header\` (\`proforma_invoice_id\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
    `);

    console.log("  ✅ Proforma Invoice tables ready.");
  } catch (err) {
    console.warn("  ⚠️  migrateProformaInvoices error:", err.message);
  }
}

module.exports = { migrateProformaInvoices };
