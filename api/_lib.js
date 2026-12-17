// Shared helpers for the PrimeSociety API (Vercel Node functions)
const { neon } = require("@neondatabase/serverless");
const crypto = require("crypto");

const sql = neon(process.env.DATABASE_URL);
const SECRET = process.env.JWT_SECRET || "dev-secret";
const ADMINS = (process.env.ADMIN_EMAILS || "").split(",").map(s => s.trim().toLowerCase()).filter(Boolean);

// Paid ad plans (amount in PKR). Keep in sync with PLANS in portal.js
const PLANS = {
  featured_7: { label: "Featured Ad – 7 days", amount: 1500, days: 7, kind: "listing" },
  featured_30: { label: "Featured Ad – 30 days", amount: 4000, days: 30, kind: "listing" },
  banner_30: { label: "Society Banner – 30 days", amount: 15000, days: 30, kind: "banner" }
};

const b64u = b => Buffer.from(b).toString("base64url");
function sign(payload) {
  const body = b64u(JSON.stringify({ ...payload, exp: Date.now() + 30 * 864e5 }));
  const mac = crypto.createHmac("sha256", SECRET).update(body).digest("base64url");
  return body + "." + mac;
}
function verify(token) {
  if (!token || !token.includes(".")) return null;
  const [body, mac] = token.split(".");
  const good = crypto.createHmac("sha256", SECRET).update(body).digest("base64url");
  if (mac.length !== good.length || !crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(good))) return null;
  try { const p = JSON.parse(Buffer.from(body, "base64url").toString()); return p.exp > Date.now() ? p : null; } catch (e) { return null; }
}
function hashPass(pw) {
  const salt = crypto.randomBytes(16).toString("hex");
  return salt + ":" + crypto.scryptSync(pw, salt, 64).toString("hex");
}
function checkPass(pw, stored) {
  const [salt, h] = String(stored).split(":");
  const test = crypto.scryptSync(pw, salt, 64).toString("hex");
  return crypto.timingSafeEqual(Buffer.from(test), Buffer.from(h));
}
function cookies(req) {
  return Object.fromEntries((req.headers.cookie || "").split(";").map(c => c.trim().split("=")).filter(p => p[0]).map(([k, ...v]) => [k, decodeURIComponent(v.join("="))]));
}
async function currentUser(req) {
  const p = verify(cookies(req).ps_token);
  if (!p) return null;
  const r = await sql`SELECT id, name, email, phone, agency, role FROM users WHERE id = ${p.uid}`;
  return r[0] || null;
}
function setToken(res, token) {
  res.setHeader("Set-Cookie", `ps_token=${token ? encodeURIComponent(token) : ""}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${token ? 30 * 86400 : 0}`);
}
async function body(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") { try { return JSON.parse(req.body) } catch (e) { return {} } }
  return {};
}
const send = (res, code, data) => { res.status(code).setHeader("Content-Type", "application/json"); res.end(JSON.stringify(data)); };
const clean = (s, max = 200) => String(s ?? "").trim().slice(0, max);
const isAdmin = u => u && u.role === "admin";

module.exports = { sql, PLANS, ADMINS, sign, hashPass, checkPass, currentUser, setToken, body, send, clean, isAdmin };
