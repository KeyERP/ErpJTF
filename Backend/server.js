const app = require("./src/app");

const PORT = process.env.PORT || 8000;

process.on('uncaughtException', (err) => {
  console.error('CRITICAL: UNCAUGHT EXCEPTION:', err);
  // Keep alive for debug purposes or just log
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('CRITICAL: UNHANDLED REJECTION:', reason);
});

app.listen(PORT, () => {
  console.log(`✅ VIS ERP Backend running on http://localhost:${PORT}`);
});
