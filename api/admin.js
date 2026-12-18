// Super admin: overview, users, all listings, duplicate detection, audit log
const { sql, ROLES, currentUser, body, send, clean, isAdmin, audit } = require("./_lib");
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
      if (what === "audit") return send(res, 200, { log: await q(`SELECT id, actor_name, action, target, meta, created_at FROM audit_log ORDER BY created_at DESC LIMIT 400`) });
      return send(res, 400, { error: "Unknown request" });
    }

    if (req.method === "PATCH" && what === "user") {
      const b = await body(req);
      const t = (await q(`SELECT id, role, email FROM users WHERE id = $1`, [+b.id]))[0];
      if (!t) return send(res, 404, { error: "User not found" });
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
