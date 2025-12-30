const { readAll, writeAll } = require('../../../database/fileDb');

class BaseModel {
  constructor(entityName) {
    this.entityName = entityName;
  }

  findAll() {
    return readAll(this.entityName);
  }

  saveAll(rows) {
    writeAll(this.entityName, rows);
  }
}

module.exports = BaseModel;
