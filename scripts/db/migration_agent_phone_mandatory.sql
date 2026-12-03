-- Migration: Make phone column mandatory in agents table
-- Date: 2026-10-15

ALTER TABLE `agents` MODIFY COLUMN `phone` VARCHAR(50) NOT NULL;
