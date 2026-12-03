// db.js – thin wrapper around node‑postgres (pg)
const { Pool } = require('pg');

// Connection configuration – reads from DATABASE_URL or individual env vars
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

module.exports = {
  /**
   * Execute a query.
   * @param {string} text   SQL with $1, $2 placeholders
   * @param {Array} params  Parameter values
   * @returns {Promise<{rows:any[]}>}
   */
  query: (text, params) => pool.query(text, params),
};
