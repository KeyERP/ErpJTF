class BaseModel {
  constructor(entityName, options = {}) {
    this.table = options.table || entityName;
    this.safeOmit = options.safeOmit || [];
  }

  async findAll() {
    const [rows] = await db.query(
      `SELECT * FROM \`${this.table}\` WHERE is_active = 1`
    );
    return rows.map(r => this._omitFields(this._normalizeFromDb(r)));
  }

  async findById(id) {
    const [rows] = await db.query(
      `SELECT * FROM \`${this.table}\` WHERE id = ? LIMIT 1`,
      [id]
    );
    return rows[0] ? this._omitFields(this._normalizeFromDb(rows[0])) : null;
  }

  async create(data) {
    const [result] = await db.query(
      `INSERT INTO \`${this.table}\` SET ?`,
      this._normalizeForDb(data)
    );
    return result;
  }

  async update(id, data) {
    await db.query(
      `UPDATE \`${this.table}\` SET ? WHERE id = ?`,
      [this._normalizeForDb(data), id]
    );
  }

  async softDelete(id) {
    await db.query(
      `UPDATE \`${this.table}\` SET is_active = 0 WHERE id = ?`,
      [id]
    );
  }
}


module.exports = BaseModel;