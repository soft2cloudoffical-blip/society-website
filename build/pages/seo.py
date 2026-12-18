import os, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")) + "/"
# Injects SEO + PWA tags into every page, writes robots.txt, sitemap.xml, manifest. Safe to run again.
import re, json, os, glob, datetime, subprocess
R = ROOT + ""; SITE = "https://globeazi.vercel.app"
PARAM = {"property.html", "society.html", "project.html", "ad.html", "agent.html", "devproject.html", "country.html", "category.html"}
PRIVATE = {"offline.html", "admin.html", "dashboard.html", "login.html", "invoice.html", "post-ad.html"}
DESC = {"admin.html": "Globeazi admin panel.", "contact.html": "Contact Globeazi — questions, partnerships and listing help.", "dashboard.html": "Your Globeazi account — ads, leads, favourites and billing.",
        "login.html": "Sign in or create a Globeazi account as a buyer, agent, dealer or developer.", "property.html": "Property for sale or rent — price, size, photos and seller contact on Globeazi.",
        "society.html": "Housing society details — official approval status, location, naksha and listings on Globeazi."}
for f in sorted(glob.glob(R + "*.html")):
    n = os.path.basename(f); h = open(f).read()
    h = re.sub(r"\n?<!--seo-->.*?<!--/seo-->", "", h, flags=re.S)
    tags = ([] if n in PARAM else [f'<link rel="canonical" href="{SITE}/{"" if n == "index.html" else n}">']) + ['<link rel="manifest" href="/manifest.webmanifest">', '<link rel="apple-touch-icon" href="/img/brand/icon-180.png">', '<meta name="apple-mobile-web-app-capable" content="yes">', '<meta name="mobile-web-app-capable" content="yes">']
    if n not in ("offline.html", "admin.html", "invoice.html"): tags.append('<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};</script><script defer src="/_vercel/insights/script.js"></script>')
    if n in PRIVATE: tags.append('<meta name="robots" content="noindex, follow">')
    if '<meta name="description"' not in h: tags.append(f'<meta name="description" content="{DESC.get(n, "Globeazi — property marketplace.")}">')
    if '<meta name="theme-color"' not in h: tags.append('<meta name="theme-color" content="#0b2447">')
    if n == "index.html":
        tags.append('<script type="application/ld+json">' + json.dumps({"@context": "https://schema.org", "@graph": [
            {"@type": "Organization", "name": "Globeazi", "url": SITE, "logo": SITE + "/img/brand/icon-512.png", "slogan": "Soar to every property, worldwide."},
            {"@type": "WebSite", "name": "Globeazi", "url": SITE, "potentialAction": {"@type": "SearchAction", "target": SITE + "/search.html?q={q}", "query-input": "required name=q"}}]}) + '</script>')
    h = h.replace("</head>", "<!--seo-->\n" + "\n".join(tags) + "\n<!--/seo-->\n</head>", 1)
    open(f, "w").write(h)
# ---- sitemap from the data ----
out = subprocess.run(["node", "-e", """
global.window = global; const fs = require('fs'); const vm = require('vm');
for (const f of ['data.js', 'data/directory.js', 'data/directory-world.js']) { try { vm.runInThisContext(fs.readFileSync(f, 'utf8').replace(/^const /gm, 'var ')); } catch (e) {} }
const soc = (typeof SOCIETIES !== 'undefined' ? SOCIETIES : []).map(s => s.id);
const dir = [...(typeof DIRECTORY !== 'undefined' ? DIRECTORY : []), ...(typeof DIRECTORY_WORLD !== 'undefined' ? DIRECTORY_WORLD : [])].filter(p => !p.url).map(p => p.id);
const cc = [...new Set([...(typeof DIRECTORY !== 'undefined' ? DIRECTORY : []), ...(typeof DIRECTORY_WORLD !== 'undefined' ? DIRECTORY_WORLD : [])].map(p => p.cc))];
console.log(JSON.stringify({soc, dir, cc}));
"""], cwd=R, capture_output=True, text=True)
d = json.loads(out.stdout)
today = datetime.date.today().isoformat()
urls = [(SITE + "/" + ("" if n == "index.html" else n), "daily" if n in ("index.html", "properties.html", "classifieds.html", "devprojects.html") else "weekly")
        for n in sorted(os.path.basename(x) for x in glob.glob(R + "*.html")) if n not in PRIVATE and n not in ("property.html", "society.html", "project.html", "ad.html", "agent.html", "devproject.html", "country.html", "compare.html")]
from urllib.parse import quote
urls += [(f"{SITE}/society.html?id={i}", "monthly") for i in d["soc"]]
urls += [(f"{SITE}/project.html?id={quote(str(i))}", "monthly") for i in d["dir"]]
urls += [(f"{SITE}/country.html?cc={c}", "weekly") for c in d["cc"] if c]
esc = lambda s: s.replace("&", "&amp;")
open(R + "sitemap.xml", "w").write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "\n".join(f"<url><loc>{esc(u)}</loc><lastmod>{today}</lastmod><changefreq>{c}</changefreq></url>" for u, c in urls) + "\n</urlset>\n")
open(R + "robots.txt", "w").write(f"User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /admin.html\nDisallow: /dashboard.html\nDisallow: /invoice.html\n\nSitemap: {SITE}/sitemap.xml\n")
json.dump({"name": "Globeazi — Property worldwide", "short_name": "Globeazi", "description": "Soar to every property, worldwide.", "start_url": "/?source=pwa", "scope": "/", "display": "standalone",
           "background_color": "#0b2447", "theme_color": "#0b2447", "icons": [{"src": "/img/brand/icon-192.png", "sizes": "192x192", "type": "image/png"}, {"src": "/img/brand/icon-512.png", "sizes": "512x512", "type": "image/png"},
           {"src": "/img/brand/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}],
           "shortcuts": [{"name": "Properties", "url": "/properties.html"}, {"name": "Classifieds", "url": "/classifieds.html"}, {"name": "My account", "url": "/dashboard.html"}]}, open(R + "manifest.webmanifest", "w"), indent=1)
print("sitemap urls:", len(urls))
