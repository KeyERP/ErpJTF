-- =============================================================================
-- DATABASE MIGRATION SCRIPT (v7) FOR VIS ERP
-- Generated Date: 2026-10-05
-- Purpose:
--   1. Add `weight` and `jst_number` columns to `production_internal_issue_items`.
--   2. Update existing conversion-linked IID items with serial_no and jst_number.
-- =============================================================================

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET foreign_key_checks = 0;

-- 1. Add columns to production_internal_issue_items
ALTER TABLE `production_internal_issue_items`
  ADD COLUMN IF NOT EXISTS `weight` decimal(15,2) DEFAULT NULL AFTER `quantity_issued`,
  ADD COLUMN IF NOT EXISTS `jst_number` varchar(100) DEFAULT NULL AFTER `serial_no`;

-- 2. Backfill serial_no and jst_number for conversion-linked IIDs
UPDATE production_internal_issue_items iii
JOIN production_internal_issues iid ON iii.iid_id = iid.id
JOIN stock_conversions sc ON (sc.iid_number = iid.iid_number OR iid.remarks LIKE CONCAT('%', sc.conversion_number, '%'))
JOIN stock_conversion_items sci ON (sci.conversion_id = sc.id AND (sci.created_stock_item_id = iii.stock_item_id OR sci.stock_number = (SELECT stock_number FROM stock_items WHERE id = iii.stock_item_id)))
SET 
  iii.jst_number = COALESCE(iii.jst_number, sci.jst_number),
  iii.serial_no = CASE 
    WHEN sci.serial_number IS NOT NULL AND (iii.serial_no = sci.jst_number OR iii.serial_no IS NULL OR iii.serial_no = '') THEN sci.serial_number 
    ELSE iii.serial_no 
  END,
  iii.weight = COALESCE(iii.weight, sci.weight);

SET foreign_key_checks = 1;
COMMIT;
