const express = require("express");
const cors = require("cors");
const db = require('../src/config/db');

const notFound = require("./middlewares/notFound");
const errorHandler = require("./middlewares/errorHandler");

const masterRoutes = require("./modules/master");

const app = express();

app.use(
  cors({
    origin: "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "DELETE"]
  })
);

app.use(express.json());

app.get("/", (req, res) => {
  res.json({ ok: true, message: "VIS ERP Backend is running ✅" });
});

app.get("/api/health", (req, res) => {
  res.json({ ok: true, message: "Frontend ↔ Backend connected ✅" });
});

db.query("SELECT 1")
  .then(() => console.log("✅ XAMPP MySQL connected"))
  .catch(err => console.error("❌ DB connection error:", err));

  
app.use("/api/master", masterRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
