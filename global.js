/* ============ PrimeSociety Global layer: countries, categories, directory, search, globe ============ */
const GEO = {};
async function geo(path) {
  if (!GEO[path]) GEO[path] = fetch("data/geo/" + path).then(r => r.ok ? r.json() : null).catch(() => null);
  return GEO[path];
}
const POPULAR_CC = ["PK", "AE", "SA", "QA", "GB", "TR", "US", "CA", "AU", "MY", "OM", "BH", "KW", "DE", "ES", "PT", "GR", "TH"];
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
  return `<a class="pcard" href="${projUrl(p)}">
    <div class="pc-top"><span class="pc-flag">${flagOf(p.cc)}</span><span class="pc-type">${esc(p.type || "Development")}</span>${p.naksha ? '<span class="pc-nak">Naksha</span>' : ""}</div>
    <h4>${esc(p.n)}</h4>
    <div class="pc-loc">📍 ${esc([p.loc && p.loc.length < 44 && !p.loc.toLowerCase().includes(p.city.toLowerCase()) ? p.loc : (p.loc && p.loc.length < 44 ? p.loc.replace(new RegExp(",?\\s*" + p.city + "$", "i"), "") : ""), p.city].filter(Boolean).join(", "))}</div>
    ${p.dev ? `<div class="pc-dev">🏗 ${esc(p.dev)}</div>` : ""}
    <div class="pc-foot">${statusChip(p)}${p.auth ? `<small>${esc(p.auth)}</small>` : ""}</div></a>`;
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
    map.addLayer({id: "land", type: "fill", source: "w", paint: {"fill-color": ["case", ["boolean", ["feature-state", "hover"], false], "#d4a537", ["==", ["get", "has"], 1], "#1f4f99", "#12305e"], "fill-opacity": .95}});
    map.addLayer({id: "border", type: "line", source: "w", paint: {"line-color": "#5b9dff", "line-width": .6, "line-opacity": .55}});
    map.addLayer({id: "arcs", type: "line", source: "a", paint: {"line-color": "#9cc2ff", "line-width": 1.2, "line-opacity": .7, "line-dasharray": [2, 2]}});
    map.addLayer({id: "pc", type: "circle", source: "p", filter: ["has", "point_count"], paint: {"circle-color": "#d4a537", "circle-radius": ["step", ["get", "point_count"], 9, 20, 13, 100, 18], "circle-stroke-color": "#fff3cf", "circle-stroke-width": 1.5, "circle-opacity": .95}});
    map.addLayer({id: "pcn", type: "symbol", source: "p", filter: ["has", "point_count"], layout: {"text-field": ["get", "point_count_abbreviated"], "text-font": ["Noto Sans Bold"], "text-size": 11}, paint: {"text-color": "#0b1a33"}});
    map.addLayer({id: "pt", type: "circle", source: "p", filter: ["!", ["has", "point_count"]], paint: {"circle-color": "#ffd77a", "circle-radius": 4.5, "circle-stroke-color": "#0b1a33", "circle-stroke-width": 1.2}});
    let hov = null;
    map.on("mousemove", "land", e => { const id = e.features[0]?.properties.iso; if (hov !== id) { if (hov) map.setFeatureState({source: "w", id: hov}, {hover: false}); hov = id; if (id) map.setFeatureState({source: "w", id}, {hover: true}); } map.getCanvas().style.cursor = "pointer"; });
    map.on("mouseleave", "land", () => { if (hov) map.setFeatureState({source: "w", id: hov}, {hover: false}); hov = null; map.getCanvas().style.cursor = ""; });
    map.on("click", "land", e => { const f = e.features[0]; if (!f || !f.properties.iso) return; const c = (C || []).find(x => x.i2 === f.properties.iso); o.onCountry ? o.onCountry(f.properties.iso, c, e) : (location.href = "country.html?c=" + f.properties.iso); });
    map.on("click", "pc", e => { const f = e.features[0]; map.getSource("p").getClusterExpansionZoom(f.properties.cluster_id).then(z => map.easeTo({center: f.geometry.coordinates, zoom: z})); e.preventDefault?.(); });
    map.on("click", "pt", e => { const f = e.features[0]; new maplibregl.Popup({offset: 8}).setLngLat(f.geometry.coordinates).setHTML(`<b>${esc(f.properties.n)}</b><br><small>${esc(f.properties.city)}</small><br><a href="${f.properties.url}" style="color:#16407a;font-weight:700">View profile →</a>`).addTo(map); });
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
