const db = require('../src/config/db');

async function migrate() {
  try {
    console.log('Altering plants table columns size and weight to VARCHAR(100)...');
    await db.query('ALTER TABLE `plants` MODIFY COLUMN `size` VARCHAR(100) DEFAULT NULL');
    await db.query('ALTER TABLE `plants` MODIFY COLUMN `weight` VARCHAR(100) DEFAULT NULL');
    
    // Update existing row 2 where user entered 50cm and 20kg
    await db.query("UPDATE `plants` SET `size` = '50cm', `weight` = '20kg' WHERE `id` = 2 AND `size` = '50.00' AND `weight` = '20.00'");

    console.log('Migration successful!');
    const [rows] = await db.query('SELECT id, plant_number, plant_name, size, weight FROM plants');
    console.log('Updated plants in DB:', rows);
    process.exit(0);
  } catch (err) {
    console.error('Migration error:', err);
    process.exit(1);
  }
}

migrate();
