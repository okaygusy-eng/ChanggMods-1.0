const express = require("express");
const helmet = require("helmet");
const Database = require("better-sqlite3");
const crypto = require("crypto");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = Number(process.env.PORT || 3000);
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || "";
const DB_FILE = process.env.DB_FILE || "./data/changgmods.db";

fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
const db = new Database(DB_FILE);
db.pragma("journal_mode = WAL");
db.exec(`
CREATE TABLE IF NOT EXISTS licenses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  license_key TEXT UNIQUE NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  expires_at TEXT,
  device_id TEXT,
  created_at TEXT NOT NULL
);
`);

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "32kb" }));
app.use(express.static(path.join(__dirname, "public")));

function adminOnly(req, res, next) {
  const token = req.get("x-admin-token");
  if (!ADMIN_TOKEN || token !== ADMIN_TOKEN) {
    return res.status(401).json({ error: "Token admin tidak valid." });
  }
  next();
}
function makeKey() {
  return "CHANGG-" + crypto.randomBytes(5).toString("hex").toUpperCase();
}
function validDevice(value) {
  return typeof value === "string" && /^[A-Za-z0-9._:-]{8,128}$/.test(value);
}

app.post("/api/license/activate", (req, res) => {
  const key = String(req.body?.licenseKey || "").trim().toUpperCase();
  const deviceId = String(req.body?.deviceId || "");
  if (!key || !validDevice(deviceId)) {
    return res.status(400).json({ valid: false, message: "Key atau ID perangkat tidak valid." });
  }
  const row = db.prepare("SELECT * FROM licenses WHERE license_key = ?").get(key);
  if (!row) return res.status(404).json({ valid: false, message: "License key tidak ditemukan." });
  if (row.status !== "active") return res.status(403).json({ valid: false, message: "Lisensi telah dinonaktifkan." });
  if (row.expires_at && Date.parse(row.expires_at) <= Date.now()) {
    return res.status(403).json({ valid: false, message: "Masa berlaku lisensi telah habis." });
  }
  if (row.device_id && row.device_id !== deviceId) {
    return res.status(403).json({ valid: false, message: "Key sudah terikat ke perangkat lain." });
  }
  if (!row.device_id) db.prepare("UPDATE licenses SET device_id = ? WHERE id = ?").run(deviceId, row.id);
  return res.json({ valid: true, message: "Lisensi ChanggMods aktif.", expiresAt: row.expires_at });
});

app.get("/api/admin/licenses", adminOnly, (req, res) => {
  const rows = db.prepare("SELECT id, license_key, status, expires_at, device_id, created_at FROM licenses ORDER BY id DESC").all();
  res.json(rows);
});

app.post("/api/admin/licenses", adminOnly, (req, res) => {
  const days = Number(req.body?.days || 30);
  if (!Number.isInteger(days) || days < 1 || days > 3650) {
    return res.status(400).json({ error: "Masa berlaku harus 1 sampai 3650 hari." });
  }
  const key = makeKey();
  const expiresAt = new Date(Date.now() + days * 86400000).toISOString();
  db.prepare("INSERT INTO licenses (license_key, status, expires_at, created_at) VALUES (?, 'active', ?, ?)")
    .run(key, expiresAt, new Date().toISOString());
  res.json({ licenseKey: key, expiresAt });
});

app.patch("/api/admin/licenses/:id", adminOnly, (req, res) => {
  const id = Number(req.params.id);
  const action = req.body?.action;
  const row = db.prepare("SELECT id FROM licenses WHERE id = ?").get(id);
  if (!row) return res.status(404).json({ error: "Lisensi tidak ditemukan." });
  if (action === "revoke") db.prepare("UPDATE licenses SET status = 'revoked' WHERE id = ?").run(id);
  else if (action === "activate") db.prepare("UPDATE licenses SET status = 'active' WHERE id = ?").run(id);
  else if (action === "reset-device") db.prepare("UPDATE licenses SET device_id = NULL WHERE id = ?").run(id);
  else return res.status(400).json({ error: "Aksi tidak dikenal." });
  res.json({ ok: true });
});

app.get("/api/health", (_req, res) => res.json({ ok: true, app: "ChanggMods" }));
app.listen(PORT, () => console.log(`ChanggMods running on port ${PORT}`));
