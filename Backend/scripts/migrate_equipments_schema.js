const db = require('../src/config/db');

async function migrate() {
  try {
    console.log('Altering equipments columns to VARCHAR...');
    await db.query('ALTER TABLE `equipments` MODIFY COLUMN `equipment_type` VARCHAR(100) DEFAULT NULL');
    await db.query('ALTER TABLE `equipments` MODIFY COLUMN `power_source` VARCHAR(100) DEFAULT NULL');
    await db.query('ALTER TABLE `equipments` MODIFY COLUMN `created_by` VARCHAR(255) DEFAULT NULL');
    await db.query('ALTER TABLE `equipments` MODIFY COLUMN `updated_by` VARCHAR(255) DEFAULT NULL');
    await db.query('ALTER TABLE `equipments` MODIFY COLUMN `deleted_by` VARCHAR(255) DEFAULT NULL');

    // Fix Row 4 Hammer
    await db.query("UPDATE `equipments` SET `equipment_type` = 'Hand tool', `power_source` = 'Manual', `created_by` = 'Admin User', `updated_by` = 'Admin User' WHERE `id` = 4 AND `equipment_name` = 'Hammer'");

    console.log('Migration completed successfully!');
    const [rows] = await db.query('SELECT * FROM equipments');
    console.log('Updated equipments:', rows);
    process.exit(0);
  } catch (err) {
    console.error('Migration error:', err);
    process.exit(1);
  }
}

migrate();
