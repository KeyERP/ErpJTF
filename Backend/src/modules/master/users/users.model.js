const BaseModel = require("../_shared/base.model");
const db = require("../../../config/db");
const bcrypt = require("bcryptjs");

class UsersModel extends BaseModel {
  constructor() {
    super("users", {
      table: "users",
      safeOmit: ["password", "remember_token"],
      withAudit: true,
    });
  }

  async findByEmail(email) {
    try {
      const [rows] = await db.query(
        `SELECT * FROM \`${this.table}\` WHERE email = ? AND deleted_at IS NULL LIMIT 1`,
        [email]
      );
      // Return raw row including password for auth check
      return rows[0] || null;
    } catch (err) {
      // If the users table has no deleted_at column, retry without that filter.
      if (err.code === 'ER_BAD_FIELD_ERROR' || String(err.message).includes('deleted_at')) {
        try {
          const [rows] = await db.query(
            `SELECT * FROM \`${this.table}\` WHERE email = ? LIMIT 1`,
            [email]
          );
          return rows[0] || null;
        } catch (fallbackErr) {
          console.warn(`[UsersModel] findByEmail fallback query failed:`, fallbackErr.message);
        }
      }
      console.warn(`[UsersModel] DB Error in findByEmail:`, err.message);
      const rows = await this._readJson();
      const row = rows.find((r) => String(r.email).toLowerCase() === String(email).toLowerCase());
      return row || null;
    }
  }

  _normalizeForDb(data) {
    const cleaned = {};
    for (const [k, v] of Object.entries(data || {})) {
      if (v !== undefined) cleaned[k] = v;
    }
    return cleaned;
  }

  _normalizeFromDb(row) {
    if (!row) return row;
    const normalized = super._normalizeFromDb(row);
    if (normalized && normalized.permissions && typeof normalized.permissions === 'string') {
      try {
        normalized.permissions = JSON.parse(normalized.permissions);
      } catch (e) {
        // Keep as raw string if parse fails
      }
    }
    if (normalized && normalized.must_change_password !== undefined) {
      normalized.must_change_password = !!normalized.must_change_password;
    }
    return normalized;
  }

  async create(data) {
    if (data.password) {
      data.password = await bcrypt.hash(data.password, 10);
    }
    // Set default role if not provided
    if (!data.role) {
      data.role = "user";
    }
    if (data.must_change_password === undefined) {
      data.must_change_password = 1;
    }
    if (data.permissions && typeof data.permissions === 'object') {
      data.permissions = JSON.stringify(data.permissions);
    }
    return super.create(data);
  }

  async update(id, data) {
    if (data.password) {
      data.password = await bcrypt.hash(data.password, 10);
      if (data.must_change_password === undefined) {
        data.must_change_password = 1;
      }
    } else {
      delete data.password; // Don't overwrite password if blank
    }
    if (data.permissions && typeof data.permissions === 'object') {
      data.permissions = JSON.stringify(data.permissions);
    }
    return super.update(id, data);
  }
}

module.exports = new UsersModel();
