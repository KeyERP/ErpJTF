const fs = require("fs");
const path = require("path");

const dataDir = path.join(process.cwd(), "data");

function ensureDataDir() {
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
}

function filePathFor(entityName) {
  ensureDataDir();
  return path.join(dataDir, `${entityName}.json`);
}

function readAll(entityName) {
  const fp = filePathFor(entityName);
  if (!fs.existsSync(fp)) return [];
  const raw = fs.readFileSync(fp, "utf-8").trim();
  if (!raw) return [];
  return JSON.parse(raw);
}

function writeAll(entityName, rows) {
  const fp = filePathFor(entityName);
  fs.writeFileSync(fp, JSON.stringify(rows, null, 2), "utf-8");
}

module.exports = {
  readAll,
  writeAll
};
