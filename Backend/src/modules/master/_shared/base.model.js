const { readAll, writeAll } = require('../../../database/fileDb');

class BaseModel {
  constructor(entityName) {
    this.entityName = entityName;
  }

  // Fetch all rows (async)
  async findAll() {
    try {
      const rows = await readAll(this.entityName);
      return Array.isArray(rows) ? rows : []; // ensure it's always an array
    } catch (err) {
      console.error(`Error reading ${this.entityName}:`, err);
      return [];
    }
  }

  // Save all rows (async)
  async saveAll(rows) {
    try {
      await writeAll(this.entityName, rows);
    } catch (err) {
      console.error(`Error writing ${this.entityName}:`, err);
      throw err;
    }
  }
}

module.exports = BaseModel;
