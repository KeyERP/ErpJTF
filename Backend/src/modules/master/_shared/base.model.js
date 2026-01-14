const db = require("../../../config/db");

class BaseModel {
  constructor(entityName, options = {}) {
    this.table = options.table || entityName;
    this.pk = options.pk || "id"; // default primary key name
    this.safeOmit = options.safeOmit || [];
    this.autoGen = options.autoGen || null; // { field, prefix, padding }
  }

  // ---------- JSON Fallback Helpers ----------
  async _getJsonPath() {
    const fs = require("fs").promises;
    const path = require("path");
    const dataDir = path.join(process.cwd(), "src", "data");

    try {
      await fs.access(dataDir);
    } catch {
      await fs.mkdir(dataDir, { recursive: true });
    }

    return path.join(dataDir, `${this.table}.json`);
  }

  async _readJson() {
    const fs = require("fs").promises;
    const filePath = await this._getJsonPath();
    try {
      const content = await fs.readFile(filePath, "utf-8");
      return JSON.parse(content);
    } catch (err) {
      if (err.code === "ENOENT") return []; // File doesn't exist yet
      throw err;
    }
  }

  async _writeJson(data) {
    const fs = require("fs").promises;
    const filePath = await this._getJsonPath();
    await fs.writeFile(filePath, JSON.stringify(data, null, 2));
  }

  // ---------- CRUD Operations ----------

  async findAll() {
    try {
      const query = `
        SELECT t.*, 
               creator.name as created_by_name, 
               updater.name as updated_by_name, 
               deleter.name as deleted_by_name
        FROM \`${this.table}\` t
        LEFT JOIN users creator ON t.created_by = creator.id
        LEFT JOIN users updater ON t.updated_by = updater.id
        LEFT JOIN users deleter ON t.deleted_by = deleter.id
        WHERE t.deleted_at IS NULL
      `;
      const [rows] = await db.query(query);
      return rows.map((r) => this._omitFields(this._normalizeFromDb(r)));
    } catch (err) {
      console.warn(`[BaseModel] DB Error in findAll (${this.table}):`, err.message);
      console.warn(`[BaseModel] Switching to JSON fallback for ${this.table}`);
      const rows = await this._readJson();
      return rows.filter(r => r.is_active !== 0 && r.is_active !== false).map(r => this._omitFields(r));
    }
  }

  async findById(id) {
    try {
      const query = `
        SELECT t.*, 
               creator.name as created_by_name, 
               updater.name as updated_by_name, 
               deleter.name as deleted_by_name
        FROM \`${this.table}\` t
        LEFT JOIN users creator ON t.created_by = creator.id
        LEFT JOIN users updater ON t.updated_by = updater.id
        LEFT JOIN users deleter ON t.deleted_by = deleter.id
        WHERE t.\`${this.pk}\` = ? AND t.deleted_at IS NULL
        LIMIT 1
      `;
      const [rows] = await db.query(query, [id]);
      return rows[0] ? this._omitFields(this._normalizeFromDb(rows[0])) : null;
    } catch (err) {
      console.warn(`[BaseModel] DB Error in findById (${this.table}):`, err.message);
      const rows = await this._readJson();
      const row = rows.find(r => String(r[this.pk]) === String(id));
      return row ? this._omitFields(row) : null;
    }
  }

  async create(data) {
    const payload = this._normalizeForDb(data);

    // Auto-generate field if configured
    if (this.autoGen && (!payload[this.autoGen.field] || payload[this.autoGen.field] === 'AUTO-GENERATED')) {
      payload[this.autoGen.field] = await this._generateNextCode();
    }

    try {
      const [result] = await db.query(`INSERT INTO \`${this.table}\` SET ?`, payload);
      const insertedId = result?.insertId;
      if (!insertedId) return payload;
      const created = await this.findById(insertedId);
      return created || { [this.pk]: insertedId, ...payload };
    } catch (err) {
      console.error(`[BaseModel] DB Error in create (${this.table}):`, err.message);
      console.warn(`[BaseModel] Switching to JSON fallback for create (${this.table})`);
      const rows = await this._readJson();

      // Ensure auto-gen for JSON fallback too
      if (this.autoGen && !payload[this.autoGen.field]) {
        const lastRecord = rows.length > 0 ? rows[rows.length - 1] : null;
        let nextVal = 1;
        if (lastRecord && lastRecord[this.autoGen.field]) {
          const match = String(lastRecord[this.autoGen.field]).match(/\d+$/);
          if (match) nextVal = parseInt(match[0], 10) + 1;
        }
        const prefix = this.autoGen.prefix || "";
        const padding = this.autoGen.padding || 0;
        payload[this.autoGen.field] = `${prefix}${String(nextVal).padStart(padding, "0")}`;
      }

      const newId = rows.length > 0 ? Math.max(...rows.map(r => Number(r[this.pk]) || 0)) + 1 : 1;
      const newRecord = { [this.pk]: newId, ...payload, created_at: new Date(), updated_at: new Date(), is_active: 1 };

      rows.push(newRecord);
      await this._writeJson(rows);

      return this._omitFields(newRecord);
    }
  }

  async _generateNextCode() {
    if (!this.autoGen) return null;
    const { field, prefix = "", padding = 0 } = this.autoGen;

    try {
      // Find the highest existing value for the auto-gen field
      const [rows] = await db.query(
        `SELECT \`${field}\` FROM \`${this.table}\` ORDER BY \`${this.pk}\` DESC LIMIT 1`
      );

      let nextVal = 1;
      if (rows.length > 0 && rows[0][field]) {
        const currentVal = String(rows[0][field]);
        const match = currentVal.match(/\d+$/);
        if (match) {
          nextVal = parseInt(match[0], 10) + 1;
        }
      }

      return `${prefix}${String(nextVal).padStart(padding, "0")}`;
    } catch (err) {
      console.warn(`[BaseModel] Error generating next code for ${field}:`, err.message);
      return `${prefix}${String(1).padStart(padding, "0")}`;
    }
  }

  async update(id, data) {
    const payload = this._normalizeForDb(data);
    try {
      await db.query(`UPDATE \`${this.table}\` SET ? WHERE \`${this.pk}\` = ?`, [payload, id]);
      return this.findById(id);
    } catch (err) {
      console.warn(`[BaseModel] Switching to JSON fallback for update (${this.table})`);
      const rows = await this._readJson();
      const index = rows.findIndex(r => String(r[this.pk]) === String(id));
      if (index === -1) return null;
      rows[index] = { ...rows[index], ...payload, updated_at: new Date() };
      await this._writeJson(rows);
      return this._omitFields(rows[index]);
    }
  }

  async softDelete(id, userId = null) {
    try {
      // Try DB first
      const updates = [`is_active = 0`, `deleted_at = NOW()`];
      const params = [];

      if (userId) {
        updates.push(`deleted_by = ?`);
        params.push(userId);
      }

      params.push(id);

      await db.query(`UPDATE \`${this.table}\` SET ${updates.join(', ')} WHERE \`${this.pk}\` = ?`, params);
      return true;
    } catch (err) {
      console.warn(`[BaseModel] Switching to JSON fallback for softDelete (${this.table})`);
      // JSON Fallback
      const rows = await this._readJson();
      const index = rows.findIndex(r => String(r[this.pk]) === String(id));

      if (index !== -1) {
        rows[index].is_active = 0;
        rows[index].deleted_at = new Date();
        if (userId) rows[index].deleted_by = userId;
        await this._writeJson(rows);
      }
      return true;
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
