const { sql, ADMINS, sign, hashPass, checkPass, currentUser, setToken, body, send, clean } = require("./_lib");

module.exports = async (req, res) => {
  try {
    const action = req.query.action;
    if (req.method === "GET" && action === "me") {
      const u = await currentUser(req);
      return send(res, 200, { user: u });
    }
    if (req.method !== "POST") return send(res, 405, { error: "Method not allowed" });
    const b = await body(req);

    if (action === "register") {
      const name = clean(b.name, 80), email = clean(b.email, 120).toLowerCase(), phone = clean(b.phone, 20), agency = clean(b.agency, 100), pw = String(b.password || "");
      if (!name || !/^\S+@\S+\.\S+$/.test(email) || phone.replace(/\D/g, "").length < 10) return send(res, 400, { error: "Please fill name, a valid email and phone number." });
      if (pw.length < 8) return send(res, 400, { error: "Password must be at least 8 characters." });
      const exists = await sql`SELECT 1 FROM users WHERE email = ${email}`;
      if (exists.length) return send(res, 409, { error: "An account with this email already exists. Please log in." });
      const role = ADMINS.includes(email) ? "admin" : "dealer";
      const r = await sql`INSERT INTO users (name, email, phone, agency, role, pass_hash) VALUES (${name}, ${email}, ${phone}, ${agency || null}, ${role}, ${hashPass(pw)}) RETURNING id, name, email, phone, agency, role`;
      setToken(res, sign({ uid: r[0].id }));
      return send(res, 200, { user: r[0] });
    }
    if (action === "login") {
      const email = clean(b.email, 120).toLowerCase();
      const r = await sql`SELECT * FROM users WHERE email = ${email}`;
      if (!r.length || !checkPass(String(b.password || ""), r[0].pass_hash)) return send(res, 401, { error: "Wrong email or password." });
      let u = r[0];
      if (ADMINS.includes(email) && u.role !== "admin") { await sql`UPDATE users SET role = 'admin' WHERE id = ${u.id}`; u.role = "admin"; }
      setToken(res, sign({ uid: u.id }));
      return send(res, 200, { user: { id: u.id, name: u.name, email: u.email, phone: u.phone, agency: u.agency, role: u.role } });
    }
    if (action === "logout") { setToken(res, null); return send(res, 200, { ok: true }); }
    return send(res, 400, { error: "Unknown action" });
  } catch (e) { console.error(e); return send(res, 500, { error: "Server error, please try again." }); }
};
