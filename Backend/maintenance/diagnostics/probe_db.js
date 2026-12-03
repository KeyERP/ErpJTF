const mysql = require("mysql2/promise");
const path = require('path');
require("dotenv").config({ path: path.join(__dirname, '../../.env') });

async function probe() {
  const configs = [
    { name: "Current Env", host: process.env.DB_HOST, port: Number(process.env.DB_PORT), user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME },
    { name: "Localhost 3306", host: "localhost", port: 3306, user: "root", password: "", database: "vis_erp_db" },
    { name: "Localhost 3306 (root/root)", host: "localhost", port: 3306, user: "root", password: "root", database: "vis_erp_db" },
    { name: "Localhost 3307 (Docker)", host: "localhost", port: 3307, user: "root", password: "root", database: "vis_erp_db" },
  ];

  for (const config of configs) {
    console.log(`\n🔍 Probing: ${config.name} (${config.host}:${config.port})...`);
    try {
      const connection = await mysql.createConnection({
        host: config.host,
        port: config.port,
        user: config.user,
        password: config.password,
        database: config.database,
        connectTimeout: 2000
      });
      console.log(`✅ SUCCESS: Connected to ${config.name}`);
      await connection.end();
      return config;
    } catch (err) {
      console.log(`❌ FAILED: ${err.message}`);
    }
  }
  return null;
}

probe().then(config => {
  if (config) {
    console.log("\n💡 Recommendation: Use the following settings:");
    console.log(JSON.stringify(config, null, 2));
  } else {
    console.log("\n❌ No successful connection found.");
  }
});
