const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, '..', '.env') });

const db = require("./config/db"); // ✅ correct path inside src/

const notFound = require("./middlewares/notFound");
const errorHandler = require("./middlewares/errorHandler");

const masterRoutes = require("./modules/master");
const authRoutes = require("./modules/auth/auth.routes");
const salesRoutes = require("./modules/sales");
const dashboardRoutes = require("./modules/dashboard/dashboard.routes");

const app = express();

const FRONTEND_URL = process.env.FRONTEND_URL;

app.use(
  cors({
    origin: FRONTEND_URL || true, // Use env var or allow the requesting origin
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    credentials: true,
  })
);

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// ✅ Base health
app.get("/", (req, res) => {
  res.json({ ok: true, message: "VIS ERP Backend is running ✅" });
});

// ✅ Frontend ↔ Backend health
app.get("/api/health", (req, res) => {
  res.json({ ok: true, message: "Frontend ↔ Backend connected ✅" });
});

// ✅ DB health (does not crash even if DB disabled/down)
app.get("/api/db-health", async (req, res) => {
  try {
    if (!db) {
      return res.json({ ok: true, db: "disabled", message: "DB_ENABLED=false (using JSON fallback)" });
    }
    await db.query("SELECT 1");
    return res.json({ ok: true, db: "connected", message: "MySQL connected ✅" });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      db: "error",
      message: err.sqlMessage || err.message,
      code: err.code,
    });
  }
});

// ✅ Startup DB check + safe migration (never crashes the server)
(async () => {
  try {
    if (!db) {
      console.log("⚠️ DB disabled (DB_ENABLED=false). Using JSON fallback.");
      return;
    }
    await db.query("SELECT 1");
    console.log("✅ MySQL connected");

    // Run payment-table & location-table migrations safely
    try {
      const { migratePaymentColumns } = require("../scripts/migrate_payment_columns");
      await migratePaymentColumns();
      const { migrateLocationColumns } = require("../scripts/migrate_location_columns");
      await migrateLocationColumns();
      const { migrateProformaInvoices } = require("../scripts/migrate_proforma_invoices");
      await migrateProformaInvoices();
    } catch (migErr) {
      console.warn("⚠️  Migrations skipped:", migErr.message);
    }
  } catch (err) {
    console.log("⚠️ MySQL not connected. Using JSON fallback:", err.sqlMessage || err.message);
  }
})();

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/master", masterRoutes);
app.use("/api/agents", require("./modules/master/agent/agent.routes"));
app.use("/api/sales", salesRoutes);
app.use("/api/inventory", require("./modules/inventory"));
app.use("/api/wms", require("./modules/wms"));
app.use("/api/crm", require("./modules/crm/crm.routes"));
app.use("/api/srm", require("./modules/srm/srm.routes"));
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/reports", require("./modules/reports/reports.routes"));
app.use("/api/demand-forecasts", require("./modules/demand-forecasting/forecast.routes"));
app.use("/api/demand-distribution", require("./modules/demand-distribution/demand_distribution.routes"));
app.use("/api/production", require("./modules/production"));
app.use("/api/distribution", require("./modules/distribution/distribution.routes"));
app.use("/api/procurement", require("./modules/procurement/procurement.routes"));
app.use("/api/accounts-finance", require("./modules/accounts-finance/accounts-finance.routes"));
app.use("/api/hr", require("./modules/hr"));
app.use("/api/settings", require("./modules/settings/settings.routes"));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
