-- Add warehouse_id to dd_request_items table
ALTER TABLE dd_request_items
  ADD COLUMN IF NOT EXISTS warehouse_id bigint(20) unsigned DEFAULT NULL;
