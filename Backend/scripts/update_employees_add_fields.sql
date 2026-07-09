-- Add fields to employees table for contacts, emergency, bank, qualifications, photo
ALTER TABLE `employees`
  ADD COLUMN IF NOT EXISTS `nic` varchar(50) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS `contact_number` varchar(60) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS `email` varchar(200) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS `resident_address` text DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS `contacts_json` text DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS `emergency_contact_json` text DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS `bank_details_json` text DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS `academic_qualification` text DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS `professional_qualification` text DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS `photo_url` varchar(255) DEFAULT NULL;
