// Shared helpers for the Propzoria API (Vercel Node functions)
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
  const r = await sql`SELECT id, name, email, phone, agency, role, status, verified, city, country, bio, website, created_at FROM users WHERE id = ${p.uid}`;
  const u = r[0];
  if (!u || u.status === "blocked") return null;
  return u;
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
// account types a person can choose at sign-up (admin is only set via ADMIN_EMAILS)
const ROLES = { buyer: "Buyer / owner", agent: "Agent", dealer: "Dealer / agency", developer: "Developer / builder" };
// record an admin or account action; never let logging break the request
async function audit(actor, action, target, meta) {
  try { await sql.query(`INSERT INTO audit_log (actor_id, actor_name, action, target, meta) VALUES ($1,$2,$3,$4,$5)`, [actor ? actor.id : null, actor ? actor.name : "system", action, target ? String(target) : null, meta ? JSON.stringify(meta) : null]); } catch (e) { console.error("audit", e); }
}
// ---------- push notifications (web push) ----------
// Keys come from VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY if set, else the server makes a pair once and keeps it in settings('push').
let _pushKeys = null;
async function pushKeys() {
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) return { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY };
  if (_pushKeys) return _pushKeys;
  let wp; try { wp = require("web-push"); } catch (e) { return null; }
  let r = await sql.query(`SELECT value FROM settings WHERE key = 'push'`);
  if (!r.length || !r[0].value || !r[0].value.publicKey) {
    const k = wp.generateVAPIDKeys();
    await sql.query(`INSERT INTO settings (key, value) VALUES ('push', $1) ON CONFLICT (key) DO NOTHING`, [JSON.stringify(k)]);
    r = await sql.query(`SELECT value FROM settings WHERE key = 'push'`);
  }
  const v = r[0] && r[0].value; return (_pushKeys = v && v.publicKey && v.privateKey ? { publicKey: v.publicKey, privateKey: v.privateKey } : null);
}
const pushReady = async () => !!(await pushKeys());
async function notifyUser(userId, msg) {
  if (!userId) return 0;
  const k = await pushKeys(); if (!k) return 0;
  const wp = require("web-push");
  wp.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:info@propzoria.com", k.publicKey, k.privateKey);
  const subs = await sql.query(`SELECT id, endpoint, p256dh, auth FROM push_subs WHERE user_id = $1 ORDER BY id DESC LIMIT 10`, [userId]);
  const data = JSON.stringify({ title: String(msg.title || "Propzoria").slice(0, 80), body: String(msg.body || "").slice(0, 180), url: String(msg.url || "/dashboard.html#leads").slice(0, 200) });
  let sent = 0;
  await Promise.all(subs.map(async s => {
    try {
      await wp.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, data, { TTL: 86400, timeout: 4000 });
      sent++; await sql.query(`UPDATE push_subs SET last_ok = now() WHERE id = $1`, [s.id]);
    } catch (e) { if (e.statusCode === 404 || e.statusCode === 410) await sql.query(`DELETE FROM push_subs WHERE id = $1`, [s.id]); }
  }));
  return sent;
}
// ---------- billing helpers ----------
async function getSetting(key) { const r = await sql.query(`SELECT value FROM settings WHERE key = $1`, [key]); return r.length ? r[0].value : {}; }
async function getPlan(code) { const r = await sql.query(`SELECT * FROM plans WHERE code = $1`, [code]); return r[0] || null; }
// the user's current subscription (or the Free plan) with usage
async function billingOf(u) {
  const sub = (await sql.query(`SELECT s.*, p.name, p.max_ads, p.featured_credits, p.perks, p.price FROM subscriptions s JOIN plans p ON p.code = s.plan_code
    WHERE s.user_id = $1 AND s.status = 'active' AND s.ends_at > now() ORDER BY s.ends_at DESC LIMIT 1`, [u.id]))[0];
  const plan = sub || Object.assign(await getPlan("free") || { code: "free", name: "Free", max_ads: 5, featured_credits: 0 }, { plan_code: "free", credits_left: 0, ends_at: null });
  const used = (await sql.query(`SELECT count(*)::int AS n FROM listings WHERE user_id = $1 AND status IN ('active','pending')`, [u.id]))[0].n;
  return { plan_code: plan.plan_code || plan.code, name: plan.name, max_ads: isAdmin(u) ? null : plan.max_ads, used_ads: used, credits_left: plan.credits_left || 0, ends_at: plan.ends_at, sub_id: sub ? sub.id : null, perks: plan.perks || [] };
}
const ipOf = req => String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || null;

module.exports = { pushKeys, pushReady, notifyUser, sql, PLANS, ADMINS, ROLES, sign, hashPass, checkPass, currentUser, setToken, body, send, clean, isAdmin, audit, ipOf, getSetting, getPlan, billingOf };
