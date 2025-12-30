// const BaseModel = require("../_shared/base.model");
// module.exports = new BaseModel("users");

// const pool = require('../../../config/db');
// module.exports = {
//   findAll: async () => {
//     const [rows] = await pool.query('SELECT * FROM users');
//     return rows;
//   },
//   save: async (data) => {

//   }
// }

const BaseModel = require("../_shared/base.model");

module.exports = new BaseModel("users", {
  table: "users",
  safeOmit: ["password", "remember_token"]
});

