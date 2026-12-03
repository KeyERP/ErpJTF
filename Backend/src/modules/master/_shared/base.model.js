const db = require("../../../config/db");

class BaseModel {
  constructor(entityName, options = {}) {
    this.table = options.table || entityName;
    this.pk = options.pk || "id"; // default primary key name
    this.safeOmit = options.safeOmit || [];
    this.autoGen = options.autoGen || null; // { field, prefix, padding }
    this.withAudit = options.withAudit !== undefined ? options.withAudit : true;
    this.withSoftDelete = options.withSoftDelete !== undefined ? options.withSoftDelete : true;
    this._tableColumns = null;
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

  async _ensureTableColumns(conn) {
    if (!this._tableColumns) {
      try {
        const [cols] = await conn.query(`SHOW COLUMNS FROM \`${this.table}\``);
        this._tableColumns = new Set(cols.map(c => c.Field));
      } catch (err) {
        this._tableColumns = new Set();
      }
    }
    return this._tableColumns;
  }

  async _getAuditFields(conn) {
    await this._ensureTableColumns(conn);
    const selectFields = [];
    const joins = [];

    if (this._tableColumns.has("created_by")) {
      selectFields.push(`creator.name as created_by_name`);
      joins.push(`LEFT JOIN users creator ON t.created_by = creator.id`);
    }
    if (this._tableColumns.has("updated_by")) {
      selectFields.push(`updater.name as updated_by_name`);
      joins.push(`LEFT JOIN users updater ON t.updated_by = updater.id`);
    }
    if (this._tableColumns.has("verified_by")) {
      selectFields.push(`verifier.name as verified_by_name`);
      joins.push(`LEFT JOIN users verifier ON t.verified_by = verifier.id`);
    }
    if (this._tableColumns.has("approved_by")) {
      selectFields.push(`approver.name as approved_by_name`);
      joins.push(`LEFT JOIN users approver ON t.approved_by = approver.id`);
    }
    if (this._tableColumns.has("deleted_by")) {
      selectFields.push(`deleter.name as deleted_by_name`);
      joins.push(`LEFT JOIN users deleter ON t.deleted_by = deleter.id`);
    }

    return { selectFields, joins };
  }

  // ---------- CRUD Operations ----------

  async findAll(options = {}) {
    const conn = options.connection || db;
    try {
      const selectFields = [`t.*`];
      const joins = [];

      if (this.withAudit) {
        const auditInfo = await this._getAuditFields(conn);
        selectFields.push(...auditInfo.selectFields);
        joins.push(...auditInfo.joins);
      }

      let query = `
        SELECT ${selectFields.join(", ")}
        FROM \`${this.table}\` t
        ${joins.join("\n")}
      `;

      if (this.withSoftDelete) {
        await this._getAuditFields(conn);
        if (!this._tableColumns || this._tableColumns.has("deleted_at")) {
          query += ` WHERE t.deleted_at IS NULL`;
        }
      }

      const [rows] = await conn.query(query);
      return rows.map((r) => this._omitFields(this._normalizeFromDb(r)));
    } catch (err) {
      console.warn(`[BaseModel] DB Error in findAll (${this.table}):`, err.message);
      console.warn(`[BaseModel] Switching to JSON fallback for ${this.table}`);
      const rows = await this._readJson();
      return rows.filter(r => r.is_active !== 0 && r.is_active !== false).map(r => this._omitFields(r));
    }
  }

  async findWhere(filters = {}, options = {}) {
    const conn = options.connection || db;
    try {
      const selectFields = [`t.*`];
      const joins = [];

      if (this.withAudit) {
        const auditInfo = await this._getAuditFields(conn);
        selectFields.push(...auditInfo.selectFields);
        joins.push(...auditInfo.joins);
      }

      let query = `
        SELECT ${selectFields.join(", ")}
        FROM \`${this.table}\` t
        ${joins.join("\n")}
      `;

      const conditions = [];
      const values = [];

      if (this.withSoftDelete) {
        await this._getAuditFields(conn);
        if (!this._tableColumns || this._tableColumns.has("deleted_at")) {
          conditions.push(`t.deleted_at IS NULL`);
        }
      }

      for (const [key, value] of Object.entries(filters)) {
        if (value === null) {
          conditions.push(`t.\`${key}\` IS NULL`);
        } else {
          conditions.push(`t.\`${key}\` = ?`);
          values.push(value);
        }
      }

      if (conditions.length > 0) {
        query += ` WHERE ${conditions.join(" AND ")}`;
      }

      const [rows] = await conn.query(query, values);
      return rows.map((r) => this._omitFields(this._normalizeFromDb(r)));
    } catch (err) {
      console.error(`[BaseModel] DB Error in findWhere (${this.table}):`, err.message);
      throw err;
    }
  }

  async findOne(filters = {}, options = {}) {
    const results = await this.findWhere(filters, options);
    return results.length > 0 ? results[0] : null;
  }

  async findById(id, options = {}) {
    const conn = options.connection || db;
    try {
      const selectFields = [`t.*`];
      const joins = [];

      if (this.withAudit) {
        const auditInfo = await this._getAuditFields(conn);
        selectFields.push(...auditInfo.selectFields);
        joins.push(...auditInfo.joins);
      }

      let query = `
        SELECT ${selectFields.join(", ")}
        FROM \`${this.table}\` t
        ${joins.join("\n")}
        WHERE t.\`${this.pk}\` = ?
      `;

      if (this.withSoftDelete) {
        await this._getAuditFields(conn);
        if (!this._tableColumns || this._tableColumns.has("deleted_at")) {
          query += ` AND t.deleted_at IS NULL`;
        }
      }

      query += ` LIMIT 1`;

      const [rows] = await conn.query(query, [id]);
      return rows[0] ? this._omitFields(this._normalizeFromDb(rows[0])) : null;
    } catch (err) {
      console.warn(`[BaseModel] DB Error in findById (${this.table}):`, err.message);
      const rows = await this._readJson();
      const row = rows.find(r => String(r[this.pk]) === String(id));
      return row ? this._omitFields(row) : null;
    }
  }

  async create(data, options = {}) {
    const conn = options.connection || db;
    await this._ensureTableColumns(conn);
    const payload = this._normalizeForDb(data);

    // Auto-generate field if configured
    if (this.autoGen && (!payload[this.autoGen.field] || payload[this.autoGen.field] === 'AUTO-GENERATED')) {
      payload[this.autoGen.field] = await this._generateNextCode(options);
    }

    try {
      const [result] = await conn.query(`INSERT INTO \`${this.table}\` SET ?`, payload);
      const insertedId = result?.insertId;
      if (!insertedId) return payload;
      const created = await this.findById(insertedId, options);
      return created || { [this.pk]: insertedId, ...payload };
    } catch (err) {
      console.error(`[BaseModel] DB Error in create (${this.table}):`, err.message);
      // RE-THROW ERROR TO FAIL LOUDLY instead of silent JSON fallback
      throw err;
    }
  }

  async _generateNextCode(options = {}) {
    const conn = options.connection || db;
    if (!this.autoGen) return null;
    const { field, prefix = "", padding = 0 } = this.autoGen;

    try {
      // Find the highest existing value for the auto-gen field matching prefix
      const [rows] = await conn.query(
        `SELECT \`${field}\` FROM \`${this.table}\` WHERE \`${field}\` LIKE ? ORDER BY \`${this.pk}\` DESC LIMIT 1`,
        [`${prefix}%`]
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

  async update(id, data, options = {}) {
    const conn = options.connection || db;
    await this._ensureTableColumns(conn);
    const payload = this._normalizeForDb(data);
    try {
      await conn.query(`UPDATE \`${this.table}\` SET ? WHERE \`${this.pk}\` = ?`, [payload, id]);
      return this.findById(id, options);
    } catch (err) {
      console.error(`[BaseModel] DB Error in update (${this.table}):`, err.message);
      throw err;
    }
  }

  async softDelete(id, userId = null, options = {}) {
    const conn = options.connection || db;
    try {
      // Try DB first
      const updates = [`is_active = 0`, `deleted_at = NOW()`];
      const params = [];

      if (userId) {
        updates.push(`deleted_by = ?`);
        params.push(userId);
      }

      params.push(id);

      await conn.query(`UPDATE \`${this.table}\` SET ${updates.join(', ')} WHERE \`${this.pk}\` = ?`, params);
      return true;
    } catch (err) {
      console.error(`[BaseModel] DB Error in softDelete (${this.table}):`, err.message);
      throw err;
    }
  }

  // ---------- helpers ----------
  _normalizeForDb(data) {
    const cleaned = {};
    for (const [k, v] of Object.entries(data || {})) {
      if (v !== undefined) {
        if (this._tableColumns && this._tableColumns.size > 0 && !this._tableColumns.has(k)) continue;
        cleaned[k] = v;
      }
    }
    return cleaned;
  }

  _normalizeFromDb(row) {
    if (!row || typeof row !== 'object') return row;
    const norm = { ...row };

    ['created_by', 'updated_by', 'verified_by', 'approved_by', 'deleted_by', 'created_by_name', 'updated_by_name', 'verified_by_name', 'approved_by_name', 'deleted_by_name'].forEach(field => {
      if (norm[field] && typeof norm[field] === 'object' && Buffer.isBuffer(norm[field])) {
        norm[field] = norm[field].toString('utf-8');
      }
    });

    if (norm.created_by_name) {
      norm.created_by = norm.created_by_name;
    } else if (norm.created_by && norm.created_by !== '0' && norm.created_by !== 0) {
      norm.created_by_name = String(norm.created_by);
    } else if ('created_by' in norm) {
      norm.created_by_name = '-';
    }

    if (norm.updated_by_name) {
      norm.updated_by = norm.updated_by_name;
    } else if (norm.updated_by && norm.updated_by !== '0' && norm.updated_by !== 0) {
      norm.updated_by_name = String(norm.updated_by);
    } else if ('updated_by' in norm) {
      norm.updated_by_name = '-';
    }

    if ('verified_by' in norm && norm.verified_by !== undefined && norm.verified_by !== null) {
      if (norm.verified_by_name) {
        norm.verified_by = norm.verified_by_name;
      } else if (norm.verified_by && norm.verified_by !== '0' && norm.verified_by !== 0) {
        norm.verified_by_name = String(norm.verified_by);
      } else if (!norm.verified_by || norm.verified_by === '0' || norm.verified_by === 0) {
        norm.verified_by = norm.created_by || norm.updated_by || '-';
        norm.verified_by_name = norm.verified_by;
      } else {
        norm.verified_by = String(norm.verified_by);
        norm.verified_by_name = String(norm.verified_by);
      }
    }

    if ('approved_by' in norm && norm.approved_by !== undefined && norm.approved_by !== null) {
      if (norm.approved_by_name) {
        norm.approved_by = norm.approved_by_name;
      } else if (norm.approved_by && norm.approved_by !== '0' && norm.approved_by !== 0) {
        norm.approved_by_name = String(norm.approved_by);
      } else if (!norm.approved_by || norm.approved_by === '0' || norm.approved_by === 0) {
        norm.approved_by = norm.created_by || norm.updated_by || '-';
        norm.approved_by_name = norm.approved_by;
      } else {
        norm.approved_by = String(norm.approved_by);
        norm.approved_by_name = String(norm.approved_by);
      }
    }

    if (norm.deleted_by_name) {
      norm.deleted_by = norm.deleted_by_name;
    } else if (norm.deleted_by && norm.deleted_by !== '0' && norm.deleted_by !== 0) {
      norm.deleted_by_name = String(norm.deleted_by);
    }

    return norm;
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
