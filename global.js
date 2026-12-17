/* ============ PrimeSociety Global layer: countries, categories, directory, search, globe ============ */
const GEO = {};
async function geo(path) {
  if (!GEO[path]) GEO[path] = fetch("data/geo/" + path).then(r => r.ok ? r.json() : null).catch(() => null);
  return GEO[path];
}
const POPULAR_CC = ["PK", "AE", "SA", "QA", "GB", "US", "TR", "CA", "AU", "MY", "SG", "EG", "OM", "BH", "KW", "IN", "TH", "ES", "PT", "DE", "FR"];
const flagOf = cc => cc ? String.fromCodePoint(...[...cc.toUpperCase()].map(c => 127397 + c.charCodeAt(0))) : "🌐";

/* ---------- property categories (global taxonomy) ---------- */
const ICON = {
  residential: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  commercial: '<rect x="4" y="3" width="10" height="18"/><path d="M14 9h6v12h-6"/><path d="M7 7h1M10 7h1M7 11h1M10 11h1M7 15h1M10 15h1M17 13h1M17 17h1"/>',
  apartments: '<rect x="5" y="2" width="14" height="20"/><path d="M9 6h1M14 6h1M9 10h1M14 10h1M9 14h1M14 14h1M10 22v-4h4v4"/>',
  societies: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  projects: '<path d="M4 21h16M6 21V9l6-4 6 4v12"/><path d="M3 5l9-3 9 3"/><path d="M10 21v-5h4v5"/>',
  land: '<path d="M3 20h18"/><path d="M5 20c0-4 3-6 7-6s7 2 7 6"/><path d="M12 14V6M9 9l3-3 3 3"/>',
  hospitality: '<path d="M3 18h18M5 18v-4a7 7 0 0 1 14 0v4"/><path d="M12 7V5M10 5h4"/>',
  investment: '<path d="M4 20V10M10 20V6M16 20v-7M22 20H2"/><path d="M4 8l6-4 6 6 5-5"/>',
};
const svgI = (k, s = 26) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICON[k] || ICON.residential}</svg>`;
const CATS = [
  {k: "residential", n: "Residential", d: "Houses, villas", types: ["House", "Plot", "File"], sub: ["Houses", "Apartments", "Flats", "Villas", "Luxury Homes", "Penthouses", "Residential Plots", "Gated Communities", "Housing Societies", "Townships"]},
  {k: "commercial", n: "Commercial", d: "Offices, shops", types: ["Commercial"], sub: ["Commercial Buildings", "Office Spaces", "Shopping Malls", "Retail Shops", "Showrooms", "Business Centers", "Warehouses", "Industrial Properties", "Commercial Plots"]},
  {k: "apartments", n: "Apartments", d: "Flats, penthouses", types: ["Flat"], sub: ["Apartments", "Flats", "Penthouses", "High-rise Apartments", "Serviced Apartments"]},
  {k: "societies", n: "Societies", d: "Communities", href: "developments.html", sub: ["Housing Societies", "Residential Communities", "Gated Communities", "Townships", "Master-Planned Cities"]},
  {k: "projects", n: "Projects", d: "Developments", proj: true, sub: ["New Housing Projects", "Residential Developments", "Commercial Developments", "Mixed-Use Projects", "Smart Cities", "Master-Planned Communities", "Waterfront Developments", "Resort Projects"]},
  {k: "land", n: "Land", d: "Plots, farms", types: ["Plot", "Farm House"], sub: ["Agricultural Land", "Farmhouses", "Industrial Land", "Development Land", "Investment Plots"]},
  {k: "hospitality", n: "Hotels & Resorts", d: "Hospitality", sub: ["Hotels", "Resorts", "Guest Houses", "Serviced Apartments"]},
  {k: "investment", n: "Investment", d: "Opportunities", proj: true, sub: ["Investment Properties", "Commercial Investment Opportunities", "Development Projects", "Rental Income Opportunities", "Property Portfolio Listings"]},
];
const catHref = c => c.href || "category.html?c=" + c.k;
function catTiles(el) {
  el.innerHTML = CATS.map(c => `<a class="gcat" href="${catHref(c)}"><span class="gi">${svgI(c.k)}</span><b>${c.n}</b><small>${c.d}</small></a>`).join("");
}

/* ---------- regulators: who verifies projects in each country ---------- */
const REGULATORS = {
  PK: [["Lahore", "LDA — Lahore Development Authority", "https://www.lda.gop.pk"], ["Islamabad", "CDA — Capital Development Authority", "https://www.cda.gov.pk/public/housing-schemes"], ["Rawalpindi", "RDA — Rawalpindi Development Authority", "https://rda.gop.pk"], ["Faisalabad", "FDA — Faisalabad Development Authority", "https://fda.gov.pk/schemes_private"], ["Karachi", "SBCA — Sindh Building Control Authority", "https://www.sbca.gos.pk"]],
  AE: [["Dubai", "Dubai Land Department (DLD) & RERA", "https://dubailand.gov.ae"], ["Abu Dhabi", "Department of Municipalities and Transport (DMT)", "https://www.dmt.gov.ae"], ["Sharjah & northern emirates", "Each emirate's land / real estate department", ""]],
  SA: [["All regions", "Real Estate General Authority (REGA)", "https://rega.gov.sa"]],
  QA: [["All", "Ministry of Justice — Real Estate Registration", "https://www.moj.gov.qa"]],
  GB: [["England & Wales", "HM Land Registry", "https://www.gov.uk/government/organisations/land-registry"]],
  TR: [["All provinces", "General Directorate of Land Registry and Cadastre (TKGM)", "https://www.tkgm.gov.tr"]],
  OM: [["All governorates", "Ministry of Housing and Urban Planning — land registration", ""]],
  BH: [["All", "Real Estate Regulatory Authority (RERA)", "https://www.rera.gov.bh"], ["Title deeds", "Survey and Land Registration Bureau", ""]],
  KW: [["All", "Ministry of Justice — Real Estate Registration and Authentication", ""]],
  US: [["Each county", "County recorder / register of deeds (title records vary by state)", ""]],
  CA: [["Each province", "Provincial land titles / land registry office", ""]],
  AU: [["Each state", "State land titles office (e.g. NSW Land Registry Services)", ""]],
  MY: [["Each state", "State Land and Mines Office (Pejabat Tanah dan Galian)", ""]],
  SG: [["Land titles", "Singapore Land Authority (SLA)", "https://www.sla.gov.sg"], ["Planning", "Urban Redevelopment Authority (URA)", "https://www.ura.gov.sg"]],
  TH: [["All provinces", "Department of Lands", "https://www.dol.go.th"]],
  ES: [["All regions", "Registro de la Propiedad (Property Registry)", ""]],
  PT: [["All districts", "Instituto dos Registos e do Notariado (IRN) — Land Registry", ""]],
  DE: [["Each district court", "Grundbuchamt (Land Registry)", ""]],
  FR: [["Each department", "Service de la publicité foncière (Land Registry)", ""]],
  EG: [["All governorates", "Real Estate Publicity Department (Ministry of Justice)", ""]],
  IN: [["Each state", "State Real Estate Regulatory Authority (RERA)", ""]],
};

/* ---------- Societies & Developments directory ---------- */
function allProjects() {
  const lhr = typeof SOCIETIES !== "undefined" ? SOCIETIES.map(s => ({
    id: "lhr" + s.id, n: s.n, city: "Lahore", st8: "Punjab", cc: "PK", type: /farm/i.test(s.n) ? "Farm housing scheme" : "Housing society",
    auth: "LDA", status: s.s, ok: /approved/i.test(s.s) ? 1 : 0, loc: s.l, dev: "", web: s.w || "", ph: s.p || "", g: s.g,
    src: "https://www.lda.gop.pk", srcN: "LDA approved private housing schemes list", url: "society.html?id=" + s.id, naksha: !!s.k,
  })) : [];
  return [...lhr, ...(typeof DIRECTORY !== "undefined" ? DIRECTORY : [])];
}
const projUrl = p => p.url || "project.html?id=" + encodeURIComponent(p.id);
function statusChip(p) {
  const cls = p.ok === 1 ? "ok" : p.ok === -1 ? "bad" : "mid";
  return `<span class="schip ${cls}">${esc(p.status || "Status not verified")}</span>`;
}
function projectCard(p) {
  const img = p.img ? `<div class="pc-img" style="background-image:url('${p.img}')"><span class="pc-flag2">${flagOf(p.cc)}</span></div>` : `<div class="pc-img none"><span class="pc-ico">${svgI(/commercial|business|financial/i.test(p.type) ? "commercial" : /resort|hotel/i.test(p.type) ? "hospitality" : /smart|master|city/i.test(p.type) ? "projects" : "residential", 34)}</span><span class="pc-flag2">${flagOf(p.cc)}</span></div>`;
  return `<a class="pcard" href="${projUrl(p)}">${img}
    <div class="pc-body"><div class="pc-top"><span class="pc-type">${esc(p.type || "Development")}</span>${p.naksha ? '<span class="pc-nak">Naksha</span>' : ""}</div>
    <h4>${esc(p.n)}</h4>
    <div class="pc-loc">📍 ${esc([p.loc && p.loc.length < 44 && !p.loc.toLowerCase().includes(p.city.toLowerCase()) ? p.loc : (p.loc && p.loc.length < 44 ? p.loc.replace(new RegExp(",?\\s*" + p.city + "$", "i"), "") : ""), p.city].filter(Boolean).join(", "))}</div>
    ${p.dev ? `<div class="pc-dev">🏗 ${esc(p.dev)}</div>` : ""}
    <div class="pc-foot">${statusChip(p)}${p.auth ? `<small>${esc(p.auth)}</small>` : ""}</div></div></a>`;
}
/* ---------- global search bar ---------- */
function globalSearch(el, opts = {}) {
  el.innerHTML = `
  <div class="gs-f"><span>${svgI("societies", 18)}</span><select id="gsC" aria-label="Country"><option value="">Select Country</option></select></div>
  <div class="gs-f"><span>${svgI("projects", 18)}</span><select id="gsS" aria-label="State / Province"><option value="">Select State</option></select></div>
  <div class="gs-f"><span>${svgI("apartments", 18)}</span><input id="gsCity" list="gsCityList" placeholder="Select City" aria-label="City"><datalist id="gsCityList"></datalist></div>
  <div class="gs-f"><span>${svgI("residential", 18)}</span><select id="gsT" aria-label="Property type"><option value="">Property Type</option>${CATS.map(c => `<optgroup label="${c.n}">${c.sub.map(s => `<option value="${c.k}|${s}">${s}</option>`).join("")}</optgroup>`).join("")}</select></div>
  <div class="gs-f"><span>${svgI("investment", 18)}</span><select id="gsP" aria-label="Purpose"><option value="">Buy / Rent</option><option value="sale">Buy</option><option value="rent">Rent</option><option value="invest">Investment</option></select></div>
  <div class="gs-f"><span style="font-weight:800">$</span><select id="gsR" aria-label="Price range"><option value="">Price Range</option><option value="0-50000">Up to 50,000</option><option value="50000-150000">50,000 – 150,000</option><option value="150000-500000">150,000 – 500,000</option><option value="500000-1000000">500,000 – 1M</option><option value="1000000-">1M +</option></select></div>
  <button class="btn btn-gold gs-go" id="gsGo">${'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>'} Search</button>`;
  geo("countries.json").then(C => {
    if (!C) return;
    const pop = POPULAR_CC.map(c => C.find(x => x.i2 === c)).filter(Boolean), rest = C.filter(x => !POPULAR_CC.includes(x.i2)).sort((a, b) => a.n.localeCompare(b.n));
    $("gsC").innerHTML = `<option value="">Select Country</option><optgroup label="Popular">${pop.map(c => `<option value="${c.i2}">${c.f} ${esc(c.n)}</option>`).join("")}</optgroup><optgroup label="All countries">${rest.map(c => `<option value="${c.i2}">${c.f} ${esc(c.n)}</option>`).join("")}</optgroup>`;
    $("gsR").options[0].text = "Price Range (" + (typeof CUR !== "undefined" ? CUR : "PKR") + ")";
    if (opts.cc) { $("gsC").value = opts.cc; fillStates(); }
  });
  async function fillStates() {
    const cc = $("gsC").value, S = (await geo("states.json")) || {};
    $("gsS").innerHTML = `<option value="">Select State</option>` + (S[cc] || []).map(s => `<option>${esc(s[0])}</option>`).join("");
    fillCities();
  }
  async function fillCities() {
    const cc = $("gsC").value; if (!cc) { $("gsCityList").innerHTML = ""; return; }
    const L = (await geo("cities/" + cc + ".json")) || [], st = $("gsS").value;
    let list = st ? L.filter(c => c[1] === st || st.includes(c[1]) || c[1].includes(st)) : L;
    if (!list.length) list = L;
    $("gsCityList").innerHTML = list.slice(0, 1500).map(c => `<option value="${esc(c[0])}">${esc(c[1])}</option>`).join("");
  }
  $("gsC").onchange = fillStates; $("gsS").onchange = fillCities;
  $("gsGo").onclick = () => {
    const q = new URLSearchParams();
    const v = {country: $("gsC").value, state: $("gsS").value, city: $("gsCity").value.trim(), type: $("gsT").value, purpose: $("gsP").value, price: $("gsR").value};
    Object.entries(v).forEach(([k, x]) => x && q.set(k, x));
    location.href = "search.html?" + q;
  };
}

/* ---------- interactive world globe ---------- */
const ARC_CITIES = [[74.35, 31.52], [55.27, 25.2], [-0.12, 51.5], [-74, 40.7], [2.35, 48.86], [-79.38, 43.65], [46.7, 24.7], [151.2, -33.87], [28.98, 41.01], [101.69, 3.14], [51.53, 25.29], [73.05, 33.68], [67.0, 24.86]];
function arcLine(a, b, n = 48) {
  const out = [];
  for (let i = 0; i <= n; i++) { const t = i / n; out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.sin(Math.PI * t) * Math.min(18, Math.hypot(b[0] - a[0], b[1] - a[1]) * .18)]); }
  return out;
}
async function worldGlobe(el, o = {}) {
  if (typeof maplibregl === "undefined") return null;
  const [W, C] = await Promise.all([geo("world.geojson"), geo("countries.json")]);
  if (!W) return null;
  const data = new Set(allProjects().map(p => p.cc));
  W.features.forEach(f => f.properties.has = data.has(f.properties.iso) ? 1 : 0);
  const P = allProjects().filter(p => p.g).map(p => ({type: "Feature", properties: {id: p.id, n: p.n, cc: p.cc, city: p.city, url: projUrl(p)}, geometry: {type: "Point", coordinates: [p.g[1], p.g[0]]}}));
  const arcs = ARC_CITIES.slice(1).map(b => ({type: "Feature", geometry: {type: "LineString", coordinates: arcLine(ARC_CITIES[0], b)}}));
  const map = new maplibregl.Map({
    container: el, attributionControl: false, center: o.center || [40, 22], zoom: o.zoom || (innerWidth < 700 ? 0.9 : 1.55), dragRotate: false, maxZoom: 9,
    style: {version: 8, glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf", sources: {}, layers: [{id: "bg", type: "background", paint: {"background-color": o.ocean || "#081a36"}}]},
  });
  map.on("style.load", () => {
    try { map.setProjection({type: "globe"}); } catch (e) {}
    try { map.setSky({"sky-color": "#06122a", "horizon-color": "#2f6fd6", "fog-color": "#06122a", "sky-horizon-blend": .7, "horizon-fog-blend": .5, "fog-ground-blend": .5, "atmosphere-blend": ["interpolate", ["linear"], ["zoom"], 0, 1, 5, 1, 7, 0]}); } catch (e) {}
    map.addSource("w", {type: "geojson", data: W, promoteId: "iso"});
    map.addSource("p", {type: "geojson", data: {type: "FeatureCollection", features: P}, cluster: true, clusterRadius: 38});
    map.addSource("a", {type: "geojson", data: {type: "FeatureCollection", features: arcs}});
    if (o.night) {
      map.addSource("day", {type: "raster", tileSize: 256, maxzoom: 8, tiles: ["https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/2004-08/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg"], attribution: "NASA Blue Marble / GIBS"});
      map.addLayer({id: "day", type: "raster", source: "day", paint: {"raster-hue-rotate": 15, "raster-saturation": .35, "raster-brightness-max": .95, "raster-brightness-min": .08, "raster-contrast": .1}});
      map.addSource("night", {type: "raster", tileSize: 256, maxzoom: 8, tiles: ["https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_CityLights_2012/default/2012-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpg"], attribution: "NASA Earth Observatory / GIBS"});
      map.addLayer({id: "night", type: "raster", source: "night", paint: {"raster-opacity": .5, "raster-saturation": -.2, "raster-brightness-min": 0, "raster-brightness-max": 1, "raster-contrast": .5}});

    }
    map.addLayer({id: "land", type: "fill", source: "w", paint: {"fill-color": o.night ? ["case", ["boolean", ["feature-state", "hover"], false], "#d4a537", "#1d4fa8"] : ["case", ["boolean", ["feature-state", "hover"], false], "#d4a537", ["==", ["get", "has"], 1], "#1f4f99", "#12305e"], "fill-opacity": o.night ? ["case", ["boolean", ["feature-state", "hover"], false], .55, .4] : .95}});
    map.addLayer({id: "border", type: "line", source: "w", paint: {"line-color": "#6fa8ff", "line-width": o.night ? .8 : .6, "line-opacity": o.night ? .75 : .55}});
    if (o.night) map.addLayer({id: "arcglow", type: "line", source: "a", paint: {"line-color": "#9cc2ff", "line-width": 4, "line-opacity": .25, "line-blur": 3}});
    map.addLayer({id: "arcs", type: "line", source: "a", paint: o.night ? {"line-color": "#e6f0ff", "line-width": 1.1, "line-opacity": .85} : {"line-color": "#9cc2ff", "line-width": 1.2, "line-opacity": .7, "line-dasharray": [2, 2]}});
    if (o.night) { map.addSource("ends", {type: "geojson", data: {type: "FeatureCollection", features: ARC_CITIES.map(c => ({type: "Feature", geometry: {type: "Point", coordinates: c}}))}});
      map.addLayer({id: "endglow", type: "circle", source: "ends", paint: {"circle-color": "#ffffff", "circle-radius": 7, "circle-opacity": .25, "circle-blur": 1}});
      map.addLayer({id: "end", type: "circle", source: "ends", paint: {"circle-color": "#ffffff", "circle-radius": 2.6}}); }
    if (o.points !== false) map.addLayer({id: "pc", type: "circle", source: "p", filter: ["has", "point_count"], paint: {"circle-color": "#d4a537", "circle-radius": ["step", ["get", "point_count"], 9, 20, 13, 100, 18], "circle-stroke-color": "#fff3cf", "circle-stroke-width": 1.5, "circle-opacity": .95}});
    if (o.points !== false) map.addLayer({id: "pcn", type: "symbol", source: "p", filter: ["has", "point_count"], layout: {"text-field": ["get", "point_count_abbreviated"], "text-font": ["Noto Sans Bold"], "text-size": 11}, paint: {"text-color": "#0b1a33"}});
    if (o.points !== false) map.addLayer({id: "pt", type: "circle", source: "p", filter: ["!", ["has", "point_count"]], paint: {"circle-color": "#ffd77a", "circle-radius": 4.5, "circle-stroke-color": "#0b1a33", "circle-stroke-width": 1.2}});
    let hov = null;
    map.on("mousemove", "land", e => { const id = e.features[0]?.properties.iso; if (hov !== id) { if (hov) map.setFeatureState({source: "w", id: hov}, {hover: false}); hov = id; if (id) map.setFeatureState({source: "w", id}, {hover: true}); } map.getCanvas().style.cursor = "pointer"; });
    map.on("mouseleave", "land", () => { if (hov) map.setFeatureState({source: "w", id: hov}, {hover: false}); hov = null; map.getCanvas().style.cursor = ""; });
    map.on("click", "land", e => { const f = e.features[0]; if (!f || !f.properties.iso) return; const c = (C || []).find(x => x.i2 === f.properties.iso); o.onCountry ? o.onCountry(f.properties.iso, c, e) : (location.href = "country.html?c=" + f.properties.iso); });
    if (o.points !== false) map.on("click", "pc", e => { const f = e.features[0]; map.getSource("p").getClusterExpansionZoom(f.properties.cluster_id).then(z => map.easeTo({center: f.geometry.coordinates, zoom: z})); e.preventDefault?.(); });
    if (o.points !== false) map.on("click", "pt", e => { const f = e.features[0]; new maplibregl.Popup({offset: 8}).setLngLat(f.geometry.coordinates).setHTML(`<b>${esc(f.properties.n)}</b><br><small>${esc(f.properties.city)}</small><br><a href="${f.properties.url}" style="color:#16407a;font-weight:700">View profile →</a>`).addTo(map); });
    map.on("mouseenter", "pt", () => map.getCanvas().style.cursor = "pointer");
    if (o.onReady) o.onReady(map);
  });
  // gentle auto-rotation until the visitor interacts
  let spin = o.spin !== false && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stop = () => spin = false; ["mousedown", "touchstart", "wheel"].forEach(ev => el.addEventListener(ev, stop, {passive: true}));
  (function rot() { if (!spin) return; if (map.getZoom() < 3) { const c = map.getCenter(); c.lng -= .12; map.jumpTo({center: c}); } requestAnimationFrame(rot); })();
  map.stopSpin = stop;
  return map;
}

/* ---------- unit + currency helpers for other countries ---------- */
const UNIT_NAMES = {marla: "Marla", kanal: "Kanal", sqft: "sq ft", sqm: "m²", sqyd: "sq yd", acre: "Acre", ha: "Hectare"};

/* ---------- hero skyline: lit world landmarks (drawn, no photos) ---------- */
function heroSkyline(cv) {
  const ctx = cv.getContext("2d"), dpr = Math.min(devicePixelRatio || 1, 2);
  let W, H, lights = [];
  const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  function draw() {
    W = cv.clientWidth; H = cv.clientHeight; if (!W || !H) return;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const r = rnd(11), g = ctx, k = H / 300; lights = [];
    const haze = g.createLinearGradient(0, H * .55, 0, H); haze.addColorStop(0, "rgba(227,181,76,0)"); haze.addColorStop(1, "rgba(227,181,76,.22)");
    g.fillStyle = haze; g.fillRect(0, H * .55, W, H * .45);
    const bodyGrad = (y) => { const gr = g.createLinearGradient(0, y, 0, H); gr.addColorStop(0, "#16305f"); gr.addColorStop(1, "#0a1a3a"); return gr; };
    const tower = (x, w, h, lit, back) => {
      g.fillStyle = back ? "rgba(28,58,112,.55)" : bodyGrad(H - h); g.fillRect(x, H - h, w, h);
      g.strokeStyle = back ? "rgba(120,170,255,.18)" : "rgba(140,185,255,.38)"; g.lineWidth = 1; g.strokeRect(x + .5, H - h + .5, w - 1, h);
      if (!back) for (let yy = H - h + 6; yy < H - 4; yy += 7) for (let xx = x + 4; xx < x + w - 4; xx += 6) { const v = r(); if (v > lit) { g.fillStyle = v > .93 ? "rgba(255,236,190,.95)" : "rgba(255,196,96,.75)"; g.fillRect(xx, yy, 2.4, 3); if (v > .985) lights.push([xx, yy]); } }
      if (r() > .7 && !back) { g.strokeStyle = "rgba(255,210,120,.7)"; g.beginPath(); g.moveTo(x + w / 2, H - h); g.lineTo(x + w / 2, H - h - 14 * k); g.stroke(); }
    };
    // back layer
    for (let x = 0; x < W;) { const w = 18 + r() * 30, h = H * (.22 + r() * .38); tower(x, w, h, 1, true); x += w + 2; }
    // mid layer with lit windows
    for (let x = 0; x < W;) { const w = 16 + r() * 30, h = H * (.10 + r() * .34); tower(x, w, h, .55); x += w + 3 + r() * 6; }
    const glow = (c, b) => { g.shadowColor = c; g.shadowBlur = b; };
    const noGlow = () => { g.shadowBlur = 0; };
    const gold = "rgba(255,206,110,.95)", goldF = "rgba(255,190,90,.20)";
    // Burj Khalifa
    (function (x) { const H0 = H * .98; const T = [[34, .18], [28, .34], [23, .5], [18, .63], [13, .74], [9, .83], [6, .9]]; let y = H;
      glow("rgba(160,200,255,.9)", 12); T.forEach(([w, f]) => { const top = H - H0 * f; g.fillStyle = bodyGrad(top); g.fillRect(x - w * k / 2, top, w * k, y - top); g.strokeStyle = "rgba(190,220,255,.9)"; g.strokeRect(x - w * k / 2, top, w * k, y - top); y = top; });
      g.beginPath(); g.moveTo(x - 2, y); g.lineTo(x, H - H0); g.lineTo(x + 2, y); g.stroke(); noGlow();
      for (let yy = H - H0 * .88; yy < H - 6; yy += 5) { g.fillStyle = "rgba(220,235,255,.85)"; g.fillRect(x - 1, yy, 2, 2.4); }
    })(W * .13);
    // supporting towers near Burj
    [[.07, .5], [.19, .62], [.23, .46], [.29, .55], [.33, .4]].forEach(([fx, fh]) => tower(W * fx, 26 * k, H * fh, .45));
    // Eiffel Tower
    (function (x) { const h = H * .92, bw = 70 * k;
      glow("rgba(255,190,90,1)", 14); g.strokeStyle = gold; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(x - bw, H); g.quadraticCurveTo(x - bw * .3, H - h * .38, x - 3, H - h * .93); g.lineTo(x + 3, H - h * .93); g.quadraticCurveTo(x + bw * .3, H - h * .38, x + bw, H); g.stroke();
      g.fillStyle = goldF; g.fill(); g.beginPath(); g.moveTo(x - bw * .55, H); g.quadraticCurveTo(x, H - h * .2, x + bw * .55, H); g.stroke();
      [[.25, .62], [.5, .3], [.72, .14]].forEach(([f, w]) => { g.fillStyle = gold; g.fillRect(x - bw * w, H - h * f, bw * w * 2, 3 * k); });
      g.lineWidth = .7; for (let i = 1; i < 16; i++) { const y = H - i * h * .055, w = bw * Math.pow(1 - i / 17, 1.6); g.beginPath(); g.moveTo(x - w, y); g.lineTo(x + w * .9, y - h * .055); g.moveTo(x + w, y); g.lineTo(x - w * .9, y - h * .055); g.stroke(); }
      g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, H - h * .93); g.lineTo(x, H - h); g.stroke(); noGlow();
    })(W * .44);
    // Statue of Liberty
    (function (x) { const h = H * .64; glow("rgba(255,200,110,.9)", 10); g.strokeStyle = gold; g.lineWidth = 1.3;
      g.fillStyle = bodyGrad(H - h * .3); g.fillRect(x - 22 * k, H - h * .3, 44 * k, h * .3); g.strokeRect(x - 22 * k, H - h * .3, 44 * k, h * .3);
      g.fillRect(x - 14 * k, H - h * .45, 28 * k, h * .15); g.strokeRect(x - 14 * k, H - h * .45, 28 * k, h * .15);
      g.beginPath(); g.moveTo(x - 9 * k, H - h * .45); g.lineTo(x - 6 * k, H - h * .82); g.lineTo(x + 6 * k, H - h * .82); g.lineTo(x + 9 * k, H - h * .45); g.closePath(); g.fillStyle = "rgba(70,130,110,.55)"; g.fill(); g.stroke();
      g.beginPath(); g.arc(x, H - h * .86, 5 * k, 0, 7); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(x + 5 * k, H - h * .8); g.lineTo(x + 12 * k, H - h * .97); g.stroke();
      glow("rgba(255,170,60,1)", 18); g.fillStyle = "#ffd27a"; g.beginPath(); g.ellipse(x + 12.5 * k, H - h, 3.2 * k, 5 * k, 0, 0, 7); g.fill(); noGlow();
    })(W * .54);
    [[.49, .3], [.585, .36], [.68, .5], [.72, .38], [.77, .56], [.8, .42], [.95, .5], [.99, .36]].forEach(([fx, fh]) => tower(W * fx, 24 * k, H * fh, .5));
    // Big Ben
    (function (x) { const h = H * .66, w = 18 * k; glow("rgba(255,200,110,.95)", 12); g.strokeStyle = gold; g.lineWidth = 1.3;
      g.fillStyle = bodyGrad(H - h); g.fillRect(x - w / 2, H - h * .8, w, h * .8); g.strokeRect(x - w / 2, H - h * .8, w, h * .8);
      g.fillStyle = "rgba(255,210,130,.35)"; g.fillRect(x - w / 2, H - h * .8, w, h * .8);
      g.beginPath(); g.moveTo(x - w / 2 - 2, H - h * .8); g.lineTo(x, H - h); g.lineTo(x + w / 2 + 2, H - h * .8); g.closePath(); g.fillStyle = "rgba(255,190,90,.5)"; g.fill(); g.stroke();
      glow("rgba(255,230,160,1)", 16); g.fillStyle = "#fff1c9"; g.beginPath(); g.arc(x, H - h * .72, 6 * k, 0, 7); g.fill(); noGlow();
      g.fillStyle = bodyGrad(H - h * .22); g.fillRect(x + w / 2, H - h * .22, 60 * k, h * .22); g.strokeStyle = "rgba(255,206,110,.6)"; g.strokeRect(x + w / 2, H - h * .22, 60 * k, h * .22);
      for (let i = 0; i < 9; i++) { g.fillStyle = "rgba(255,200,110,.8)"; g.fillRect(x + w / 2 + 4 + i * 6.5 * k, H - h * .18, 2.5, 5); }
    })(W * .63);
    // Sydney Opera House
    (function (x) { const s = k * 1.1; glow("rgba(255,235,190,.9)", 12);
      g.fillStyle = bodyGrad(H - 22 * s); g.fillRect(x - 70 * s, H - 22 * s, 150 * s, 22 * s);
      const sail = (sx, sc) => { g.beginPath(); g.moveTo(sx, H - 22 * s); g.quadraticCurveTo(sx + 6 * sc, H - 80 * sc, sx + 46 * sc, H - 86 * sc); g.quadraticCurveTo(sx + 34 * sc, H - 46 * sc, sx + 42 * sc, H - 22 * s); g.closePath(); g.fillStyle = "rgba(255,240,215,.9)"; g.fill(); g.strokeStyle = "rgba(255,210,140,1)"; g.stroke(); };
      sail(x - 64 * s, s); sail(x - 28 * s, s * 1.12); sail(x + 10 * s, s * .9); sail(x + 40 * s, s * .66); noGlow();
    })(W * .87);
    // foreground light line
    g.fillStyle = "rgba(255,206,110,.55)"; g.fillRect(0, H - 1.5, W, 1.5);
    cv._base = g.getImageData(0, 0, cv.width, cv.height);
  }
  draw(); let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(draw, 150); });
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let t0 = performance.now(), last = 0;
  (function tw(now) { requestAnimationFrame(tw); if (document.hidden || now - last < 120 || !cv._base) return; last = now;
    ctx.putImageData(cv._base, 0, 0); const t = (now - t0) / 1000;
    lights.forEach(([x, y], i) => { if (Math.sin(t * 1.3 + i * 1.7) > .3) { ctx.fillStyle = "rgba(255,240,200,1)"; ctx.fillRect(x - .5, y - .5, 3.4, 4); } }); })(performance.now());
}
