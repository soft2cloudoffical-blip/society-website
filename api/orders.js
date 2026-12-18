const { sql, PLANS, currentUser, body, send, clean, isAdmin, audit } = require("./_lib");
const q = (t, p = []) => sql.query(t, p);

module.exports = async (req, res) => {
  try {
    // Public: active society banners
    if (req.method === "GET" && req.query.banners) {
      const soc = req.query.society ? +req.query.society : null;
      const r = soc
        ? await q(`SELECT o.id, o.society_id, o.banner_title, o.banner_text, o.banner_link, u.phone, u.agency, u.name FROM orders o JOIN users u ON u.id = o.user_id WHERE o.plan = 'banner_30' AND o.status = 'approved' AND o.ends_at > now() AND o.society_id = $1 ORDER BY o.starts_at DESC`, [soc])
        : await q(`SELECT o.id, o.society_id, o.banner_title, o.banner_text, o.banner_link, u.phone, u.agency, u.name FROM orders o JOIN users u ON u.id = o.user_id WHERE o.plan = 'banner_30' AND o.status = 'approved' AND o.ends_at > now() ORDER BY o.starts_at DESC LIMIT 12`);
      res.setHeader("Cache-Control", "s-maxage=60");
      return send(res, 200, { banners: r });
    }
    const u = await currentUser(req);
    if (!u) return send(res, 401, { error: "Please log in" });

    if (req.method === "GET") {
      if (req.query.all) {
        if (!isAdmin(u)) return send(res, 403, { error: "Admins only" });
        return send(res, 200, { orders: await q(`SELECT o.*, u.name, u.email, u.phone, l.title AS listing_title FROM orders o JOIN users u ON u.id = o.user_id LEFT JOIN listings l ON l.id = o.listing_id ORDER BY (o.status = 'pending') DESC, o.created_at DESC LIMIT 200`) });
      }
      return send(res, 200, { orders: await q(`SELECT o.*, l.title AS listing_title FROM orders o LEFT JOIN listings l ON l.id = o.listing_id WHERE o.user_id = $1 ORDER BY o.created_at DESC`, [u.id]) });
    }

    if (req.method === "POST") {
      const b = await body(req);
      const plan = PLANS[b.plan];
      if (!plan) return send(res, 400, { error: "Choose a plan" });
      const method = clean(b.method, 30), txn = clean(b.txn_ref, 60);
      if (!method || txn.length < 4) return send(res, 400, { error: "Enter payment method and transaction ID" });
      let listing = null, society = null;
      if (plan.kind === "listing") {
        const l = await q(`SELECT id FROM listings WHERE id = $1 AND user_id = $2`, [+b.listing_id, u.id]);
        if (!l.length) return send(res, 400, { error: "Choose one of your ads to feature" });
        listing = l[0].id;
      } else {
        society = +b.society_id;
        if (!society || !clean(b.banner_title)) return send(res, 400, { error: "Choose a society and write a banner title" });
      }
      const r = await q(`INSERT INTO orders (user_id, plan, listing_id, society_id, banner_title, banner_text, banner_link, amount, method, txn_ref) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
        [u.id, b.plan, listing, society, clean(b.banner_title, 80) || null, clean(b.banner_text, 240) || null, /^https?:\/\//.test(b.banner_link || "") ? clean(b.banner_link, 300) : null, plan.amount, method, txn]);
      return send(res, 200, { id: r[0].id });
    }

    if (req.method === "PATCH") {
      if (!isAdmin(u)) return send(res, 403, { error: "Admins only" });
      const b = await body(req);
      const o = (await q(`SELECT * FROM orders WHERE id = $1`, [+b.id]))[0];
      if (!o) return send(res, 404, { error: "Order not found" });
      if (b.status === "rejected") { await q(`UPDATE orders SET status = 'rejected' WHERE id = $1`, [o.id]); await audit(u, "order.reject", "order:" + o.id, { amount: o.amount }); return send(res, 200, { ok: true }); }
      if (b.status === "approved") {
        const days = PLANS[o.plan].days;
        await q(`UPDATE orders SET status = 'approved', starts_at = now(), ends_at = now() + ($2 || ' days')::interval WHERE id = $1`, [o.id, String(days)]);
        if (o.listing_id) await q(`UPDATE listings SET status = CASE WHEN status = 'pending' THEN 'active' ELSE status END, featured_until = GREATEST(COALESCE(featured_until, now()), now()) + ($2 || ' days')::interval WHERE id = $1`, [o.listing_id, String(days)]);
        await audit(u, "order.approve", "order:" + o.id, { amount: o.amount, plan: o.plan });
        return send(res, 200, { ok: true });
      }
      return send(res, 400, { error: "Bad status" });
    }
    return send(res, 405, { error: "Method not allowed" });
  } catch (e) { console.error(e); return send(res, 500, { error: "Server error" }); }
};
