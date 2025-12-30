const app = require("./src/app");

const PORT = process.env.PORT || 8000;

app.listen(PORT, () => {
  console.log(`✅ VIS ERP Backend running on http://localhost:${PORT}`);
});
