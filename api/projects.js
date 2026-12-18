// Developer projects: housing schemes, towers and communities posted by developers, with payment plans
const { sql, currentUser, body, send, clean, isAdmin, audit, billingOf } = require("./_lib");
const q = (t, p = []) => sql.query(t, p);
const STAGES = ["Pre-launch", "Booking open", "Under construction", "Possession started", "Completed"];
const KINDS = ["Housing society", "Apartment tower", "Commercial", "Mixed use", "Farmhouses", "Villas"];
const SELECT = `SELECT p.*, u.name AS developer, u.agency, u.verified AS dev_verified, u.city AS dev_city,
  (SELECT array_agg(i.id ORDER BY i.sort, i.id) FROM dp_images i WHERE i.project_id = p.id AND i.tag = 'photo') AS images,
  (SELECT array_agg(i.id ORDER BY i.sort, i.id) FROM dp_images i WHERE i.project_id = p.id AND i.tag = 'plan') AS plans
  FROM dev_projects p JOIN users u ON u.id = p.user_id`;
const LIST = `SELECT p.id, p.user_id, p.name, p.country, p.city, p.location, p.kind, p.stage, p.authority, p.price_min, p.price_max, p.currency, p.plan, p.status, p.views, p.created_at, p.lat, p.lng,
  u.agency, u.name AS developer, u.verified AS dev_verified, (SELECT min(i.id) FROM dp_images i WHERE i.project_id = p.id AND i.tag = 'photo') AS cover
  FROM dev_projects p JOIN users u ON u.id = p.user_id`;

function read(b) {
  const name = clean(b.name, 120), city = clean(b.city, 60);
  if (!name || !city) return { error: "Project name and city are required." };
  const units = (Array.isArray(b.units) ? b.units : []).slice(0, 20).map(x => ({ type: clean(x.type, 60), size: clean(x.size, 40), price: Math.max(0, Math.round(+x.price || 0)), note: clean(x.note, 80) })).filter(x => x.type);
  const pl = b.plan || {}, num = (v, lo, hi) => { v = +v; return isFinite(v) && v >= lo && v <= hi ? v : null; };
  const plan = { down_pct: num(pl.down_pct, 0, 100), months: num(pl.months, 0, 240), every: [1, 3, 6].includes(+pl.every) ? +pl.every : 1, balloon_pct: num(pl.balloon_pct, 0, 100), possession_pct: num(pl.possession_pct, 0, 100), note: clean(pl.note, 300) };
  const prices = units.map(u => u.price).filter(Boolean);
  return { name, city, country: (clean(b.country, 2) || "PK").toUpperCase(), location: clean(b.location, 200) || null, kind: KINDS.includes(b.kind) ? b.kind : "Housing society", stage: STAGES.includes(b.stage) ? b.stage : null,
    authority: clean(b.authority, 80) || null, approval_ref: clean(b.approval_ref, 120) || null, units: JSON.stringify(units), price_min: prices.length ? Math.min(...prices) : null, price_max: prices.length ? Math.max(...prices) : null,
    currency: /^[A-Z]{3}$/.test(b.currency || "") ? b.currency : "PKR", plan: JSON.stringify(plan), amenities: (Array.isArray(b.amenities) ? b.amenities : String(b.amenities || "").split(",")).map(x => clean(x, 40)).filter(Boolean).slice(0, 30),
    description: clean(b.description, 5000) || null, website: /^https?:\/\//.test(b.website || "") ? clean(b.website, 300) : null, video: /^https:\/\/(www\.)?(youtube\.com|youtu\.be|vimeo\.com)\//.test(b.video || "") ? clean(b.video, 300) : null,
    lat: b.lat === "" || b.lat == null || +b.lat === 0 ? null : num(b.lat, -90, 90), lng: b.lng === "" || b.lng == null || +b.lng === 0 ? null : num(b.lng, -180, 180) };
}

module.exports = async (req, res) => {
  try {
    const p = req.query;
    if (req.method === "GET" && p.image) {
      const r = await q(`SELECT mime, data FROM dp_images WHERE id = $1`, [+p.image]);
      if (!r.length) { res.statusCode = 404; return res.end(); }
      res.setHeader("Content-Type", r[0].mime); res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      const d = r[0].data; res.end(Buffer.isBuffer(d) ? d : Buffer.from(String(d).replace(/^\\x/, ""), "hex")); return;
    }
    const u = await currentUser(req);
    if (req.method === "GET") {
      if (p.id) {
        const r = (await q(`${SELECT} WHERE p.id = $1`, [+p.id]))[0];
        if (!r || (r.status !== "active" && !(u && (isAdmin(u) || u.id === r.user_id)))) return send(res, 404, { error: "Project not found" });
        if (!(u && u.id === r.user_id)) await q(`UPDATE dev_projects SET views = views + 1 WHERE id = $1`, [r.id]);
        return send(res, 200, { project: r });
      }
      if (p.mine) { if (!u) return send(res, 401, { error: "Please log in" }); return send(res, 200, { projects: await q(`${LIST} WHERE p.user_id = $1 ORDER BY p.created_at DESC`, [u.id]) }); }
      if (p.pending) { if (!isAdmin(u)) return send(res, 403, { error: "Admins only" }); return send(res, 200, { projects: await q(`${LIST} WHERE p.status = 'pending' ORDER BY p.created_at`) }); }
      const where = ["p.status = 'active'"], prm = [];
      const add = (s, v) => { prm.push(v); where.push(s.replace("?", "$" + prm.length)); };
      if (p.city) add("lower(p.city) = lower(?)", clean(p.city, 60));
      if (p.country) add("p.country = ?", String(p.country).toUpperCase().slice(0, 2));
      if (p.user) add("p.user_id = ?", +p.user);
      if (p.q) add("(p.name || ' ' || p.city || ' ' || coalesce(p.location,'') || ' ' || coalesce(u.agency,'')) ILIKE ?", "%" + clean(p.q, 60) + "%");
      res.setHeader("Cache-Control", "s-maxage=30, stale-while-revalidate=120");
      return send(res, 200, { projects: await q(`${LIST} WHERE ${where.join(" AND ")} ORDER BY u.verified DESC, p.created_at DESC LIMIT 200`, prm) });
    }
    if (!u) return send(res, 401, { error: "Please log in" });
    const b = await body(req);

    if (req.method === "POST" && p.img) {
      const own = (await q(`SELECT user_id FROM dev_projects WHERE id = $1`, [+b.project_id]))[0];
      if (!own || (own.user_id !== u.id && !isAdmin(u))) return send(res, 403, { error: "Not your project" });
      const n = (await q(`SELECT count(*)::int AS n FROM dp_images WHERE project_id = $1`, [+b.project_id]))[0].n;
      if (n >= 16) return send(res, 400, { error: "Maximum 16 images per project" });
      const m = String(b.data || "").match(/^data:(image\/(jpeg|png|webp));base64,(.+)$/);
      if (!m || Buffer.from(m[3], "base64").length > 1.5e6) return send(res, 400, { error: "Invalid or too large image" });
      const r = await q(`INSERT INTO dp_images (project_id, mime, data, tag, sort) VALUES ($1,$2,decode($3,'base64'),$4,$5) RETURNING id`, [+b.project_id, m[1], m[3], b.tag === "plan" ? "plan" : "photo", n]);
      return send(res, 200, { id: r[0].id });
    }
    if (req.method === "POST") {
      if (!["developer", "dealer", "admin"].includes(u.role)) return send(res, 403, { error: "Projects can be posted from developer or dealer accounts." });
      const a = read(b); if (a.error) return send(res, 400, a);
      const bill = await billingOf(u), have = (await q(`SELECT count(*)::int AS n FROM dev_projects WHERE user_id = $1 AND status IN ('active','pending')`, [u.id]))[0].n;
      const cap = isAdmin(u) ? 1e9 : bill.plan_code === "free" ? 1 : bill.plan_code === "developer_premium" ? 50 : 10;
      if (have >= cap) return send(res, 402, { error: `Your ${bill.name} plan allows ${cap} project${cap > 1 ? "s" : ""}. Upgrade in Plans & Billing to add more.`, upgrade: true });
      const status = isAdmin(u) || u.verified ? "active" : "pending";
      const r = await q(`INSERT INTO dev_projects (user_id, name, country, city, location, kind, stage, authority, approval_ref, units, price_min, price_max, currency, plan, amenities, description, website, video, lat, lng, status)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21) RETURNING id, status`,
        [u.id, a.name, a.country, a.city, a.location, a.kind, a.stage, a.authority, a.approval_ref, a.units, a.price_min, a.price_max, a.currency, a.plan, a.amenities, a.description, a.website, a.video, a.lat, a.lng, status]);
      await audit(u, "project.create", "project:" + r[0].id, { status });
      return send(res, 200, r[0]);
    }
    if (req.method === "PATCH") {
      const r = (await q(`SELECT id, user_id, status FROM dev_projects WHERE id = $1`, [+b.id]))[0];
      if (!r) return send(res, 404, { error: "Project not found" });
      if (isAdmin(u) && ["active", "rejected", "pending"].includes(b.status)) { await q(`UPDATE dev_projects SET status = $2 WHERE id = $1`, [r.id, b.status]); await audit(u, "project." + b.status, "project:" + r.id); return send(res, 200, { ok: true }); }
      if (r.user_id !== u.id && !isAdmin(u)) return send(res, 403, { error: "Not your project" });
      if (b.archive) { await q(`UPDATE dev_projects SET status = 'archived', updated_at = now() WHERE id = $1`, [r.id]); return send(res, 200, { ok: true }); }
      const a = read(b); if (a.error) return send(res, 400, a);
      const status = r.status === "active" && !(u.verified || isAdmin(u)) ? "pending" : (r.status === "rejected" || r.status === "archived" ? "pending" : r.status);
      await q(`UPDATE dev_projects SET name=$2, country=$3, city=$4, location=$5, kind=$6, stage=$7, authority=$8, approval_ref=$9, units=$10, price_min=$11, price_max=$12, currency=$13, plan=$14, amenities=$15, description=$16, website=$17, video=$18, lat=$19, lng=$20, status=$21, updated_at=now() WHERE id=$1`,
        [r.id, a.name, a.country, a.city, a.location, a.kind, a.stage, a.authority, a.approval_ref, a.units, a.price_min, a.price_max, a.currency, a.plan, a.amenities, a.description, a.website, a.video, a.lat, a.lng, status]);
      await audit(u, "project.edit", "project:" + r.id, { status });
      return send(res, 200, { ok: true, status });
    }
    if (req.method === "DELETE") {
      if (p.image) { await q(`DELETE FROM dp_images i USING dev_projects d WHERE i.id = $1 AND d.id = i.project_id AND (d.user_id = $2 OR $3)`, [+p.image, u.id, isAdmin(u)]); return send(res, 200, { ok: true }); }
      const r = isAdmin(u) ? await q(`DELETE FROM dev_projects WHERE id = $1 RETURNING id`, [+p.id]) : await q(`DELETE FROM dev_projects WHERE id = $1 AND user_id = $2 RETURNING id`, [+p.id, u.id]);
      if (r.length) await audit(u, "project.delete", "project:" + p.id);
      return send(res, 200, { ok: true });
    }
    return send(res, 405, { error: "Method not allowed" });
  } catch (e) { console.error(e); return send(res, 500, { error: "Server error, please try again." }); }
};
