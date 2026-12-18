const { sql, ADMINS, ROLES, sign, hashPass, checkPass, currentUser, setToken, body, send, clean, audit } = require("./_lib");

const PUBLIC = "id, name, email, phone, agency, role, status, verified, city, country, bio, website, created_at";

module.exports = async (req, res) => {
  try {
    const action = req.query.action;
    if (req.method === "GET" && action === "me") {
      const u = await currentUser(req);
      return send(res, 200, { user: u });
    }
    // public profile of an agent / dealer / developer
    if (req.method === "GET" && action === "profile") {
      const r = await sql.query(`SELECT id, name, agency, role, verified, city, country, bio, website, created_at,
        (SELECT count(*)::int FROM listings l WHERE l.user_id = users.id AND l.status = 'active') AS live_ads
        FROM users WHERE id = $1 AND status = 'active' AND role <> 'buyer'`, [+req.query.id]);
      if (!r.length) return send(res, 404, { error: "Profile not found" });
      return send(res, 200, { profile: r[0] });
    }
    if (req.method !== "POST") return send(res, 405, { error: "Method not allowed" });
    const b = await body(req);

    if (action === "register") {
      const name = clean(b.name, 80), email = clean(b.email, 120).toLowerCase(), phone = clean(b.phone, 20), agency = clean(b.agency, 100), pw = String(b.password || "");
      const type = ROLES[b.role] ? b.role : "dealer";
      if (!name || !/^\S+@\S+\.\S+$/.test(email) || phone.replace(/\D/g, "").length < 10) return send(res, 400, { error: "Please fill name, a valid email and phone number." });
      if (pw.length < 8) return send(res, 400, { error: "Password must be at least 8 characters." });
      if ((type === "developer" || type === "dealer") && !agency) return send(res, 400, { error: "Please enter your company / agency name." });
      const exists = await sql`SELECT 1 FROM users WHERE email = ${email}`;
      if (exists.length) return send(res, 409, { error: "An account with this email already exists. Please log in." });
      const role = ADMINS.includes(email) ? "admin" : type;
      const r = await sql.query(`INSERT INTO users (name, email, phone, agency, role, pass_hash, city, country, last_login) VALUES ($1,$2,$3,$4,$5,$6,$7,$8, now()) RETURNING ${PUBLIC}`,
        [name, email, phone, agency || null, role, hashPass(pw), clean(b.city, 60) || null, clean(b.country, 2).toUpperCase() || "PK"]);
      await audit(r[0], "account.register", "user:" + r[0].id, { role });
      setToken(res, sign({ uid: r[0].id }));
      return send(res, 200, { user: r[0] });
    }
    if (action === "login") {
      const email = clean(b.email, 120).toLowerCase();
      const r = await sql`SELECT * FROM users WHERE email = ${email}`;
      if (!r.length || !checkPass(String(b.password || ""), r[0].pass_hash)) return send(res, 401, { error: "Wrong email or password." });
      let u = r[0];
      if (u.status === "blocked") return send(res, 403, { error: "This account has been suspended. Please contact support." });
      if (ADMINS.includes(email) && u.role !== "admin") { await sql`UPDATE users SET role = 'admin' WHERE id = ${u.id}`; u.role = "admin"; }
      await sql`UPDATE users SET last_login = now() WHERE id = ${u.id}`;
      setToken(res, sign({ uid: u.id }));
      const { pass_hash, ...pub } = u;
      return send(res, 200, { user: pub });
    }
    if (action === "update") {
      const u = await currentUser(req);
      if (!u) return send(res, 401, { error: "Please log in" });
      const name = clean(b.name, 80) || u.name, phone = clean(b.phone, 20) || u.phone;
      const website = /^https?:\/\//.test(b.website || "") ? clean(b.website, 200) : null;
      const r = await sql.query(`UPDATE users SET name = $2, phone = $3, agency = $4, city = $5, country = $6, bio = $7, website = $8 WHERE id = $1 RETURNING ${PUBLIC}`,
        [u.id, name, phone, clean(b.agency, 100) || null, clean(b.city, 60) || null, clean(b.country, 2).toUpperCase() || u.country, clean(b.bio, 1000) || null, website]);
      if (b.password) {
        if (String(b.password).length < 8) return send(res, 400, { error: "New password must be at least 8 characters." });
        const cur = await sql`SELECT pass_hash FROM users WHERE id = ${u.id}`;
        if (!checkPass(String(b.old_password || ""), cur[0].pass_hash)) return send(res, 400, { error: "Current password is wrong." });
        await sql`UPDATE users SET pass_hash = ${hashPass(String(b.password))} WHERE id = ${u.id}`;
        await audit(u, "account.password", "user:" + u.id);
      }
      return send(res, 200, { user: r[0] });
    }
    if (action === "logout") { setToken(res, null); return send(res, 200, { ok: true }); }
    return send(res, 400, { error: "Unknown action" });
  } catch (e) { console.error(e); return send(res, 500, { error: "Server error, please try again." }); }
};
