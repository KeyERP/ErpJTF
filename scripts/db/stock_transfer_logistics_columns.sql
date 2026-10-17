-- Migration: Add logistics and batch columns for stock transfers (location change)
ALTER TABLE stock_transfers 
  ADD COLUMN IF NOT EXISTS transfer_date DATE NULL AFTER status,
  ADD COLUMN IF NOT EXISTS remarks TEXT NULL AFTER transfer_date,
  ADD COLUMN IF NOT EXISTS lorry_number VARCHAR(100) NULL AFTER remarks,
  ADD COLUMN IF NOT EXISTS lorry_size VARCHAR(100) NULL AFTER lorry_number,
  ADD COLUMN IF NOT EXISTS driver_name VARCHAR(150) NULL AFTER lorry_size,
  ADD COLUMN IF NOT EXISTS batch_number VARCHAR(100) NULL AFTER driver_name;

ALTER TABLE stock_transfer_items
  ADD COLUMN IF NOT EXISTS batch_number VARCHAR(100) NULL AFTER uom,
  ADD COLUMN IF NOT EXISTS lot_number VARCHAR(100) NULL AFTER batch_number,
  ADD COLUMN IF NOT EXISTS serial_number VARCHAR(100) NULL AFTER lot_number,
  ADD COLUMN IF NOT EXISTS from_location_id BIGINT(20) UNSIGNED NULL AFTER serial_number,
  ADD COLUMN IF NOT EXISTS to_location_id BIGINT(20) UNSIGNED NULL AFTER from_location_id;
