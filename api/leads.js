const { sql, currentUser, body, send, clean, isAdmin, audit, ipOf, notifyUser } = require("./_lib");
const q = (t, p = []) => sql.query(t, p);
const KINDS = ["listing", "classified", "project", "society", "price-guide", "report", "contact", "devproject"];
const STATUSES = ["new", "contacted", "closed", "spam"];

module.exports = async (req, res) => {
  try {
    const u = await currentUser(req);

    // send an enquiry (anyone, logged in or not)
    if (req.method === "POST") {
      const b = await body(req);
      if (b.website_url) return send(res, 200, { ok: true }); // honeypot field filled by bots
      const kind = KINDS.includes(b.kind) ? b.kind : null;
      const name = clean(b.name, 80), phone = clean(b.phone, 20), email = clean(b.email, 120), message = clean(b.message, 2000);
      if (!kind || !name || !(phone.replace(/\D/g, "").length >= 7 || /^\S+@\S+\.\S+$/.test(email))) return send(res, 400, { error: "Please enter your name and a phone number or email." });
      const ip = ipOf(req);
      const recent = (await q(`SELECT count(*)::int AS n FROM leads WHERE created_at > now() - interval '1 hour' AND (ip = $1 OR (phone <> '' AND phone = $2))`, [ip, phone]))[0].n;
      if (recent >= 8) return send(res, 429, { error: "Too many enquiries from you in the last hour. Please try again later." });
      // route the lead to whoever posted the ad; other enquiries go to the admin inbox
      let owner = null, title = clean(b.ref_title, 200);
      if (kind === "listing") { const r = await q(`SELECT user_id, title FROM listings WHERE id = $1 AND status = 'active'`, [+b.ref_id]); if (!r.length) return send(res, 404, { error: "This ad is no longer available." }); owner = r[0].user_id; title = r[0].title; }
      if (kind === "classified") { const r = await q(`SELECT user_id, title FROM classifieds WHERE id = $1 AND status = 'active'`, [+String(b.ref_id).replace(/^c/, "")]); if (!r.length) return send(res, 404, { error: "This ad is no longer available." }); owner = r[0].user_id; title = r[0].title; }
      if (kind === "devproject") { const r = await q(`SELECT user_id, name FROM dev_projects WHERE id = $1 AND status = 'active'`, [+b.ref_id]); if (!r.length) return send(res, 404, { error: "This project is no longer listed." }); owner = r[0].user_id; title = r[0].name; }
      if (kind === "contact" && /^user:\d+$/.test(b.ref_id || "")) { const r = await q(`SELECT id FROM users WHERE id = $1 AND status = 'active' AND role <> 'buyer'`, [+b.ref_id.slice(5)]); if (r.length) owner = r[0].id; }
      const r = await q(`INSERT INTO leads (kind, ref_id, ref_title, ref_url, owner_id, sender_id, name, phone, email, message, ip) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id`,
        [kind, clean(b.ref_id, 80) || null, title || null, /^\/?[\w.\-?=&%#\/]*$/.test(b.ref_url || "") ? clean(b.ref_url, 300) : null, owner, u ? u.id : null, name, phone || null, email || null, message || null, ip]);
      try {  // phone / desktop alert to the owner, or to the admins for desk leads; never holds the reply more than 5 s
        const to = owner ? [owner] : (await q(`SELECT id FROM users WHERE role = 'admin'`)).map(x => x.id);
        const msg = { title: kind === "report" ? "⚑ New report" : "📥 New enquiry" + (name ? " from " + name : ""), body: (title ? title + " — " : "") + (clean(b.message, 120) || ""), url: owner ? "/dashboard.html#leads" : "/admin.html#leads" };
        await Promise.race([Promise.all(to.slice(0, 5).map(id => notifyUser(id, msg))), new Promise(ok => setTimeout(ok, 5000))]);
      } catch (e) {}
      return send(res, 200, { ok: true, id: r[0].id, routed: owner ? "owner" : "desk" });
    }

    if (!u) return send(res, 401, { error: "Please log in" });

    if (req.method === "GET") {
      if (req.query.all) {
        if (!isAdmin(u)) return send(res, 403, { error: "Admins only" });
        const w = req.query.desk ? "WHERE d.owner_id IS NULL" : "";
        return send(res, 200, { leads: await q(`SELECT d.*, o.name AS owner_name FROM leads d LEFT JOIN users o ON o.id = d.owner_id ${w} ORDER BY (d.status = 'new') DESC, d.created_at DESC LIMIT 500`) });
      }
      if (req.query.sent) return send(res, 200, { leads: await q(`SELECT id, kind, ref_id, ref_title, ref_url, status, created_at FROM leads WHERE sender_id = $1 ORDER BY created_at DESC LIMIT 200`, [u.id]) });
      return send(res, 200, { leads: await q(`SELECT id, kind, ref_id, ref_title, ref_url, name, phone, email, message, status, note, created_at, updated_at FROM leads WHERE owner_id = $1 ORDER BY (status = 'new') DESC, created_at DESC LIMIT 500`, [u.id]) });
    }

    if (req.method === "PATCH") {
      const b = await body(req);
      const d = (await q(`SELECT id, owner_id FROM leads WHERE id = $1`, [+b.id]))[0];
      if (!d || !(d.owner_id === u.id || (isAdmin(u) && (d.owner_id === null || b.admin)))) return send(res, 404, { error: "Lead not found" });
      const status = STATUSES.includes(b.status) ? b.status : null;
      await q(`UPDATE leads SET status = COALESCE($2, status), note = COALESCE($3, note), updated_at = now() WHERE id = $1`, [d.id, status, b.note !== undefined ? clean(b.note, 1000) : null]);
      if (isAdmin(u)) await audit(u, "lead.update", "lead:" + d.id, { status });
      return send(res, 200, { ok: true });
    }
    return send(res, 405, { error: "Method not allowed" });
  } catch (e) { console.error(e); return send(res, 500, { error: "Server error, please try again." }); }
};
