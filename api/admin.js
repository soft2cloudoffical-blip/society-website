// Super admin: overview, users, all listings, duplicate detection, audit log
const { sql, ROLES, currentUser, body, send, clean, isAdmin, audit, getSetting, getPlan } = require("./_lib");
const q = (t, p = []) => sql.query(t, p);

module.exports = async (req, res) => {
  try {
    const u = await currentUser(req);
    if (!isAdmin(u)) return send(res, 403, { error: "Admins only" });
    const what = req.query.what;

    if (req.method === "GET") {
      if (what === "overview") {
        const [users, listings, cls, leads, rev, rev30, recent] = await Promise.all([
          q(`SELECT role, count(*)::int AS n, count(*) FILTER (WHERE verified)::int AS verified, count(*) FILTER (WHERE status = 'blocked')::int AS blocked FROM users GROUP BY role`),
          q(`SELECT status, count(*)::int AS n, coalesce(sum(views),0)::int AS views FROM listings GROUP BY status`),
          q(`SELECT status, count(*)::int AS n FROM classifieds GROUP BY status`),
          q(`SELECT status, count(*)::int AS n FROM leads GROUP BY status`),
          q(`SELECT plan, count(*)::int AS n, coalesce(sum(amount),0)::int AS amount FROM orders WHERE status = 'approved' GROUP BY plan`),
          q(`SELECT coalesce(sum(amount),0)::int AS amount, count(*)::int AS n FROM orders WHERE status = 'approved' AND created_at > now() - interval '30 days'`),
          q(`SELECT to_char(date_trunc('day', created_at), 'YYYY-MM-DD') AS d, count(*)::int AS n FROM listings WHERE created_at > now() - interval '30 days' GROUP BY 1 ORDER BY 1`)
        ]);
        return send(res, 200, { users, listings, classifieds: cls, leads, revenue: rev, revenue30: rev30[0], newListings: recent });
      }
      if (what === "users") {
        const s = clean(req.query.q, 80);
        const r = await q(`SELECT u.id, u.name, u.email, u.phone, u.agency, u.role, u.status, u.verified, u.city, u.country, u.created_at, u.last_login,
          (SELECT count(*)::int FROM listings l WHERE l.user_id = u.id) AS ads, (SELECT count(*)::int FROM classifieds c WHERE c.user_id = u.id) AS classifieds,
          (SELECT count(*)::int FROM leads d WHERE d.owner_id = u.id) AS leads
          FROM users u WHERE ($1 = '' OR (u.name || ' ' || u.email || ' ' || coalesce(u.phone,'') || ' ' || coalesce(u.agency,'')) ILIKE '%' || $1 || '%') ORDER BY u.created_at DESC LIMIT 300`, [s]);
        return send(res, 200, { users: r });
      }
      if (what === "listings") {
        const st = ["active", "pending", "rejected", "sold"].includes(req.query.status) ? req.query.status : null;
        const r = await q(`SELECT l.id, l.title, l.type, l.purpose, l.society_name, l.city, l.country, l.marla, l.price, l.currency, l.orig_price, l.status, l.views, l.phone, l.created_at, l.featured_until,
          (l.featured_until IS NOT NULL AND l.featured_until > now()) AS featured, u.id AS user_id, u.name AS dealer, u.agency,
          (SELECT count(*)::int FROM images i WHERE i.listing_id = l.id) AS photos, (SELECT count(*)::int FROM leads d WHERE d.kind = 'listing' AND d.ref_id = l.id::text) AS leads
          FROM listings l JOIN users u ON u.id = l.user_id WHERE ($1::text IS NULL OR l.status = $1) ORDER BY l.created_at DESC LIMIT 500`, [st]);
        return send(res, 200, { listings: r });
      }
      if (what === "duplicates") {
        // groups of live/pending ads that look like the same property
        const r = await q(`SELECT 'Same title & price' AS reason, array_agg(id ORDER BY id) AS ids, min(title) AS title, min(price) AS price FROM listings WHERE status IN ('active','pending') GROUP BY lower(title), price HAVING count(*) > 1
          UNION ALL SELECT 'Same phone, society, size & price', array_agg(id ORDER BY id), min(title), min(price) FROM listings WHERE status IN ('active','pending') AND phone <> '' GROUP BY phone, lower(society_name), marla, price HAVING count(*) > 1
          UNION ALL SELECT 'Classified: same title & price', array_agg(id ORDER BY id), min(title), min(price) FROM classifieds WHERE status IN ('active','pending') GROUP BY lower(title), price HAVING count(*) > 1`);
        return send(res, 200, { groups: r });
      }
      if (what === "plans") return send(res, 200, { plans: await q(`SELECT * FROM plans ORDER BY sort, code`) });
      if (what === "settings") return send(res, 200, { payment: await getSetting("payment"), business: await getSetting("business") });
      if (what === "subscriptions") return send(res, 200, { subs: await q(`SELECT s.*, p.name AS plan_name, u.name, u.email, u.agency, u.role, (s.status = 'active' AND s.ends_at > now()) AS current FROM subscriptions s JOIN plans p ON p.code = s.plan_code JOIN users u ON u.id = s.user_id ORDER BY s.created_at DESC LIMIT 500`) });
      if (what === "revenue") {
        const [months, byPlan, outstanding] = await Promise.all([
          q(`SELECT to_char(date_trunc('month', paid_at), 'YYYY-MM') AS m, coalesce(kind, 'boost') AS kind, count(*)::int AS n, sum(coalesce(total, amount))::int AS total FROM orders WHERE status = 'approved' AND paid_at > now() - interval '12 months' GROUP BY 1, 2 ORDER BY 1`),
          q(`SELECT plan, coalesce(plan_name, plan) AS name, count(*)::int AS n, sum(coalesce(total, amount))::int AS total FROM orders WHERE status = 'approved' GROUP BY 1, 2 ORDER BY 4 DESC`),
          q(`SELECT count(*)::int AS n, coalesce(sum(coalesce(total, amount)), 0)::int AS total FROM orders WHERE status = 'pending'`)]);
        const mrr = (await q(`SELECT coalesce(sum(p.price * 30.0 / greatest(p.period_days, 1)), 0)::int AS mrr, count(*)::int AS n FROM subscriptions s JOIN plans p ON p.code = s.plan_code WHERE s.status = 'active' AND s.ends_at > now() AND p.price > 0`))[0];
        return send(res, 200, { months, byPlan, outstanding: outstanding[0], mrr });
      }
      if (what === "orders_csv") {
        const r = await q(`SELECT o.id, o.invoice_no, o.created_at, o.paid_at, o.status, o.plan, coalesce(o.plan_name, o.plan) AS plan_name, o.kind, o.amount, o.tax, coalesce(o.total, o.amount) AS total, o.method, o.txn_ref, u.name, u.email, u.phone, u.agency FROM orders o JOIN users u ON u.id = o.user_id ORDER BY o.id`);
        const cols = ["id", "invoice_no", "created_at", "paid_at", "status", "plan", "plan_name", "kind", "amount", "tax", "total", "method", "txn_ref", "name", "email", "phone", "agency"];
        const cell = v => { v = v == null ? "" : v instanceof Date ? v.toISOString() : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
        res.setHeader("Content-Type", "text/csv; charset=utf-8"); res.setHeader("Content-Disposition", "attachment; filename=propzoria-orders.csv");
        res.statusCode = 200; res.end([cols.join(","), ...r.map(x => cols.map(c => cell(x[c])).join(","))].join("\n")); return;
      }
      // ---- backup: every table as JSON, page by page (admin only; includes password hashes so a restore keeps logins working) ----
      const BK = ["users", "listings", "images", "classifieds", "cl_images", "leads", "favorites", "saved_searches", "plans", "subscriptions", "orders", "settings", "dev_projects", "dp_images", "push_subs", "password_resets", "audit_log"];
      const BIN = {images: 1, cl_images: 1, dp_images: 1};
      if (what === "backup_tables") {
        const out = []; for (const t of BK) { const [r] = await q(`SELECT count(*)::int AS n FROM ${t}`); out.push({ table: t, rows: r.n, binary: !!BIN[t] }); }
        await audit(u, "backup.start", "all", { tables: out.length }); return send(res, 200, { tables: out, at: new Date().toISOString() });
      }
      if (what === "backup") {
        const t = String(req.query.table || ""); if (!BK.includes(t)) return send(res, 400, { error: "Unknown table" });
        const off = Math.max(0, parseInt(req.query.offset) || 0), lim = BIN[t] ? 20 : 1000;
        const cols = (await q(`SELECT column_name, data_type FROM information_schema.columns WHERE table_schema='public' AND table_name=$1 ORDER BY ordinal_position`, [t]))
          .map(c => c.data_type === "bytea" ? `encode(${c.column_name}, 'base64') AS ${c.column_name}` : c.column_name);
        const hasId = cols.includes("id"), order = hasId ? "id" : "1";
        const rows = await q(`SELECT ${cols.join(", ")} FROM ${t} ORDER BY ${order} LIMIT ${lim} OFFSET ${off}`);
        return send(res, 200, { table: t, offset: off, rows, more: rows.length === lim });
      }
      if (what === "audit") return send(res, 200, { log: await q(`SELECT id, actor_name, action, target, meta, created_at FROM audit_log ORDER BY created_at DESC LIMIT 400`) });
      return send(res, 400, { error: "Unknown request" });
    }

    if ((req.method === "PATCH" || req.method === "POST") && what === "plan") {
      const b = await body(req), code = clean(b.code, 40).toLowerCase().replace(/[^a-z0-9_]/g, "");
      if (!code) return send(res, 400, { error: "Plan code needed" });
      const old = await getPlan(code);
      if (req.method === "POST" && old) return send(res, 409, { error: "A plan with this code exists" });
      if (req.method === "PATCH" && !old) return send(res, 404, { error: "Plan not found" });
      const kind = ["subscription", "boost", "banner"].includes(b.kind) ? b.kind : (old ? old.kind : "subscription");
      const aud = (Array.isArray(b.audience) ? b.audience : String(b.audience || "").split(",")).map(x => x.trim()).filter(x => ROLES[x]);
      const perks = (Array.isArray(b.perks) ? b.perks : String(b.perks || "").split("\n")).map(x => clean(x, 120)).filter(Boolean).slice(0, 12);
      const v = [code, kind, clean(b.name, 60) || (old && old.name) || code, aud, Math.max(0, Math.round(+b.price || 0)), Math.max(1, Math.round(+b.period_days || 30)), b.max_ads === "" || b.max_ads == null ? null : Math.max(0, +b.max_ads), Math.max(0, +b.featured_credits || 0), JSON.stringify(perks), clean(b.description, 300) || null, b.active !== false && b.active !== "false", +b.sort || 0];
      if (code === "free") { v[4] = 0; v[10] = true; }
      await q(`INSERT INTO plans (code, kind, name, audience, price, period_days, max_ads, featured_credits, perks, description, active, sort) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
        ON CONFLICT (code) DO UPDATE SET kind = $2, name = $3, audience = $4, price = $5, period_days = $6, max_ads = $7, featured_credits = $8, perks = $9, description = $10, active = $11, sort = $12, updated_at = now()`, v);
      await audit(u, old ? "plan.update" : "plan.create", "plan:" + code, { price: v[4], max_ads: v[6], credits: v[7], active: v[10] });
      return send(res, 200, { ok: true });
    }
    if (req.method === "PATCH" && what === "settings") {
      const b = await body(req), key = b.key;
      if (key === "payment") {
        const s = x => clean(x || "", 60);
        const val = { enabled: !!b.value.enabled, jazzcash: { title: s(b.value.jazzcash && b.value.jazzcash.title), number: s(b.value.jazzcash && b.value.jazzcash.number) }, easypaisa: { title: s(b.value.easypaisa && b.value.easypaisa.title), number: s(b.value.easypaisa && b.value.easypaisa.number) }, bank: { bank: s(b.value.bank && b.value.bank.bank), title: s(b.value.bank && b.value.bank.title), iban: clean((b.value.bank && b.value.bank.iban) || "", 40).toUpperCase() } };
        await q(`INSERT INTO settings (key, value) VALUES ('payment', $1) ON CONFLICT (key) DO UPDATE SET value = $1, updated_at = now()`, [JSON.stringify(val)]);
        await audit(u, "settings.payment", "settings:payment", { enabled: val.enabled, jazzcash: !!val.jazzcash.number, easypaisa: !!val.easypaisa.number, bank: !!val.bank.iban });
        return send(res, 200, { ok: true });
      }
      if (key === "business") {
        const v = b.value || {};
        const val = { name: clean(v.name, 80) || "Propzoria", address: clean(v.address, 200), email: clean(v.email, 120), phone: clean(v.phone, 30), ntn: clean(v.ntn, 30), invoice_prefix: clean(v.invoice_prefix, 8).replace(/[^\w-]/g, "") || "PZ", tax_percent: Math.max(0, Math.min(50, +v.tax_percent || 0)), tax_label: clean(v.tax_label, 30) || "Tax" };
        await q(`INSERT INTO settings (key, value) VALUES ('business', $1) ON CONFLICT (key) DO UPDATE SET value = $1, updated_at = now()`, [JSON.stringify(val)]);
        await audit(u, "settings.business", "settings:business");
        return send(res, 200, { ok: true });
      }
      return send(res, 400, { error: "Unknown setting" });
    }
    if (req.method === "PATCH" && what === "subscription") {
      const b = await body(req);
      if (b.grant) { // give a package to a user without payment (e.g. paid offline, trial, partner)
        const plan = await getPlan(b.plan); const t = (await q(`SELECT id FROM users WHERE id = $1`, [+b.user_id]))[0];
        if (!plan || plan.kind !== "subscription" || !t) return send(res, 400, { error: "Choose a user and a package" });
        const days = Math.max(1, Math.min(3650, +b.days || plan.period_days));
        await q(`UPDATE subscriptions SET status = 'replaced' WHERE user_id = $1 AND status = 'active' AND ends_at > now()`, [t.id]);
        await q(`INSERT INTO subscriptions (user_id, plan_code, ends_at, credits_left) VALUES ($1, $2, now() + ($3 || ' days')::interval, $4)`, [t.id, plan.code, String(days), plan.featured_credits]);
        await audit(u, "subscription.grant", "user:" + t.id, { plan: plan.code, days });
        return send(res, 200, { ok: true });
      }
      const s = (await q(`SELECT * FROM subscriptions WHERE id = $1`, [+b.id]))[0];
      if (!s) return send(res, 404, { error: "Subscription not found" });
      if (b.cancel) await q(`UPDATE subscriptions SET status = 'cancelled' WHERE id = $1`, [s.id]);
      if (+b.extend_days) await q(`UPDATE subscriptions SET ends_at = GREATEST(ends_at, now()) + ($2 || ' days')::interval, status = 'active' WHERE id = $1`, [s.id, String(Math.min(3650, +b.extend_days))]);
      if (+b.add_credits) await q(`UPDATE subscriptions SET credits_left = greatest(0, credits_left + $2) WHERE id = $1`, [s.id, Math.round(+b.add_credits)]);
      await audit(u, "subscription.update", "subscription:" + s.id, { cancel: !!b.cancel, extend_days: +b.extend_days || undefined, add_credits: +b.add_credits || undefined });
      return send(res, 200, { ok: true });
    }
    if (req.method === "PATCH" && what === "user") {
      const b = await body(req);
      const t = (await q(`SELECT id, role, email FROM users WHERE id = $1`, [+b.id]))[0];
      if (!t) return send(res, 404, { error: "User not found" });
      if (b.reset_link) {  // one-time password link, valid 24 hours; only its hash is stored
        const token = require("crypto").randomBytes(32).toString("hex");
        const hash = require("crypto").createHash("sha256").update(token).digest("hex");
        await q(`UPDATE password_resets SET used_at = now() WHERE user_id = $1 AND used_at IS NULL`, [t.id]);
        await q(`INSERT INTO password_resets (token_hash, user_id, created_by, expires_at) VALUES ($1, $2, $3, now() + interval '24 hours')`, [hash, t.id, u.id]);
        await audit(u, "user.reset_link", "user:" + t.id, { email: t.email });
        const host = req.headers["x-forwarded-host"] || req.headers.host || "propzoria.vercel.app";
        return send(res, 200, { link: `${String(req.headers["x-forwarded-proto"] || "https").split(",")[0]}://${host}/reset.html?t=${token}`, expires_in_hours: 24 });
      }
      if (t.id === u.id && (b.status === "blocked" || (b.role && b.role !== "admin"))) return send(res, 400, { error: "You can't block or demote your own admin account." });
      if (b.role !== undefined) {
        if (!ROLES[b.role] && b.role !== "admin") return send(res, 400, { error: "Unknown role" });
        await q(`UPDATE users SET role = $2 WHERE id = $1`, [t.id, b.role]); await audit(u, "user.role", "user:" + t.id, { from: t.role, to: b.role });
      }
      if (b.verified !== undefined) { await q(`UPDATE users SET verified = $2 WHERE id = $1`, [t.id, !!b.verified]); await audit(u, b.verified ? "user.verify" : "user.unverify", "user:" + t.id); }
      if (b.status === "blocked" || b.status === "active") {
        await q(`UPDATE users SET status = $2 WHERE id = $1`, [t.id, b.status]);
        if (b.status === "blocked") { await q(`UPDATE listings SET status = 'rejected' WHERE user_id = $1 AND status IN ('active','pending')`, [t.id]); await q(`UPDATE classifieds SET status = 'rejected' WHERE user_id = $1 AND status IN ('active','pending')`, [t.id]); }
        await audit(u, "user." + (b.status === "blocked" ? "block" : "unblock"), "user:" + t.id);
      }
      return send(res, 200, { ok: true });
    }
    return send(res, 405, { error: "Method not allowed" });
  } catch (e) { console.error(e); return send(res, 500, { error: "Server error, please try again." }); }
};
