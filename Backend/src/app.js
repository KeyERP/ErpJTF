const express = require("express");
const cors = require("cors");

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

app.use("/api/master", masterRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
