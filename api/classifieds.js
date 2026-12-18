const { sql, currentUser, body, send, clean, isAdmin, audit } = require("./_lib");

const CATS = { property: 1, rooms: 1, home: 1, services: 1 };
const UNITS = ["", "/month", "/night", "/sq ft", "/visit", "/project", "/move", "/watt", "/ft"];
const q = (t, p = []) => sql.query(t, p);
const SELECT = `SELECT c.id, c.cat, c.sub, c.title, c.price, c.unit, c.city, c.area, c.fields, c.description, c.phone, c.status, c.views, c.created_at, c.expires_at, c.user_id,
  u.name AS seller, (SELECT array_agg(i.id ORDER BY i.sort, i.id) FROM cl_images i WHERE i.ad_id = c.id) AS images
  FROM classifieds c JOIN users u ON u.id = c.user_id`;

module.exports = async (req, res) => {
  try {
    const p = req.query;
    if (req.method === "GET" && p.image) {
      const r = await q(`SELECT mime, data FROM cl_images WHERE id = $1`, [+p.image]);
      if (!r.length) { res.status(404).end(); return; }
      res.setHeader("Content-Type", r[0].mime);
      res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      const d = r[0].data;
      res.end(Buffer.isBuffer(d) ? d : Buffer.from(String(d).replace(/^\\x/, ""), "hex"));
      return;
    }
    const u = await currentUser(req);

    if (req.method === "GET") {
      if (p.id) {
        const r = await q(`${SELECT} WHERE c.id = $1`, [+p.id]);
        const a = r[0];
        if (!a || ((a.status !== "active" || new Date(a.expires_at) < new Date()) && !(u && (isAdmin(u) || u.id === a.user_id)))) return send(res, 404, { error: "Ad not found" });
        await q(`UPDATE classifieds SET views = views + 1 WHERE id = $1`, [a.id]);
        return send(res, 200, { ad: a });
      }
      if (p.mine) { if (!u) return send(res, 401, { error: "Please log in" }); return send(res, 200, { ads: await q(`${SELECT} WHERE c.user_id = $1 ORDER BY c.created_at DESC`, [u.id]) }); }
      if (p.pending) { if (!isAdmin(u)) return send(res, 403, { error: "Admins only" }); return send(res, 200, { ads: await q(`${SELECT} WHERE c.status = 'pending' ORDER BY c.created_at`) }); }
      const r = await q(`${SELECT} WHERE c.status = 'active' AND c.expires_at > now() ORDER BY c.created_at DESC LIMIT 500`);
      res.setHeader("Cache-Control", "s-maxage=30, stale-while-revalidate=120");
      return send(res, 200, { ads: r.map(a => ({ ...a, phone: undefined })) });
    }

    if (!u) return send(res, 401, { error: "Please log in to post an ad." });
    const b = await body(req);

    if (req.method === "POST" && p.img) {
      const own = await q(`SELECT user_id FROM classifieds WHERE id = $1`, [+b.ad_id]);
      if (!own.length || (own[0].user_id !== u.id && !isAdmin(u))) return send(res, 403, { error: "Not your ad" });
      const n = (await q(`SELECT count(*)::int AS n FROM cl_images WHERE ad_id = $1`, [+b.ad_id]))[0].n;
      if (n >= 8) return send(res, 400, { error: "Maximum 8 photos per ad" });
      const m = String(b.data || "").match(/^data:(image\/(jpeg|png|webp));base64,(.+)$/);
      if (!m) return send(res, 400, { error: "Invalid image" });
      if (Buffer.from(m[3], "base64").length > 1.5e6) return send(res, 400, { error: "Image too large" });
      const r = await q(`INSERT INTO cl_images (ad_id, mime, data, sort) VALUES ($1, $2, decode($3, 'base64'), $4) RETURNING id`, [+b.ad_id, m[1], m[3], n]);
      return send(res, 200, { id: r[0].id });
    }

    if (req.method === "POST") {
      const cat = CATS[b.cat] ? b.cat : null, title = clean(b.title, 90), sub = clean(b.sub, 60), city = clean(b.city, 40), area = clean(b.area, 80);
      const price = Math.round(+b.price), unit = UNITS.includes(b.unit) ? b.unit : "";
      if (!cat || !title || !sub || !city || !area || !(price >= 0 && price < 1e11)) return send(res, 400, { error: "Please fill category, type, title, price, city and area." });
      const recent = (await q(`SELECT count(*)::int AS n FROM classifieds WHERE user_id = $1 AND created_at > now() - interval '1 day'`, [u.id]))[0].n;
      if (recent >= 10 && !isAdmin(u)) return send(res, 429, { error: "Daily limit of 10 new ads reached." });
      const fields = {}; for (const [k, v] of Object.entries(b.fields || {}).slice(0, 8)) fields[clean(k, 20)] = clean(v, 60);
      const status = isAdmin(u) ? "active" : "pending";
      const r = await q(`INSERT INTO classifieds (user_id, cat, sub, title, price, unit, city, area, fields, description, phone, status) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id, status`,
        [u.id, cat, sub, title, price, unit, city, area, JSON.stringify(fields), clean(b.description, 2000), clean(b.phone || u.phone, 20), status]);
      return send(res, 200, r[0]);
    }

    if (req.method === "PATCH") {
      if (isAdmin(u) && ["active", "rejected", "pending"].includes(b.status)) {
        await q(`UPDATE classifieds SET status = $1, expires_at = CASE WHEN $1 = 'active' THEN now() + interval '30 days' ELSE expires_at END WHERE id = $2`, [b.status, +b.id]);
        await audit(u, "classified." + b.status, "classified:" + b.id);
        return send(res, 200, { ok: true });
      }
      if (b.renew) { await q(`UPDATE classifieds SET expires_at = now() + interval '30 days' WHERE id = $1 AND user_id = $2 AND status = 'active'`, [+b.id, u.id]); return send(res, 200, { ok: true }); }
      if (b.sold) { await q(`UPDATE classifieds SET status = 'sold' WHERE id = $1 AND user_id = $2`, [+b.id, u.id]); return send(res, 200, { ok: true }); }
      return send(res, 400, { error: "Nothing to update" });
    }

    if (req.method === "DELETE") {
      if (isAdmin(u)) await q(`DELETE FROM classifieds WHERE id = $1`, [+p.id]);
      else await q(`DELETE FROM classifieds WHERE id = $1 AND user_id = $2`, [+p.id, u.id]);
      return send(res, 200, { ok: true });
    }
    return send(res, 405, { error: "Method not allowed" });
  } catch (e) { console.error(e); return send(res, 500, { error: "Server error, please try again." }); }
};
