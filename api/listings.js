const { sql, currentUser, body, send, clean, isAdmin, audit, billingOf } = require("./_lib");

const TYPES = ["Plot", "House", "Flat", "Commercial", "File", "Farm House"];
const UNITS = { marla: 1, kanal: 20, sqft: 1 / 225, sqyd: 1 / 25, sqm: 1 / 20.9, acre: 160 };
const SELECT = `SELECT l.id, l.user_id, l.purpose, l.type, l.society_id, l.society_name, l.title, l.marla, l.price, l.beds, l.baths, l.phone, l.description,
  l.status, l.featured_until, l.views, l.created_at, l.updated_at, l.country, l.city, l.currency, l.orig_price, l.area_value, l.area_unit,
  u.name AS dealer, u.agency, u.role AS dealer_role, u.verified AS dealer_verified,
  (l.featured_until IS NOT NULL AND l.featured_until > now()) AS featured,
  (SELECT array_agg(i.id ORDER BY i.sort, i.id) FROM images i WHERE i.listing_id = l.id) AS images
  FROM listings l JOIN users u ON u.id = l.user_id`;
const q = (text, params = []) => sql.query(text, params);

// read and check the editable fields of an ad
function readAd(b, u) {
  const purpose = b.purpose === "rent" ? "rent" : "buy", type = TYPES.includes(b.type) ? b.type : null;
  const title = clean(b.title, 120), society_name = clean(b.society_name, 160), city = clean(b.city, 60), country = (clean(b.country, 2) || "PK").toUpperCase();
  const unit = UNITS[b.area_unit] ? b.area_unit : "marla", area_value = +b.area_value || +b.marla;
  const marla = Math.round(area_value * UNITS[unit] * 100) / 100;
  const currency = /^[A-Z]{3}$/.test(b.currency || "") ? b.currency : "PKR";
  const orig_price = +b.orig_price || +b.price, price = Math.round(+b.price);
  if (!type || !title || !(society_name || city) || !(area_value > 0 && marla < 1e6) || !(price > 0 && price < 1e12)) return { error: "Please fill type, location, title, size and price correctly." };
  return { purpose, type, title, society_id: b.society_id ? +b.society_id : null, society_name: society_name || city, city: city || "Lahore", country, marla, area_value, area_unit: unit, currency, orig_price, price,
    beds: Math.max(0, +b.beds || 0), baths: Math.max(0, +b.baths || 0), phone: clean(b.phone || u.phone, 20), description: clean(b.description, 3000) };
}

module.exports = async (req, res) => {
  try {
    const u = await currentUser(req);
    const p = req.query;

    if (req.method === "GET" && req.query.sitemap) {  // sitemap of everything users have posted (served as /sitemap-live.xml)
      const S = "https://propzoria.vercel.app", d = t => new Date(t || Date.now()).toISOString().slice(0, 10);
      const [L, C, P, U] = await Promise.all([
        q(`SELECT id, COALESCE(updated_at, created_at) AS t FROM listings WHERE status = 'active' ORDER BY id DESC LIMIT 20000`),
        q(`SELECT id, created_at AS t FROM classifieds WHERE status = 'active' AND expires_at > now() ORDER BY id DESC LIMIT 10000`),
        q(`SELECT id, COALESCE(updated_at, created_at) AS t FROM dev_projects WHERE status = 'active' ORDER BY id DESC LIMIT 5000`),
        q(`SELECT u.id, max(l.created_at) AS t FROM users u JOIN listings l ON l.user_id = u.id AND l.status = 'active' WHERE u.role <> 'buyer' AND u.status <> 'blocked' GROUP BY u.id LIMIT 5000`)]);
      const url = (path, t, f) => `<url><loc>${S}/${path}</loc><lastmod>${d(t)}</lastmod><changefreq>${f}</changefreq></url>`;
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
        [...L.map(r => url(`property.html?id=${r.id}`, r.t, "weekly")), ...C.map(r => url(`ad.html?id=c${r.id}`, r.t, "weekly")),
         ...P.map(r => url(`devproject.html?id=${r.id}`, r.t, "weekly")), ...U.map(r => url(`agent.html?id=${r.id}`, r.t, "weekly"))].join("\n") + `\n</urlset>\n`;
      res.setHeader("Content-Type", "application/xml; charset=utf-8"); res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
      res.statusCode = 200; return res.end(xml);
    }
    if (req.method === "GET") {
      if (p.id) {
        const r = await q(`${SELECT} WHERE l.id = $1`, [+p.id]);
        const l = r[0];
        if (!l || (l.status !== "active" && !(u && (isAdmin(u) || u.id === l.user_id)))) return send(res, 404, { error: "Ad not found" });
        if (!(u && u.id === l.user_id)) await q(`UPDATE listings SET views = views + 1 WHERE id = $1`, [l.id]);
        return send(res, 200, { listing: l });
      }
      if (p.mine) {
        if (!u) return send(res, 401, { error: "Please log in" });
        const r = await q(`SELECT x.*, (SELECT count(*)::int FROM leads d WHERE d.kind = 'listing' AND d.ref_id = x.id::text) AS leads FROM (${SELECT} WHERE l.user_id = $1) x ORDER BY x.created_at DESC`, [u.id]);
        return send(res, 200, { listings: r });
      }
      if (p.pending) {
        if (!isAdmin(u)) return send(res, 403, { error: "Admins only" });
        return send(res, 200, { listings: await q(`${SELECT} WHERE l.status = 'pending' ORDER BY l.created_at`) });
      }
      const where = ["l.status = 'active'"], params = [];
      const add = (sqlPart, v) => { params.push(v); where.push(sqlPart.replace("?", "$" + params.length)); };
      if (p.society) add("l.society_id = ?", +p.society);
      if (p.purpose === "buy" || p.purpose === "rent") add("l.purpose = ?", p.purpose);
      if (TYPES.includes(p.type)) add("l.type = ?", p.type);
      if (p.country) add("l.country = ?", String(p.country).toUpperCase().slice(0, 2));
      if (p.city) add("lower(l.city) = lower(?)", clean(p.city, 60));
      if (+p.min) add("l.price >= ?", +p.min);
      if (+p.max) add("l.price <= ?", +p.max);
      if (p.user) add("l.user_id = ?", +p.user);
      if (p.q) add("(l.title || ' ' || l.society_name || ' ' || coalesce(l.city,'')) ILIKE ?", "%" + clean(p.q, 60) + "%");
      params.push(Math.min(+p.limit || 60, 200));
      const r = await q(`${SELECT} WHERE ${where.join(" AND ")} ORDER BY featured DESC, l.created_at DESC LIMIT $${params.length}`, params);
      res.setHeader("Cache-Control", "s-maxage=20, stale-while-revalidate=60");
      return send(res, 200, { listings: r });
    }

    if (!u) return send(res, 401, { error: "Please log in first" });

    if (req.method === "POST") {
      const b = await body(req), a = readAd(b, u);
      if (a.error) return send(res, 400, a);
      const bill = await billingOf(u);
      if (bill.max_ads !== null && bill.max_ads !== undefined && bill.used_ads >= bill.max_ads) return send(res, 402, { error: `Your ${bill.name} plan allows ${bill.max_ads} live ads and you have ${bill.used_ads}. Mark some as sold, or upgrade your package in Plans & Billing.`, upgrade: true });
      const today = (await q(`SELECT count(*)::int AS n FROM listings WHERE user_id = $1 AND created_at > now() - interval '1 day'`, [u.id]))[0].n;
      if (today >= 25 && !isAdmin(u)) return send(res, 429, { error: "Daily limit of 25 new ads reached." });
      // same title & price, or same phone + society + size + price, already listed → possible duplicate
      const dup = await q(`SELECT id FROM listings WHERE status IN ('active','pending') AND ((lower(title) = lower($1) AND price = $2) OR (phone = $3 AND lower(society_name) = lower($4) AND marla = $5 AND price = $2)) LIMIT 1`, [a.title, a.price, a.phone, a.society_name, a.marla]);
      if (dup.length && !b.confirm_duplicate) return send(res, 409, { error: "A very similar ad is already listed (ad #" + dup[0].id + "). Edit that ad instead, or submit again to post anyway.", duplicate: dup[0].id });
      const status = isAdmin(u) || u.verified ? "active" : "pending";
      const r = await q(`INSERT INTO listings (user_id, purpose, type, society_id, society_name, title, marla, price, beds, baths, phone, description, status, country, city, currency, orig_price, area_value, area_unit)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19) RETURNING id, status`,
        [u.id, a.purpose, a.type, a.society_id, a.society_name, a.title, a.marla, a.price, a.beds, a.baths, a.phone, a.description, status, a.country, a.city, a.currency, a.orig_price, a.area_value, a.area_unit]);
      await audit(u, "listing.create", "listing:" + r[0].id, { status, duplicate_of: dup.length ? dup[0].id : undefined });
      return send(res, 200, r[0]);
    }

    if (req.method === "PATCH") {
      const b = await body(req);
      const l = (await q(`SELECT id, user_id, status FROM listings WHERE id = $1`, [+b.id]))[0];
      if (!l) return send(res, 404, { error: "Ad not found" });
      const own = l.user_id === u.id;
      if (isAdmin(u) && ["active", "rejected", "pending"].includes(b.status)) {
        await q(`UPDATE listings SET status = $1 WHERE id = $2`, [b.status, l.id]);
        await audit(u, "listing." + b.status, "listing:" + l.id);
        return send(res, 200, { ok: true });
      }
      if (isAdmin(u) && b.featured_days !== undefined) {
        const d = Math.max(0, Math.min(365, +b.featured_days || 0));
        await q(d ? `UPDATE listings SET featured_until = now() + ($2 || ' days')::interval WHERE id = $1` : `UPDATE listings SET featured_until = NULL WHERE id = $1`, d ? [l.id, String(d)] : [l.id]);
        await audit(u, d ? "listing.feature" : "listing.unfeature", "listing:" + l.id, d ? { days: d } : null);
        return send(res, 200, { ok: true });
      }
      if (!own && !isAdmin(u)) return send(res, 403, { error: "Not your ad" });
      if (b.use_credit) {
        if (l.status !== "active") return send(res, 400, { error: "Only live ads can be featured." });
        const sub = (await q(`UPDATE subscriptions SET credits_left = credits_left - 1 WHERE id = (SELECT id FROM subscriptions WHERE user_id = $1 AND status = 'active' AND ends_at > now() AND credits_left > 0 ORDER BY ends_at DESC LIMIT 1) RETURNING id, credits_left`, [u.id]))[0];
        if (!sub) return send(res, 400, { error: "You have no featured credits left. Buy a featured boost or upgrade your package." });
        await q(`UPDATE listings SET featured_until = GREATEST(COALESCE(featured_until, now()), now()) + interval '7 days' WHERE id = $1`, [l.id]);
        await audit(u, "listing.feature_credit", "listing:" + l.id, { credits_left: sub.credits_left });
        return send(res, 200, { ok: true, credits_left: sub.credits_left });
      }
      if (b.sold) { await q(`UPDATE listings SET status = 'sold', updated_at = now() WHERE id = $1`, [l.id]); await audit(u, "listing.sold", "listing:" + l.id); return send(res, 200, { ok: true }); }
      if (b.edit) {
        const a = readAd(b, u);
        if (a.error) return send(res, 400, a);
        // edits by unverified accounts go back to review; verified accounts and admins stay live
        const status = l.status === "active" && !(u.verified || isAdmin(u)) ? "pending" : (l.status === "rejected" ? "pending" : l.status);
        await q(`UPDATE listings SET purpose=$2, type=$3, society_id=$4, society_name=$5, title=$6, marla=$7, price=$8, beds=$9, baths=$10, phone=$11, description=$12, country=$13, city=$14, currency=$15, orig_price=$16, area_value=$17, area_unit=$18, status=$19, updated_at=now() WHERE id=$1`,
          [l.id, a.purpose, a.type, a.society_id, a.society_name, a.title, a.marla, a.price, a.beds, a.baths, a.phone, a.description, a.country, a.city, a.currency, a.orig_price, a.area_value, a.area_unit, status]);
        await audit(u, "listing.edit", "listing:" + l.id, { status });
        return send(res, 200, { ok: true, status });
      }
      return send(res, 400, { error: "Nothing to update" });
    }

    if (req.method === "DELETE") {
      const r = isAdmin(u) ? await q(`DELETE FROM listings WHERE id = $1 RETURNING id`, [+p.id]) : await q(`DELETE FROM listings WHERE id = $1 AND user_id = $2 RETURNING id`, [+p.id, u.id]);
      if (r.length) await audit(u, "listing.delete", "listing:" + p.id);
      return send(res, 200, { ok: true });
    }
    return send(res, 405, { error: "Method not allowed" });
  } catch (e) { console.error(e); return send(res, 500, { error: "Server error, please try again." }); }
};
