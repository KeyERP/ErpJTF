const express = require("express");
const path = require("path");
const fs = require("fs");
const multer = require("multer");
const db = require("../../../config/db");
const router = express.Router();
const c = require("./employee.controller");

// Ensure upload directory exists
const uploadDir = path.join(process.cwd(), "uploads", "employees");
try {
  fs.mkdirSync(uploadDir, { recursive: true });
} catch (e) {}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    const base = path.basename(file.originalname, ext).replace(/[^a-z0-9\-]/gi, '_');
    cb(null, `${Date.now()}_${base}${ext}`);
  }
});
const upload = multer({ storage });

async function ensurePhotoUrlColumn() {
  try {
    const [rows] = await db.query("SHOW COLUMNS FROM `employees` LIKE 'photo_url'");
    if (!rows || rows.length === 0) {
      await db.query("ALTER TABLE `employees` ADD COLUMN `photo_url` varchar(255) DEFAULT NULL");
    }
  } catch (err) {
    console.error('Failed to ensure photo_url column exists:', err);
    throw err;
  }
}

router.get("/", c.list);
router.get("/:id", c.getById);
router.post("/", c.create);
router.put("/:id", c.update);
router.delete("/:id", c.remove);

router.post("/:id/photo", upload.single('photo'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ ok: false, message: 'Photo file required' });
    const photoUrl = `/uploads/employees/${req.file.filename}`;
    try {
      const updated = await require('./employee.model').update(req.params.id, { photo_url: photoUrl });
      return res.json({ ok: true, data: updated });
    } catch (err) {
      if (err?.code === 'ER_BAD_FIELD_ERROR' || err?.message?.includes("Unknown column 'photo_url'")) {
        await ensurePhotoUrlColumn();
        const updated = await require('./employee.model').update(req.params.id, { photo_url: photoUrl });
        return res.json({ ok: true, data: updated });
      }
      throw err;
    }
  } catch (err) {
    console.error('PHOTO UPLOAD ERROR', err);
    res.status(500).json({ ok: false, message: err?.message || 'Upload error' });
  }
});

module.exports = router;
