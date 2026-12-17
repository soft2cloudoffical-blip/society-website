const { sql, currentUser, body, send, isAdmin } = require("./_lib");

module.exports = async (req, res) => {
  try {
    if (req.method === "GET") {
      const r = await sql.query(`SELECT mime, data FROM images WHERE id = $1`, [+req.query.id]);
      if (!r.length) { res.status(404).end(); return; }
      res.setHeader("Content-Type", r[0].mime);
      res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      const d = r[0].data;
      res.end(Buffer.isBuffer(d) ? d : Buffer.from(String(d).replace(/^\\x/, ""), "hex"));
      return;
    }
    const u = await currentUser(req);
    if (!u) return send(res, 401, { error: "Please log in" });
    if (req.method === "POST") {
      const b = await body(req);
      const lid = +b.listing_id;
      const own = await sql.query(`SELECT user_id FROM listings WHERE id = $1`, [lid]);
      if (!own.length || (own[0].user_id !== u.id && !isAdmin(u))) return send(res, 403, { error: "Not your ad" });
      const count = await sql.query(`SELECT count(*)::int AS n FROM images WHERE listing_id = $1`, [lid]);
      if (count[0].n >= 8) return send(res, 400, { error: "Maximum 8 photos per ad" });
      const m = String(b.data || "").match(/^data:(image\/(jpeg|png|webp));base64,(.+)$/);
      if (!m) return send(res, 400, { error: "Invalid image" });
      const buf = Buffer.from(m[3], "base64");
      if (buf.length > 1.5e6) return send(res, 400, { error: "Image too large" });
      const r = await sql.query(`INSERT INTO images (listing_id, mime, data, sort) VALUES ($1, $2, decode($3, 'base64'), $4) RETURNING id`, [lid, m[1], m[3], count[0].n]);
      return send(res, 200, { id: r[0].id });
    }
    return send(res, 405, { error: "Method not allowed" });
  } catch (e) { console.error(e); return send(res, 500, { error: "Server error" }); }
};
