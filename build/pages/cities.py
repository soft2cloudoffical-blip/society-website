# One static page per Pakistani city with 5+ schemes in the directory: /city/<slug>.html, plus the hub /cities.html.
# Content is written into the HTML (good for Google); live ads load on top. Run seo.py after this.
import os, sys, json, re, subprocess, html, datetime
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")) + "/"
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shell import page
data = json.loads(subprocess.run(["node", "-e", """
global.window = global; const fs = require('fs'), vm = require('vm');
for (const f of ['data.js', 'data/directory.js', 'global.js']) vm.runInThisContext(fs.readFileSync(f, 'utf8').replace(/^const /gm, 'var ').replace(/^let /gm, 'var '));
const P = allProjects().filter(p => p.cc === 'PK').map(p => ({n: p.n, city: (p.city || '').trim(), st8: p.st8 || '', auth: p.auth || '', status: p.status || '', ok: p.ok, loc: p.loc || '', type: p.type || '', url: projUrl(p), src: p.src || '', srcN: p.srcN || ''}));
console.log(JSON.stringify(P));
"""], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
E = html.escape
slug = lambda s: re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")
by = {}
for p in data: by.setdefault(p["city"], []).append(p)
cities = sorted(((c, L) for c, L in by.items() if c and len(L) >= 5), key=lambda x: -len(x[1]))
os.makedirs(ROOT + "city", exist_ok=True)
for f in os.listdir(ROOT + "city"):
    if f.endswith(".html"): os.remove(ROOT + "city/" + f)
month = datetime.date.today().strftime("%B %Y")
def chip(p):
    cls = "ok" if p["ok"] == 1 else "bad" if p["ok"] == -1 else "mid"
    return f'<span class="schip {cls}">{E(p["status"] or "Status not verified")}</span>'
for c, L in cities:
    ok = [p for p in L if p["ok"] == 1]; bad = [p for p in L if p["ok"] == -1]; mid = [p for p in L if p["ok"] not in (1, -1)]
    auths = sorted({p["auth"] for p in L if p["auth"]}); st8 = next((p["st8"] for p in L if p["st8"]), "")
    srcs = {}
    for p in L:
        if p["src"]: srcs[p["src"]] = p["srcN"] or p["src"]
    L2 = sorted(L, key=lambda p: ({1: 0, 0: 1, -1: 2}.get(p["ok"], 1), p["n"].lower()))
    rows = "\n".join(f'<tr data-s="{ {1: "ok", -1: "bad"}.get(p["ok"], "mid") }"><td><a href="{E(p["url"])}"><b>{E(p["n"])}</b></a><br><small>{E(p["loc"])}</small></td><td>{chip(p)}</td><td>{E(p["auth"])}</td></tr>' for p in L2)
    title = f"Housing societies in {c}: {len(ok)} approved, {len(bad)} illegal"
    desc = f"Official list of {len(L)} housing societies and schemes in {c}{', ' + st8 if st8 else ''}: {len(ok)} approved and {len(bad)} illegal or unapproved, from {', '.join(auths) or 'official'} lists. Updated {month}."
    body = f'''<section class="ghero-sub"><div class="wrap"><div class="crumbs"><a href="index.html">Home</a> › <a href="cities.html">Cities</a> › {E(c)}</div>
<h1>Housing societies in {E(c)}</h1>
<p>{E(c)} has <b>{len(L):,}</b> housing societies and schemes in our directory: <b>{len(ok):,} approved</b>, <b>{len(bad):,} illegal or unapproved</b>{f" and {len(mid):,} with another status" if mid else ""}. Every status comes from {E(", ".join(auths) or "an official")} list{"s" if len(auths) != 1 else ""} — check with the authority before you pay.</p></div></section>
<section style="padding-top:18px"><div class="wrap">
<div class="city-kpi"><div><b>{len(L):,}</b><span>Schemes listed</span></div><div class="ok"><b>{len(ok):,}</b><span>Approved</span></div><div class="bad"><b>{len(bad):,}</b><span>Illegal / unapproved</span></div><div><b id="cAds">—</b><span>Live ads</span></div></div>
<div class="panel" id="cAdsBox" style="display:none"><h3>Property for sale and rent in {E(c)}</h3><div class="pgrid" id="cAdsGrid"></div><a class="btn btn-outline btn-sm" style="margin-top:12px" href="properties.html?fq={E(c)}">See all ads in {E(c)} →</a></div>
<div class="panel"><h3><span>All schemes in {E(c)}</span><span><input id="cq" class="mini" placeholder="Search name or area" style="min-width:200px"> <select id="cs" class="mini"><option value="">All</option><option value="ok">Approved</option><option value="bad">Illegal / unapproved</option><option value="mid">Other</option></select></span></h3>
<div class="tbl-wrap"><table class="rtable" id="ct"><thead><tr><th>Scheme</th><th>Status</th><th>Authority</th></tr></thead><tbody>
{rows}
</tbody></table></div>
<p class="src">Sources: {" · ".join(f'<a href="{E(u)}" target="_blank" rel="noopener nofollow">{E(n)}</a>' for u, n in list(srcs.items())[:8])}. A status can change after a list is published.</p></div>
<div class="cl-cta"><div><h3>Selling in {E(c)}?</h3><p>Post your plot, house or flat free. Buyers see the society's official status next to your ad.</p></div><a class="btn btn-gold" href="dashboard.html#post">Post a free ad</a></div>
</div></section>'''
    script = f'''
const filt = () => {{ const q = $("cq").value.toLowerCase().trim(), s = $("cs").value;
  document.querySelectorAll("#ct tbody tr").forEach(r => r.style.display = (!s || r.dataset.s === s) && (!q || r.textContent.toLowerCase().includes(q)) ? "" : "none"); }};
$("cq").oninput = $("cs").onchange = filt;
fetchPortalListings("city={c.replace('"', '')}&limit=8").then(r => {{ $("cAds").textContent = r.length ? (r.length >= 8 ? "8+" : r.length) : "0"; if (r.length) {{ $("cAdsBox").style.display = ""; $("cAdsGrid").innerHTML = r.map(propertyCard).join(""); }} }}).catch(() => {{ $("cAds").textContent = "0"; }});
'''
    h = page(title + " | Propzoria", desc, body, script, "Societies")
    h = h.replace("<head>", '<head>\n<base href="/">', 1)
    open(ROOT + f"city/{slug(c)}.html", "w").write(h)
# hub
small = sorted(((c, L) for c, L in by.items() if c and len(L) < 5), key=lambda x: x[0])
cards = "".join(f'<a class="city-card" href="city/{slug(c)}.html"><b>{E(c)}</b><span>{len(L):,} schemes · {sum(1 for p in L if p["ok"] == 1):,} approved · {sum(1 for p in L if p["ok"] == -1):,} illegal</span></a>' for c, L in cities)
more = ", ".join(f'<a href="developments.html?dc=PK&dcity={E(c)}">{E(c)}</a> ({len(L)})' for c, L in small)
body = f'''<section class="ghero-sub"><div class="wrap"><div class="crumbs"><a href="index.html">Home</a> › Cities</div>
<h1>Housing societies by city in Pakistan</h1><p>{len(data):,} schemes in {len(by)} cities, each with its official approval status. Pick a city to see every approved and illegal scheme.</p></div></section>
<section style="padding-top:18px"><div class="wrap"><div class="city-grid">{cards}</div>
<div class="panel" style="margin-top:22px"><h3>Smaller towns</h3><p style="line-height:1.9">{more}</p></div></div></section>'''
open(ROOT + "cities.html", "w").write(page("Housing societies by city in Pakistan — approved & illegal | Propzoria", f"Approved and illegal housing societies in {len(by)} Pakistani cities, from official authority lists.", body, "", "Societies"))
print("city pages:", len(cities))
