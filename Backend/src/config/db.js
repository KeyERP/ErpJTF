const mysql = require("mysql2/promise");

const pool = mysql.createPool({
  host: "localhost",
  user: "root",
  password: "",           // XAMPP default is empty
  database: "vis_erp_db",
  waitForConnections: true,
  connectionLimit: 10,
});

module.exports = pool;
