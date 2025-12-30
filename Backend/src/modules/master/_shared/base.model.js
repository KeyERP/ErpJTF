// backend/src/modules/master/_shared/base.model.js
const db = require("../../../config/db");
const fileDb = require("../../../database/fileDb");
//const fileDb = require("../../../database/file/db");

class BaseModel {
  constructor(entityName, options = {}) {
    this.entityName = entityName;
    this.table = options.table || entityName;

    // fields to omit when returning data (for users: password, remember_token)
    this.safeOmit = options.safeOmit || [];
  }

  _omitFields(row) {
    if (!row) return row;
    if (!this.safeOmit.length) return row;

    const out = { ...row };
    for (const k of this.safeOmit) delete out[k];
    return out;
  }

  _omitFieldsMany(rows) {
    return (rows || []).map(r => this._omitFields(r));
  }

  _normalizeForDb(row) {
    const out = { ...row };
    if (out.is_active !== undefined) {
      const v = out.is_active;
      out.is_active = (v === true || v === 1 || v === "1" || v === "true") ? 1 : 0;
    }
    return out;
  }

  _normalizeFromDb(row) {
    if (!row) return row;
    return {
      ...row,
      is_active: row.is_active === 1 || row.is_active === true || row.is_active === "true"
    };
  }

  // ---------- Required by base.controller.js ----------
  async findAll() {
    // Prefer DB, fallback to JSON
    try {
      const [rows] = await db.query(`SELECT * FROM \`${this.table}\``);
      const normalized = rows.map(r => this._normalizeFromDb(r));
      return this._omitFieldsMany(normalized);
    } catch (err) {
      const rows = fileDb.readAll(this.entityName) || [];
      return this._omitFieldsMany(rows);
    }
  }

  async saveAll(rows) {
    // Always save a JSON backup
    fileDb.writeAll(this.entityName, rows);

    // Try to sync to DB (best-effort)
    try {
      // Simple sync strategy:
      // 1) Clear table
      // 2) Insert all rows again
      // NOTE: Works well for small "master" tables.
      await db.query(`DELETE FROM \`${this.table}\``);

      if (!rows || rows.length === 0) return true;

      // Build dynamic insert based on row keys
      const cols = Object.keys(rows[0]);
      const placeholders = `(${cols.map(() => "?").join(", ")})`;
      const sql = `INSERT INTO \`${this.table}\` (${cols.map(c => `\`${c}\``).join(", ")}) VALUES ${rows.map(() => placeholders).join(", ")}`;

      const values = rows.flatMap(r => {
        const rowForDb = this._normalizeForDb(r);
        return cols.map(c => rowForDb[c]);
      });

      await db.query(sql, values);
      return true;
    } catch (err) {
      // DB failed but JSON already saved
      return false;
    }
  }
}

module.exports = BaseModel;
