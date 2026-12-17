const { sql, currentUser, body, send, clean, isAdmin } = require("./_lib");

const TYPES = ["Plot", "House", "Flat", "Commercial", "File", "Farm House"];
const SELECT = `SELECT l.id, l.user_id, l.purpose, l.type, l.society_id, l.society_name, l.title, l.marla, l.price, l.beds, l.baths, l.phone, l.description,
  l.status, l.featured_until, l.views, l.created_at, u.name AS dealer, u.agency,
  (l.featured_until IS NOT NULL AND l.featured_until > now()) AS featured,
  (SELECT array_agg(i.id ORDER BY i.sort, i.id) FROM images i WHERE i.listing_id = l.id) AS images
  FROM listings l JOIN users u ON u.id = l.user_id`;
const q = (text, params = []) => sql.query(text, params);

module.exports = async (req, res) => {
  try {
    const u = await currentUser(req);
    const p = req.query;

    if (req.method === "GET") {
      if (p.id) {
        const r = await q(`${SELECT} WHERE l.id = $1`, [+p.id]);
        const l = r[0];
        if (!l || (l.status !== "active" && !(u && (isAdmin(u) || u.id === l.user_id)))) return send(res, 404, { error: "Ad not found" });
        await q(`UPDATE listings SET views = views + 1 WHERE id = $1`, [l.id]);
        return send(res, 200, { listing: l });
      }
      if (p.mine) {
        if (!u) return send(res, 401, { error: "Please log in" });
        return send(res, 200, { listings: await q(`${SELECT} WHERE l.user_id = $1 ORDER BY l.created_at DESC`, [u.id]) });
      }
      if (p.pending) {
        if (!isAdmin(u)) return send(res, 403, { error: "Admins only" });
        return send(res, 200, { listings: await q(`${SELECT} WHERE l.status = 'pending' ORDER BY l.created_at`) });
      }
      const where = ["l.status = 'active'"], params = [];
      if (p.society) { params.push(+p.society); where.push(`l.society_id = $${params.length}`); }
      if (p.purpose === "buy" || p.purpose === "rent") { params.push(p.purpose); where.push(`l.purpose = $${params.length}`); }
      if (TYPES.includes(p.type)) { params.push(p.type); where.push(`l.type = $${params.length}`); }
      params.push(Math.min(+p.limit || 60, 200));
      const r = await q(`${SELECT} WHERE ${where.join(" AND ")} ORDER BY featured DESC, l.created_at DESC LIMIT $${params.length}`, params);
      res.setHeader("Cache-Control", "s-maxage=20, stale-while-revalidate=60");
      return send(res, 200, { listings: r });
    }

    if (!u) return send(res, 401, { error: "Please log in first" });

    if (req.method === "POST") {
      const b = await body(req);
      const purpose = b.purpose === "rent" ? "rent" : "buy", type = TYPES.includes(b.type) ? b.type : null;
      const title = clean(b.title, 120), society_name = clean(b.society_name, 160), phone = clean(b.phone || u.phone, 20);
      const marla = +b.marla, price = Math.round(+b.price);
      if (!type || !title || !society_name || !(marla > 0 && marla < 2000) || !(price > 0 && price < 1e11)) return send(res, 400, { error: "Please fill type, society, title, size and price correctly." });
      const status = isAdmin(u) ? "active" : "pending";
      const r = await q(`INSERT INTO listings (user_id, purpose, type, society_id, society_name, title, marla, price, beds, baths, phone, description, status)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING id, status`,
        [u.id, purpose, type, b.society_id ? +b.society_id : null, society_name, title, marla, price, Math.max(0, +b.beds || 0), Math.max(0, +b.baths || 0), phone, clean(b.description, 3000), status]);
      return send(res, 200, r[0]);
    }

    if (req.method === "PATCH") {
      const b = await body(req);
      if (isAdmin(u) && ["active", "rejected", "pending"].includes(b.status)) {
        await q(`UPDATE listings SET status = $1 WHERE id = $2`, [b.status, +b.id]);
        return send(res, 200, { ok: true });
      }
      if (b.sold) { await q(`UPDATE listings SET status = 'sold' WHERE id = $1 AND user_id = $2`, [+b.id, u.id]); return send(res, 200, { ok: true }); }
      return send(res, 400, { error: "Nothing to update" });
    }

    if (req.method === "DELETE") {
      if (isAdmin(u)) await q(`DELETE FROM listings WHERE id = $1`, [+p.id]);
      else await q(`DELETE FROM listings WHERE id = $1 AND user_id = $2`, [+p.id, u.id]);
      return send(res, 200, { ok: true });
    }
    return send(res, 405, { error: "Method not allowed" });
  } catch (e) { console.error(e); return send(res, 500, { error: "Server error, please try again." }); }
};
