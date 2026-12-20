// local stand-in for Vercel: static files + /api/* functions
const http = require("http"), fs = require("fs"), path = require("path"), url = require("url");
if (!process.env.DATABASE_URL) { console.error("Set DATABASE_URL first (use a Neon test branch, not production)"); process.exit(1); }
process.env.JWT_SECRET = process.env.JWT_SECRET || "local-test"; process.env.ADMIN_EMAILS = process.env.ADMIN_EMAILS || "admin@test.local";
const ROOT = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg"};
http.createServer(async (req, res) => {
  const u = url.parse(req.url, true);
  if (u.pathname.startsWith("/api/")) {
    const f = path.join(ROOT, "api", u.pathname.slice(5).replace(/\W/g, "") + ".js");
    if (!fs.existsSync(f)) { res.statusCode = 404; return res.end("{}"); }
    let raw = ""; req.on("data", c => raw += c); await new Promise(r => req.on("end", r));
    req.query = u.query; try { req.body = raw ? JSON.parse(raw) : {}; } catch (e) { req.body = {}; }
    res.status = c => { res.statusCode = c; return res; };
    req.headers["x-forwarded-for"] = req.headers["x-forwarded-for"] || "127.0.0.1";
    const origSet = res.setHeader.bind(res); res.setHeader = (k, v) => origSet(k, k.toLowerCase() === "set-cookie" ? String(v).replace("; Secure", "") : v);
    try { await require(f)(req, res); } catch (e) { console.error(e); res.statusCode = 500; res.end("{}"); }
    return;
  }
  let p = path.join(ROOT, decodeURIComponent(u.pathname === "/" ? "/index.html" : u.pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.statusCode = 404; return res.end("not found"); }
  res.setHeader("Content-Type", MIME[path.extname(p)] || "application/octet-stream"); fs.createReadStream(p).pipe(res);
}).listen(process.env.PORT || 8790, () => console.log("Propzoria dev server: http://localhost:" + (process.env.PORT || 8790)));
