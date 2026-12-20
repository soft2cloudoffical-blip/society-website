#!/usr/bin/env node
/*
  Restore a Propzoria backup (.json downloaded from Admin Panel → Backup) into a database.
  Usage:   DATABASE_URL="postgres://..." node scripts/restore.js propzoria-backup-2026-12-19.json
  1. Creates the tables if they are missing (scripts/schema.sql).
  2. Inserts every row. Rows whose id already exists are skipped, so running it twice is safe.
  3. Moves the id counters past the restored rows so new ads/users get fresh ids.
*/
const fs = require("fs"), path = require("path");
const { neon } = require("@neondatabase/serverless");
const file = process.argv[2], url = process.env.DATABASE_URL;
if (!file || !url) { console.error("Usage: DATABASE_URL=... node scripts/restore.js backup.json"); process.exit(1); }
const sql = neon(url), B = JSON.parse(fs.readFileSync(file, "utf8"));
const ORDER = ["users", "plans", "settings", "listings", "images", "classifieds", "cl_images", "leads", "favorites", "saved_searches", "subscriptions", "orders", "dev_projects", "dp_images", "push_subs", "password_resets", "audit_log"];
(async () => {
  const schema = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8").replace(/^--.*$/gm, "");
  for (const st of schema.split(/;\s*\n/).map(s => s.trim()).filter(Boolean)) await sql.query(st);
  for (const t of ORDER) {
    const rows = (B.tables || {})[t] || []; if (!rows.length) { console.log(`${t}: 0`); continue; }
    const types = Object.fromEntries((await sql.query(`SELECT column_name, data_type FROM information_schema.columns WHERE table_schema='public' AND table_name=$1`, [t])).map(c => [c.column_name, c.data_type]));
    let n = 0;
    for (const r of rows) {
      const cols = Object.keys(r).filter(c => types[c]);
      const vals = cols.map(c => types[c] === "jsonb" || types[c] === "json" ? (r[c] == null ? null : JSON.stringify(r[c])) : r[c]);
      const ph = cols.map((c, i) => types[c] === "bytea" ? `decode($${i + 1}, 'base64')` : `$${i + 1}`);
      const res = await sql.query(`INSERT INTO ${t} (${cols.join(", ")}) VALUES (${ph.join(", ")}) ON CONFLICT DO NOTHING RETURNING 1`, vals);
      n += res.length;
    }
    if (types.id) { try { await sql.query(`SELECT setval(pg_get_serial_sequence('${t}', 'id'), GREATEST((SELECT COALESCE(MAX(id), 0) FROM ${t}), 1))`); } catch (e) {} }
    console.log(`${t}: ${n} restored of ${rows.length}`);
  }
  console.log("Done. Backup taken at", B.exported_at);
})().catch(e => { console.error("Restore failed:", e.message); process.exit(1); });
