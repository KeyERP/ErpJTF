const db = require("../../../config/db");

class BaseModel {
  constructor(entityName, options = {}) {
    this.table = options.table || entityName;
    this.pk = options.pk || "id"; // default primary key name
    this.safeOmit = options.safeOmit || [];
  }

  async findAll() {
    const [rows] = await db.query(`SELECT * FROM \`${this.table}\``);
    return rows.map((r) => this._omitFields(this._normalizeFromDb(r)));
  }

  async findById(id) {
    const [rows] = await db.query(
      `SELECT * FROM \`${this.table}\` WHERE \`${this.pk}\` = ? LIMIT 1`,
      [id]
    );
    return rows[0] ? this._omitFields(this._normalizeFromDb(rows[0])) : null;
  }

  async create(data) {
    const payload = this._normalizeForDb(data);

    const [result] = await db.query(
      `INSERT INTO \`${this.table}\` SET ?`,
      payload
    );

    const insertedId = result?.insertId;
    if (!insertedId) return payload;

    const created = await this.findById(insertedId);
    return created || { [this.pk]: insertedId, ...payload };
  }

  async update(id, data) {
    const payload = this._normalizeForDb(data);

    await db.query(`UPDATE \`${this.table}\` SET ? WHERE \`${this.pk}\` = ?`, [
      payload,
      id,
    ]);

    return this.findById(id);
  }

  async softDelete(id) {
    // Try soft delete first (is_active = 0). If column not present, hard delete.
    try {
      await db.query(
        `UPDATE \`${this.table}\` SET is_active = 0 WHERE \`${this.pk}\` = ?`,
        [id]
      );
      return true;
    } catch (err) {
      const msg = String(err?.message || "").toLowerCase();
      if (msg.includes("unknown column")) {
        await db.query(`DELETE FROM \`${this.table}\` WHERE \`${this.pk}\` = ?`, [
          id,
        ]);
        return true;
      }
      throw err;
    }
  }

  // ---------- helpers ----------
  _normalizeForDb(data) {
    const cleaned = {};
    for (const [k, v] of Object.entries(data || {})) {
      if (v !== undefined) cleaned[k] = v;
    }
    return cleaned;
  }

  _normalizeFromDb(row) {
    return row;
  }

  _omitFields(obj) {
    if (!obj || typeof obj !== "object") return obj;
    if (!Array.isArray(this.safeOmit) || this.safeOmit.length === 0) return obj;

    const clone = { ...obj };
    for (const key of this.safeOmit) delete clone[key];
    return clone;
  }
}

module.exports = BaseModel;
