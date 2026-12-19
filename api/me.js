// Favourites and saved searches that follow the user across devices
const { sql, currentUser, body, send, clean, pushKeys, notifyUser } = require("./_lib");
const q = (t, p = []) => sql.query(t, p);
const safeUrl = s => /^[\w.\-]+\.html(\?[^\s<>"']*)?(#[\w-]*)?$/.test(s || "") ? clean(s, 400) : null;

module.exports = async (req, res) => {
  try {
    const u = await currentUser(req);
    if (!u) return send(res, 401, { error: "Please log in" });
    const what = req.query.what;

    // ---- phone / desktop alerts for new leads ----
    if (what === "push") {
      if (req.method === "GET") {
        const [{ n }] = await q(`SELECT count(*)::int AS n FROM push_subs WHERE user_id = $1`, [u.id]);
        const k = await pushKeys().catch(() => null);
        return send(res, 200, { ready: !!k, key: k ? k.publicKey : null, devices: n });
      }
      if (req.method === "POST") {
        const b = await body(req);
        if (b.test) { const sent = await notifyUser(u.id, { title: "🔔 Alerts are on", body: "You will get a notification like this for every new enquiry.", url: "/dashboard.html#leads" }); return send(res, 200, { sent }); }
        const s = b.subscription || {}, k = s.keys || {};
        if (!/^https:\/\/[\w.\-]+(:\d+)?\//.test(s.endpoint || "") || String(s.endpoint).length > 800 || !k.p256dh || !k.auth || String(k.p256dh).length > 200 || String(k.auth).length > 100)
          return send(res, 400, { error: "This browser did not give a valid subscription." });
        const [{ n }] = await q(`SELECT count(*)::int AS n FROM push_subs WHERE user_id = $1`, [u.id]);
        if (n >= 10) await q(`DELETE FROM push_subs WHERE id IN (SELECT id FROM push_subs WHERE user_id = $1 ORDER BY id LIMIT 1)`, [u.id]);
        await q(`INSERT INTO push_subs (user_id, endpoint, p256dh, auth, ua) VALUES ($1,$2,$3,$4,$5)
                 ON CONFLICT (endpoint) DO UPDATE SET user_id = EXCLUDED.user_id, p256dh = EXCLUDED.p256dh, auth = EXCLUDED.auth`,
          [u.id, s.endpoint, k.p256dh, k.auth, clean(req.headers["user-agent"], 200)]);
        return send(res, 200, { ok: true });
      }
      if (req.method === "DELETE") {
        const b = await body(req);
        if (b.all) await q(`DELETE FROM push_subs WHERE user_id = $1`, [u.id]);
        else await q(`DELETE FROM push_subs WHERE user_id = $1 AND endpoint = $2`, [u.id, String(b.endpoint || "")]);
        return send(res, 200, { ok: true });
      }
    }

    if (what === "favs") {
      if (req.method === "GET") return send(res, 200, { favs: await q(`SELECT ref, title, url, created_at FROM favorites WHERE user_id = $1 ORDER BY created_at DESC`, [u.id]) });
      const b = await body(req);
      if (req.method === "POST") {
        // b.items: [{ref, title, url}] — merge (used when a guest's saved items are synced after login)
        const items = (Array.isArray(b.items) ? b.items : [b]).slice(0, 300).filter(x => x && x.ref);
        for (const x of items) await q(`INSERT INTO favorites (user_id, ref, title, url) VALUES ($1,$2,$3,$4) ON CONFLICT (user_id, ref) DO UPDATE SET title = COALESCE(EXCLUDED.title, favorites.title), url = COALESCE(EXCLUDED.url, favorites.url)`, [u.id, clean(x.ref, 80), clean(x.title, 200) || null, safeUrl(x.url)]);
        return send(res, 200, { ok: true, n: items.length });
      }
      if (req.method === "DELETE") { await q(`DELETE FROM favorites WHERE user_id = $1 AND ref = $2`, [u.id, clean(req.query.ref, 80)]); return send(res, 200, { ok: true }); }
    }

    if (what === "searches") {
      if (req.method === "GET") return send(res, 200, { searches: await q(`SELECT id, name, url, created_at FROM saved_searches WHERE user_id = $1 ORDER BY created_at DESC`, [u.id]) });
      if (req.method === "POST") {
        const b = await body(req), url = safeUrl(b.url), name = clean(b.name, 100);
        if (!url || !name) return send(res, 400, { error: "Nothing to save" });
        const n = (await q(`SELECT count(*)::int AS n FROM saved_searches WHERE user_id = $1`, [u.id]))[0].n;
        if (n >= 50) return send(res, 400, { error: "You can keep up to 50 saved searches. Delete some first." });
        const r = await q(`INSERT INTO saved_searches (user_id, name, url) VALUES ($1,$2,$3) RETURNING id`, [u.id, name, url]);
        return send(res, 200, { id: r[0].id });
      }
      if (req.method === "DELETE") { await q(`DELETE FROM saved_searches WHERE id = $1 AND user_id = $2`, [+req.query.id, u.id]); return send(res, 200, { ok: true }); }
    }
    return send(res, 400, { error: "Unknown request" });
  } catch (e) { console.error(e); return send(res, 500, { error: "Server error, please try again." }); }
};
