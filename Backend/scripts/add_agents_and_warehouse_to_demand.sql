-- Add warehouse_id and agent details to dd_requests table
ALTER TABLE dd_requests
  ADD COLUMN IF NOT EXISTS warehouse_id bigint(20) unsigned DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS agent_name varchar(255) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS agent_nic varchar(50) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS agent_vehicle varchar(50) DEFAULT NULL;
