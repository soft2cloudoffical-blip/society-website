const { sql, currentUser, body, send, clean, isAdmin, audit, getSetting, getPlan, billingOf } = require("./_lib");
const q = (t, p = []) => sql.query(t, p);
const paymentReady = p => !!(p && p.enabled && ((p.jazzcash && p.jazzcash.number) || (p.easypaisa && p.easypaisa.number) || (p.bank && p.bank.iban)));

module.exports = async (req, res) => {
  try {
    const qs = req.query;
    // Public: plans with prices, and the payment accounts once the admin has set them
    if (req.method === "GET" && qs.plans) {
      const [plans, pay, biz] = await Promise.all([q(`SELECT code, kind, name, audience, price, period_days, max_ads, featured_credits, perks, description FROM plans WHERE active ORDER BY sort`), getSetting("payment"), getSetting("business")]);
      res.setHeader("Cache-Control", "s-maxage=60");
      return send(res, 200, { plans, payment: paymentReady(pay) ? { jazzcash: pay.jazzcash, easypaisa: pay.easypaisa, bank: pay.bank } : null, tax_percent: +biz.tax_percent || 0, tax_label: biz.tax_label || "Tax" });
    }
    // Public: active society banners
    if (req.method === "GET" && qs.banners) {
      const soc = qs.society ? +qs.society : null;
      const base = `SELECT o.id, o.society_id, o.banner_title, o.banner_text, o.banner_link, u.phone, u.agency, u.name FROM orders o JOIN users u ON u.id = o.user_id WHERE o.kind = 'banner' AND o.status = 'approved' AND o.ends_at > now()`;
      const r = soc ? await q(base + ` AND o.society_id = $1 ORDER BY o.starts_at DESC`, [soc]) : await q(base + ` ORDER BY o.starts_at DESC LIMIT 12`);
      res.setHeader("Cache-Control", "s-maxage=60");
      return send(res, 200, { banners: r });
    }
    const u = await currentUser(req);
    if (!u) return send(res, 401, { error: "Please log in" });

    if (req.method === "GET") {
      if (qs.billing) {
        const [b, subs] = await Promise.all([billingOf(u), q(`SELECT s.id, s.plan_code, p.name, s.status, s.starts_at, s.ends_at, s.credits_left FROM subscriptions s JOIN plans p ON p.code = s.plan_code WHERE s.user_id = $1 ORDER BY s.created_at DESC LIMIT 24`, [u.id])]);
        return send(res, 200, { billing: b, subscriptions: subs });
      }
      if (qs.id) { // one invoice
        const o = (await q(`SELECT o.*, u.name, u.email, u.phone, u.agency, u.city, l.title AS listing_title FROM orders o JOIN users u ON u.id = o.user_id LEFT JOIN listings l ON l.id = o.listing_id WHERE o.id = $1`, [+qs.id]))[0];
        if (!o || (o.user_id !== u.id && !isAdmin(u))) return send(res, 404, { error: "Invoice not found" });
        return send(res, 200, { order: o, business: await getSetting("business") });
      }
      if (qs.all) {
        if (!isAdmin(u)) return send(res, 403, { error: "Admins only" });
        return send(res, 200, { orders: await q(`SELECT o.*, u.name, u.email, u.phone, l.title AS listing_title FROM orders o JOIN users u ON u.id = o.user_id LEFT JOIN listings l ON l.id = o.listing_id ORDER BY (o.status = 'pending') DESC, o.created_at DESC LIMIT 500`) });
      }
      return send(res, 200, { orders: await q(`SELECT o.*, l.title AS listing_title FROM orders o LEFT JOIN listings l ON l.id = o.listing_id WHERE o.user_id = $1 ORDER BY o.created_at DESC`, [u.id]) });
    }

    if (req.method === "POST") {
      const b = await body(req);
      const plan = await getPlan(b.plan);
      if (!plan || !plan.active || plan.price <= 0) return send(res, 400, { error: "Choose a paid plan" });
      if (plan.kind === "subscription" && plan.audience.length && !plan.audience.includes(u.role) && !isAdmin(u)) return send(res, 400, { error: "This package is for " + plan.audience.join(" / ") + " accounts." });
      if (!paymentReady(await getSetting("payment"))) return send(res, 400, { error: "Online payments are not open yet. Please contact us to upgrade." });
      const method = clean(b.method, 30), txn = clean(b.txn_ref, 60);
      if (!method || txn.length < 4) return send(res, 400, { error: "Enter the payment method and transaction ID" });
      const dupTxn = await q(`SELECT id FROM orders WHERE lower(txn_ref) = lower($1) AND status <> 'rejected'`, [txn]);
      if (dupTxn.length) return send(res, 409, { error: "This transaction ID was already submitted (invoice #" + dupTxn[0].id + ")." });
      let listing = null, society = null;
      if (plan.kind === "boost") {
        const l = await q(`SELECT id FROM listings WHERE id = $1 AND user_id = $2`, [+b.listing_id, u.id]);
        if (!l.length) return send(res, 400, { error: "Choose one of your ads to feature" });
        listing = l[0].id;
      } else if (plan.kind === "banner") {
        society = +b.society_id;
        if (!society || !clean(b.banner_title)) return send(res, 400, { error: "Choose a society and write a banner title" });
      }
      const biz = await getSetting("business"), taxPct = Math.max(0, +biz.tax_percent || 0);
      const tax = Math.round(plan.price * taxPct / 100), total = plan.price + tax;
      const r = await q(`INSERT INTO orders (user_id, plan, kind, plan_name, period_days, listing_id, society_id, banner_title, banner_text, banner_link, amount, tax, total, method, txn_ref)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING id, created_at`,
        [u.id, plan.code, plan.kind, plan.name, plan.period_days, listing, society, clean(b.banner_title, 80) || null, clean(b.banner_text, 240) || null, /^https?:\/\//.test(b.banner_link || "") ? clean(b.banner_link, 300) : null, plan.price, tax, total, method, txn]);
      const inv = `${(biz.invoice_prefix || "GZ").replace(/[^\w-]/g, "")}-${new Date(r[0].created_at).getFullYear()}-${String(r[0].id).padStart(5, "0")}`;
      await q(`UPDATE orders SET invoice_no = $2 WHERE id = $1`, [r[0].id, inv]);
      await audit(u, "order.create", "order:" + r[0].id, { plan: plan.code, total });
      return send(res, 200, { id: r[0].id, invoice_no: inv });
    }

    if (req.method === "PATCH") {
      if (!isAdmin(u)) return send(res, 403, { error: "Admins only" });
      const b = await body(req);
      const o = (await q(`SELECT * FROM orders WHERE id = $1`, [+b.id]))[0];
      if (!o) return send(res, 404, { error: "Order not found" });
      if (o.status !== "pending") return send(res, 400, { error: "This order was already " + o.status + "." });
      if (b.status === "rejected") {
        await q(`UPDATE orders SET status = 'rejected', notes = $2 WHERE id = $1`, [o.id, clean(b.notes, 300) || null]);
        await audit(u, "order.reject", "order:" + o.id, { amount: o.total || o.amount }); return send(res, 200, { ok: true });
      }
      if (b.status === "approved") {
        const plan = await getPlan(o.plan); const days = String(o.period_days || (plan && plan.period_days) || 30);
        await q(`UPDATE orders SET status = 'approved', paid_at = now(), starts_at = now(), ends_at = now() + ($2 || ' days')::interval WHERE id = $1`, [o.id, days]);
        const kind = o.kind || (plan && plan.kind);
        if (kind === "boost" && o.listing_id) await q(`UPDATE listings SET status = CASE WHEN status = 'pending' THEN 'active' ELSE status END, featured_until = GREATEST(COALESCE(featured_until, now()), now()) + ($2 || ' days')::interval WHERE id = $1`, [o.listing_id, days]);
        if (kind === "subscription") {
          // renewing the same plan extends it; a new plan starts today
          const cur = (await q(`SELECT id, plan_code, ends_at FROM subscriptions WHERE user_id = $1 AND status = 'active' AND ends_at > now() ORDER BY ends_at DESC LIMIT 1`, [o.user_id]))[0];
          if (cur && cur.plan_code === o.plan) await q(`UPDATE subscriptions SET ends_at = ends_at + ($2 || ' days')::interval, credits_left = credits_left + $3, order_id = $4 WHERE id = $1`, [cur.id, days, plan.featured_credits, o.id]);
          else {
            if (cur) await q(`UPDATE subscriptions SET status = 'replaced' WHERE id = $1`, [cur.id]);
            await q(`INSERT INTO subscriptions (user_id, plan_code, ends_at, credits_left, order_id) VALUES ($1, $2, now() + ($3 || ' days')::interval, $4, $5)`, [o.user_id, o.plan, days, plan.featured_credits, o.id]);
          }
        }
        await audit(u, "order.approve", "order:" + o.id, { total: o.total || o.amount, plan: o.plan });
        return send(res, 200, { ok: true });
      }
      return send(res, 400, { error: "Bad status" });
    }
    return send(res, 405, { error: "Method not allowed" });
  } catch (e) { console.error(e); return send(res, 500, { error: "Server error" }); }
};
