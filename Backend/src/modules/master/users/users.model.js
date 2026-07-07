const BaseModel = require("../_shared/base.model");
const db = require("../../../config/db");
const bcrypt = require("bcryptjs");

class UsersModel extends BaseModel {
  constructor() {
    super("users", {
      table: "users",
      safeOmit: ["password", "remember_token"],
      withAudit: false,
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

  async create(data) {
    if (data.password) {
      data.password = await bcrypt.hash(data.password, 10);
    }
    // Set default role if not provided
    if (!data.role) {
      data.role = "user";
    }
    return super.create(data);
  }

  async update(id, data) {
    if (data.password) {
      data.password = await bcrypt.hash(data.password, 10);
    }
    return super.update(id, data);
  }
}

module.exports = new UsersModel();
