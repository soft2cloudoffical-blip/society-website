/* ================== EDIT YOUR BUSINESS DETAILS HERE ================== */
const CONFIG = {
  name: "Propzoria",
  tagline: "Soar to every property, worldwide.",
  phone: "+92 300 1234567",
  whatsapp: "923001234567",          // country code + number, no +
  email: "info@propzoria.com",
  address: "Office 12, Main Boulevard, Lahore"
};
/* ===================================================================== */

const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch (e) { return d } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} }
};
const AREAS = ["Raiwind Road","Ferozepur Road","Defence Road / Bedian Road","Multan Road","GT Road / Shalimar / Manawan","Johar Town / Model Town","Canal Road","Wagah / Burki Road","Central Lahore"];
const AREA_SHORT = {"Raiwind Road":"RR","Ferozepur Road":"FR","Defence Road / Bedian Road":"DR","Multan Road":"MR","GT Road / Shalimar / Manawan":"GT","Johar Town / Model Town":"JT","Canal Road":"CR","Wagah / Burki Road":"WB","Central Lahore":"CL"};
const socById = id => SOCIETIES.find(s => s.id === +id);
const initials = n => n.replace(/\(.*?\)/g, "").split(/[\s-]+/).filter(w => /^[A-Za-z]/.test(w) && !/^(of|the|and|e|housing|scheme|society|cooperative|coop\.?|town|ph|phase)$/i.test(w)).slice(0, 3).map(w => w[0].toUpperCase()).join("") || "LDA";
const thumbHTML = s => s.k
  ? `<img src="thumbs/${s.k}" alt="${esc(s.n)} approved layout plan (naksha)" loading="lazy" onerror="this.outerHTML='<div class=ph>${initials(s.n)}</div>'">`
  : `<div class="ph">${initials(s.n)}<small>${esc(s.a)}</small></div>`;
const statusTag = st => {
  const c = /Finally/.test(st) ? "" : /Technically/.test(st) ? "blue" : /TMA|Union/.test(st) ? "gray" : /not listed/.test(st) ? "gray" : "";
  return `<span class="tag ${c}">${esc(st.replace(" (status not listed)", ""))}</span>`;
};
const mapsSearch = s => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.n + ", Lahore")}`;
const telHref = p => "tel:" + p.replace(/[^\d+]/g, "");
const waNum = p => { const d = p.replace(/\D/g, ""); return /^923\d{9}$/.test(d) ? d : null; };

const rateGroup = s => (typeof RATE_BY_ID !== "undefined" && RATE_BY_ID[s.id] !== undefined) ? RATES[RATE_BY_ID[s.id]] : null;
function rateSummary(g) {
  if (!g) return "";
  const r = g.r.find(x => /^5 Marla$/.test(x.s) && /Residential plot/.test(x.t)) || g.r.find(x => /Residential plot/.test(x.t)) || g.r[0];
  return `${r.s}: PKR ${pkr(r.p)}`;
}
function societyCard(s) {
  return `<a class="scard" href="society.html?id=${s.id}">
    <div class="thumb">${thumbHTML(s)}<div class="tagrow">${statusTag(s.s)}${s.k ? '<span class="tag light">Naksha</span>' : ""}${rateGroup(s) ? '<span class="tag gold">Rates</span>' : ""}</div></div>
    <div class="body"><h4>${esc(s.n)}</h4><div class="loc">📍 ${esc(s.l)}</div>${rateGroup(s) ? `<div class="rate-line">💰 ${esc(rateSummary(rateGroup(s)))}</div>` : ""}
      <div class="foot"><span>${esc(s.a)}</span><span>${s.p ? "📞 " : ""}${s.w ? "🌐 " : ""}${s.d ? "📅 " + esc(s.d.replace(" (Rev.)", "")) : ""}</span></div>
    </div></a>`;
}

/* ---------- price-guide listings (estimated from area rates, linked to real societies) ---------- */
const IMG = {
  house: ["1600596542815-ffad4c1539a9","1600585154340-be6161a56a0c","1512917774080-9991f1c4c750","1570129477492-45c003edd2be","1564013799919-ab600027ffc6","1613490493576-7fde63acd811","1600566753190-17f0baa2a6c3","1600047509807-ba8f99d2cdde","1605276374104-dee2a0ed3cd6","1580587771525-78b9dba3b914","1568605114967-8130f3a36994","1576941089067-2de3c901e126","1598228723793-52759bba239c","1583608205776-bfd35f0d9f83","1599809275671-b5942cabc7a2","1592595896551-12b371d546d5","1625602812206-5ec545ca1231","1602343168117-bb8ffe3e2e9f","1605146769289-440113cc3d00","1572120360610-d971b9d7767c","1549517045-bc93de075e53","1494526585095-c41746248156","1558036117-15d82a90b9b1","1416331108676-a22ccb276e35","1430285561322-7808604715df","1600563438938-a9a27216b4f5","1628624747186-a941c476b7ef","1595877244574-e90ce41ce089","1523217582562-09d0def993a6"],
  interior: ["1600607687939-ce8a6c25118c","1600573472550-8090b5e0745e","1600585154084-4e5fe7c39198","1600566752355-35792bedcfea","1502672260266-1c1ef2d93688","1522708323590-d24dbb6b0267","1560448204-e02f11c3d0e2","1484154218962-a197022b5858","1493809842364-78817add7ffb","1554995207-c18c203602cb","1586023492125-27b2c045efd7","1600210492486-724fe5c67fb0","1600121848594-d8644e57abab","1617806118233-18e1de247200","1615874959474-d609969a20ed","1616594039964-ae9021a400a0","1600566753086-00f18fb6b3ea","1505693416388-ac5ce068fe85","1631049307264-da0ec9d70304","1560185007-cde436f6a4d0","1560184897-ae75f418493e","1625244724120-1fd1d34d00f6"],
  flat: ["1545324418-cc1a3fa10c00","1600585154526-990dced4db0d"],
  plot: ["1500382017468-9049fed747ef","1500076656116-558758c991c1","1517089596392-fb9a9033e05b","1541888946425-d81bb19240f5"],
  build: ["1503387762-592deb58ef4e","1504307651254-35680f356dfd","1541888946425-d81bb19240f5"],
  com: ["1486406146926-c627a92ad1ab","1497366216548-37526070297c","1441986300917-64674bd600d8","1497366811353-6870744d04b2","1554469384-e58fac16e23a","1449824913935-59a10b8d2000","1555396273-367ea4eb4db5","1604719312566-8912e9227c6a","1534723452862-4c874018d66d","1519501025264-65ba15a82390","1497215728101-856f4ea42174"],
  city: ["1480714378408-67cf0d13bc1b","1449157291145-7efd050a4d0e","1514565131-fce0801e5785","1444723121867-7a241cacace9","1477959858617-67f85cf4f1df"]
};
const unsplash = (id, w = 900) => `https://images.unsplash.com/photo-${id}?w=${w}&q=65&auto=format&fit=crop`;
const img = (k, i) => unsplash(IMG[k][((i % IMG[k].length) + IMG[k].length) % IMG[k].length]);
const TYPES = ["Plot","House","Flat","Commercial","File","Farm House"];
const TYPE_IMG = {Plot:"plot",House:"house",Flat:"flat",Commercial:"com",File:"plot","Farm House":"house"};
const AGENTS = [
  {n:"Advisory Desk — Raiwind Road",a:CONFIG.name+" Advisory",r:"Raiwind Road & Lake City"},
  {n:"Advisory Desk — Bahria & Lake City",a:CONFIG.name+" Advisory",r:"Bahria Town & Lake City"},
  {n:"Advisory Desk — Ferozepur Road",a:CONFIG.name+" Advisory",r:"Ferozepur & Defence Road"},
  {n:"Advisory Desk — Commercial",a:CONFIG.name+" Advisory",r:"Commercial & rentals"},
  {n:"Advisory Desk — Plots & Files",a:CONFIG.name+" Advisory",r:"Plots & files"},
  {n:"Advisory Desk — Homes",a:CONFIG.name+" Advisory",r:"Houses & apartments"},
  {n:"Advisory Desk — GT Road",a:CONFIG.name+" Advisory",r:"GT Road & Shalimar"},
  {n:"Advisory Desk — Johar Town",a:CONFIG.name+" Advisory",r:"Johar Town & Model Town"}
].map(x => ({...x, p: CONFIG.whatsapp}));
const FEATURED_NAMES = ["Bahria Town Sector A, B, C","Lake City Bella Vista Housing Scheme (revised)","Etihad Town Housing Scheme","Central Park Phase-II Housing Scheme","Valencia Town Ph-I-IV","Izmir Town PH-I","Eden Abad Housing Scheme","Al-Kabir Town","Punjab University Town Phase-I","Formanites Housing Phase-I & II","Bahria Orchards Phase-I","Eden Garden Housing scheme"];
const featuredSocieties = () => FEATURED_NAMES.map(n => SOCIETIES.find(s => s.n === n)).filter(Boolean).sort((a, b) => !!b.k - !!a.k);

// deterministic random so every visitor sees the same price guides
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const pick = (r, a) => a[Math.floor(r() * a.length)];
const AREA_RATE = {"Raiwind Road": 1.0e6, "Ferozepur Road": 0.9e6, "Defence Road / Bedian Road": 0.85e6, "Multan Road": 0.7e6, "GT Road / Shalimar / Manawan": 0.55e6, "Johar Town / Model Town": 2.2e6, "Canal Road": 1.3e6, "Wagah / Burki Road": 0.45e6, "Central Lahore": 2.5e6};
function perMarla(soc) {
  const g = typeof RATE_BY_ID !== "undefined" && RATE_BY_ID[soc.id] !== undefined ? RATES[RATE_BY_ID[soc.id]] : null;
  if (g) {
    const r = g.r.find(x => x.t === "Residential plot" && /^(\d+) Marla$|^1 Kanal$/.test(x.s));
    if (r) { const m = r.s === "1 Kanal" ? 20 : parseFloat(r.s); return r.p / m; }
  }
  return AREA_RATE[soc.a] || 0.8e6;
}
const BLOCKS = ["Block A","Block B","Block C","Block D","Block E","Block F","Block G","Block H","Overseas Block","Executive Block","Tulip Block","Jasmine Block","Rose Block","Iqbal Block","Jinnah Block","Sector M-2","Sector M-7","Phase 1","Phase 2","Commercial Zone"];
const FACING = ["East open","West open","North facing","South facing","Park facing","Main boulevard","Corner","Near mosque","Near school","Near commercial"];
function seedListings() {
  const pool = [...featuredSocieties(), ...SOCIETIES.filter(s => (typeof RATE_BY_ID !== "undefined" && RATE_BY_ID[s.id] !== undefined)), ...SOCIETIES.filter(s => s.k).filter((s, i) => i % 5 === 0)];
  const seen = new Set(), socs = pool.filter(s => !seen.has(s.id) && seen.add(s.id));
  const out = []; let id = 1;
  const TYPE_W = ["Plot","Plot","Plot","House","House","House","Flat","Commercial","File","Plot","House","Farm House"];
  socs.forEach((soc, si) => {
    const n = si < 12 ? 4 : 2;
    for (let k = 0; k < n; k++) {
      const r = rng(soc.id * 131 + k * 977 + 7);
      let type = TYPE_W[Math.floor(r() * TYPE_W.length)];
      if (type === "Farm House" && !/Farm|Orchard|Garden|Green/i.test(soc.n)) type = "House";
      const purpose = (type === "House" || type === "Flat" || type === "Commercial") && r() < 0.3 ? "rent" : "buy";
      const marla = type === "Flat" ? pick(r, [3, 4, 5, 6]) : type === "Farm House" ? pick(r, [40, 60, 80]) : type === "Commercial" ? pick(r, [2, 4, 5, 8]) : pick(r, [3, 5, 5, 5, 7, 8, 10, 10, 10, 12, 20, 20, 40]);
      const pm = perMarla(soc) * (0.85 + r() * 0.35);
      const corner = r() < 0.25, park = !corner && r() < 0.25;
      let price = marla * pm * (corner ? 1.1 : park ? 1.07 : 1);
      const beds = type === "House" ? Math.min(2 + Math.round(marla / 4), 7) : type === "Flat" ? Math.max(1, Math.min(3, Math.round(marla / 2))) : type === "Farm House" ? 5 : 0;
      const baths = beds ? beds + (r() < 0.5 ? 1 : 0) : 0;
      const built = type === "House" || type === "Farm House" ? 2014 + Math.floor(r() * 12) : type === "Flat" ? 2019 + Math.floor(r() * 7) : null;
      if (type === "House") price += marla * 225 * 1.7 * (5200 + r() * 2600) * (1 - (2026 - built) * 0.02);
      if (type === "Farm House") price = price * 0.7 + 4.5e7 * (0.8 + r() * 0.6);
      if (type === "Flat") price = marla * 225 * 0.9 * (11000 + r() * 7000);
      if (type === "Commercial") price *= 3.4 + r() * 1.5;
      if (type === "File") price *= 0.4 + r() * 0.15;
      if (purpose === "rent") price = type === "Commercial" ? price * 0.004 : price * (0.0028 + r() * 0.0008);
      price = purpose === "rent" ? Math.round(price / 5000) * 5000 : Math.round(price / 100000) * 100000;
      const block = pick(r, BLOCKS), road = pick(r, [30, 35, 40, 50, 60, 80]), facing = pick(r, FACING);
      const st = sizeTxt(marla);
      const furnished = (type === "Flat" || type === "House") && r() < 0.35;
      const titleBase = {Plot: `${st} Residential Plot`, House: `${st} ${pick(r, ["Brand New", "Modern", "Double Storey", "Designer", "Spanish Style", "Well Maintained"])} House`, Flat: `${beds} Bed ${pick(r, ["Luxury", "Furnished", "Family", "Corner", "Modern"])} Apartment`,
        Commercial: `${st} ${pick(r, ["Commercial Plot", "Shop", "Commercial Building", "Office Floor"])}`, File: `${st} Plot File`, "Farm House": `${st} Farm House with Lawn`}[type];
      const extra = corner ? "Corner" : park ? "Park Facing" : type === "File" ? pick(r, ["Easy Installments", "Allocation Letter", "Balloting Soon"]) : pick(r, [block, `${road} ft Road`, "Possession Available", "Prime Location", "Investor Rate"]);
      const features = [];
      if (type === "Plot" || type === "Commercial") features.push(r() < 0.7 ? "Possession" : "Non-possession", "Electricity", r() < 0.7 ? "Sui gas" : "Gas applied", "Water supply", "Sewerage", `${road} ft road`);
      if (type === "House" || type === "Farm House") features.push(`Built ${built}`, `${pick(r, [1, 2, 2, 2, 3])} kitchen(s)`, r() < 0.6 ? "Servant quarter" : "Store room", `${pick(r, [1, 2, 2, 3])} car parking`, r() < 0.5 ? "Solar system" : "Gas & electricity", furnished ? "Furnished" : "Unfurnished", "Drawing & dining", "TV lounge");
      if (type === "Flat") features.push(`Built ${built}`, `Floor ${pick(r, [1, 2, 3, 4, 5, 7, 9])}`, "Lift", "Backup generator", "Parking", furnished ? "Furnished" : "Unfurnished", "Security");
      if (type === "File") features.push("Registered file", "Installment plan", "Transferable", "Balloting expected");
      if (corner) features.push("Corner"); if (park) features.push("Park facing");
      features.push(facing);
      // gallery: 4 different photos per ad
      const g = [];
      if (type === "House" || type === "Farm House") { g.push(img("house", Math.floor(r() * 99))); for (let i = 0; i < 3; i++) g.push(img("interior", Math.floor(r() * 99) + i * 7)); }
      else if (type === "Flat") { g.push(img(r() < 0.5 ? "flat" : "interior", Math.floor(r() * 99))); for (let i = 0; i < 3; i++) g.push(img("interior", Math.floor(r() * 99) + i * 5)); }
      else if (type === "Commercial") { for (let i = 0; i < 4; i++) g.push(img("com", Math.floor(r() * 99) + i * 3)); }
      else { g.push(img("plot", Math.floor(r() * 99))); if (soc.k) g.push("naksha/" + soc.k); g.push(img("build", Math.floor(r() * 99))); g.push(img("house", Math.floor(r() * 99))); }
      const uniq = [...new Set(g)], cat = {House: "interior", "Farm House": "house", Flat: "interior", Commercial: "com"}[type] || "house";
      for (let j = 1; uniq.length < 4 && j < 40; j++) { const u = img(cat, Math.floor(r() * 99) + j); if (!uniq.includes(u)) uniq.push(u); }
      const ag = AGENTS[Math.floor(r() * AGENTS.length)];
      const desc = type === "File"
        ? `${st} registered plot file in ${soc.n}, ${soc.a}, Lahore. ${pick(r, ["Booking and confirmation paid.", "Down payment cleared, remaining on easy installments.", "Half payment cleared."])} Balloting expected soon. Original documents available for verification at the society office. LDA status: ${soc.s}.`
        : `${titleBase} for ${purpose === "rent" ? "rent" : "sale"} in ${block}, ${soc.n} (${soc.a}, Lahore). ${corner ? "Corner plot with extra land. " : park ? "Faces a green park. " : ""}${road} ft road, ${facing.toLowerCase()}. ` +
          (type === "Plot" ? `${features[0]} available, all utilities in the block. Ideal for building your home or investment. ` : "") +
          (type === "House" ? `${beds} bedrooms with attached baths, ${features.filter(f => /kitchen|parking|quarter|Solar/.test(f)).join(", ").toLowerCase()}. ${furnished ? "Fully furnished." : ""} ` : "") +
          (type === "Flat" ? `${beds} bedroom apartment on ${features[1].toLowerCase()}, with lift, backup power and parking. ` : "") +
          (type === "Commercial" ? "Prime commercial location with high footfall, suitable for retail, office or food business. " : "") +
          (type === "Farm House" ? "Big lawn, boundary wall and separate staff quarters — perfect for weekends and events. " : "") +
          `All dues clear, transfer can be arranged immediately. LDA status: ${soc.s}.`;
      out.push({id: "s" + id++, sample: true, purpose, type, soc: soc.id, area: soc.n, region: soc.a, block, marla, price, beds, baths,
        title: `${titleBase} – ${extra}`, img: uniq[0], gallery: uniq, featured: false, days: Math.floor(r() * 28), desc, features, agent: AGENTS.indexOf(ag), phone: "0" + CONFIG.whatsapp.slice(2), owner: ag.a, dealer: ag.n});
    }
  });
  return out;
}
const sizeTxt = m => m >= 20 ? (m / 20) + " Kanal" : m + " Marla";
function pkr(n) {
  if (n >= 1e7) return parseFloat((n / 1e7).toFixed(2)) + " Crore";
  if (n >= 1e5) return parseFloat((n / 1e5).toFixed(2)) + " Lakh";
  return n.toLocaleString("en-PK");
}
let userListings = store.get("ps_user", []);
let favs = new Set(store.get("ps_favs", []).map(String));
function seedApartments() {
  const socs = ["Bahria Town Sector A, B, C","Lake City Bella Vista Housing Scheme (revised)","Central Park Phase-II Housing Scheme","Etihad Town Housing Scheme","Eden Abad Housing Scheme","Valencia Town Ph-I-IV","Izmir Town PH-I","Al-Kabir Town","Bahria Orchards Phase-I","Formanites Housing Phase-I & II","Pak Arab Housing Scheme","WAPDA Employees Cooperative Housing Society Phase-I"].map(n => SOCIETIES.find(s => s.n === n)).filter(Boolean);
  const out = []; let id = 1;
  socs.forEach((soc, si) => { for (let k = 0; k < 4; k++) {
    const r = rng(soc.id * 71 + k * 313 + 11);
    const beds = pick(r, [0, 1, 1, 2, 2, 2, 3, 3, 4]), sqft = beds === 0 ? 420 + Math.round(r() * 160) : beds === 1 ? 650 + Math.round(r() * 250) : beds === 2 ? 1000 + Math.round(r() * 350) : beds === 3 ? 1450 + Math.round(r() * 450) : 2100 + Math.round(r() * 700);
    const floors = pick(r, [8, 10, 12, 14, 16, 20, 24]), floor = 1 + Math.floor(r() * (floors - 1)), ready = r() < 0.55, purpose = ready && r() < 0.35 ? "rent" : "buy";
    const psf = (si < 6 ? 21000 : 15000) + r() * 12000 + floor * 120;
    let price = sqft * psf; if (!ready) price *= 0.82; if (purpose === "rent") price = sqft * (75 + r() * 55);
    price = purpose === "rent" ? Math.round(price / 5000) * 5000 : Math.round(price / 100000) * 100000;
    const view = pick(r, ["park view", "boulevard view", "golf view", "city view", "corner unit", "lake view", "pool view"]);
    const label = beds === 0 ? "Studio" : beds + " Bed";
    const g = [r() < 0.25 ? img("flat", Math.floor(r() * 9)) : img("interior", soc.id * 3 + k * 5), ...[0, 1, 2].map(i => img("interior", Math.floor(r() * 99) + i * 7)), img("flat", k)];
    const ag = AGENTS[Math.floor(r() * AGENTS.length)];
    const amen = ["Lifts", "Backup generator", "Basement parking", "24/7 security & CCTV", "Fire safety system"].concat(r() < 0.6 ? ["Gym"] : [], r() < 0.45 ? ["Swimming pool"] : [], r() < 0.5 ? ["Rooftop terrace"] : [], r() < 0.6 ? ["Mosque in building"] : [], r() < 0.5 ? ["Kids play area"] : []);
    const plan = ready ? null : {down: pick(r, [20, 25, 30]), years: pick(r, [2, 3, 4]), handover: 2027 + Math.floor(r() * 3)};
    out.push({id: "a" + id++, sample: true, highrise: true, purpose, type: "Flat", soc: soc.id, area: soc.n, region: soc.a, block: pick(r, BLOCKS.slice(0, 12)), marla: +(sqft / 225).toFixed(2), sqft, floor, floors, ready, plan, price, beds, baths: Math.max(1, beds + (r() < 0.5 ? 1 : 0)),
      title: `${label} ${ready ? "Ready" : "Under-Construction"} Apartment – ${floor}${["th","st","nd","rd"][(floor % 10 > 3 || [11,12,13].includes(floor % 100)) ? 0 : floor % 10]} Floor, ${view}`,
      img: g[0], gallery: [...new Set(g)], featured: false, days: Math.floor(r() * 25),
      desc: `${label} ${sqft.toLocaleString()} sq ft apartment on floor ${floor} of a ${floors}-storey high-rise in ${soc.n}, Lahore — ${view}. ${ready ? "Ready to move with possession." : `Booking on installments: ${plan.down}% down payment, balance over ${plan.years} years, expected handover ${plan.handover}.`} Amenities: ${amen.join(", ")}. Ask for the building plan approval and NOC before booking.`,
      features: [`${sqft.toLocaleString()} sq ft`, `Floor ${floor} of ${floors}`, ready ? "Ready / possession" : "Under construction", view[0].toUpperCase() + view.slice(1), ...amen], agent: AGENTS.indexOf(ag), phone: "0" + CONFIG.whatsapp.slice(2), owner: ag.a, dealer: ag.n});
  } });
  return out;
}
const LISTINGS = [...seedListings(), ...seedApartments()];

function propertyCard(l) {
  const badge = (l.featured ? '<span class="badge gold">★ Featured</span>' : l.purpose === "rent" ? '<span class="badge rent">For Rent</span>' : l.type === "File" ? '<span class="badge">File</span>' : '<span class="badge">For Sale</span>') + (l.portal ? '' : '<span class="badge sample">Price guide</span>');
  return `<div class="card" onclick="openDetail('${l.id}')">
    <div class="img"><img src="${l.img}" alt="${esc(l.title)}" loading="lazy" onerror="this.style.display='none'">${badge}
      <button class="fav ${favs.has(String(l.id)) ? "on" : ""}" onclick="event.stopPropagation();toggleFav('${l.id}',this)" aria-label="Save">${favs.has(String(l.id)) ? "♥" : "♡"}</button>
      <button class="cmpb ${cmpHas(l.id) ? "on" : ""}" onclick="event.stopPropagation();event.preventDefault();toggleCmp('${l.id}',this)" title="Compare" aria-label="Compare">⇄</button></div>
    <div class="body"><div class="price">${l.currency && l.currency !== "PKR" && l.orig_price ? `<small>${esc(l.currency)}</small> ${(+l.orig_price).toLocaleString()}${l.purpose === "rent" ? " <small>/ month</small>" : ""} <small>≈ PKR ${pkr(l.price)}</small>` : `<small>PKR</small> ${pkr(l.price)}${l.purpose === "rent" ? ' <small>/ month</small>' : ""}${fxTag(l.price)}`}</div>
      <h4>${esc(l.title)}</h4><div class="loc">📍 ${esc(l.area)}${l.city ? (l.city !== l.area ? ", " + esc(l.city) : "") : ", Lahore"}</div>
      <div class="meta"><span>📐 ${l.sqft ? l.sqft.toLocaleString() + " sq ft" : sizeTxt(l.marla)}</span>${l.beds ? `<span>🛏 ${l.beds}</span><span>🛁 ${l.baths}</span>` : `<span>🏷 ${l.type}</span>`}<span style="margin-left:auto">${l.portal ? (l.days === 0 ? "Today" : l.days + "d ago") : "Rate-based"}</span></div>
    </div></div>`;
}
function toggleFav(id, btn) {
  id = String(id);
  favs.has(id) ? favs.delete(id) : favs.add(id); store.set("ps_favs", [...favs]);
  btn.classList.toggle("on"); btn.textContent = favs.has(id) ? "♥" : "♡";
  toast(favs.has(id) ? "Saved to favourites" : "Removed from favourites");
  if (window.favChanged) favChanged(id, favs.has(id), btn);
  if (window.onFavChange) onFavChange();
}
function openDetail(id) {
  location.href = "property.html?id=" + (String(id).startsWith("p") ? String(id).slice(1) : id); return;
  const l = LISTINGS.find(x => String(x.id) === String(id)); const a = AGENTS[l.agent] || AGENTS[0];
  const phone = l.phone ? l.phone.replace(/^0/, "92").replace(/\D/g, "") : a.p;
  const msg = encodeURIComponent(`Hi, I'm interested in "${l.title}" in ${l.area}, Lahore (PKR ${pkr(l.price)}) listed on ${CONFIG.name}.`);
  const who = l.owner || a.n;
  $("detailBody").innerHTML = `<div class="d-img"><img src="${l.img}" alt="" onerror="this.style.display='none'"></div>
   <div class="d-body"><div>
     <div class="kicker">${l.type} · ${l.purpose === "rent" ? "For Rent" : "For Sale"}</div>
     <h2 style="letter-spacing:-.4px">${esc(l.title)}</h2><div class="loc" style="margin-top:4px">📍 ${esc(l.area)}, Lahore</div>
     <div class="d-feats"><div>Price<b>PKR ${pkr(l.price)}${l.purpose === "rent" ? "/mo" : ""}</b></div><div>Area<b>${sizeTxt(l.marla)}</b></div><div>Sq. ft<b>${(l.marla * 225).toLocaleString()}</b></div>
     ${l.beds ? `<div>Bedrooms<b>${l.beds}</b></div><div>Bathrooms<b>${l.baths}</b></div>` : ""}<div>Listed<b>${l.days === 0 ? "Today" : l.days + " days ago"}</b></div></div>
     <h4 style="margin-bottom:6px">Description</h4><p style="color:var(--muted)">${esc(l.desc)}</p>
     ${l.soc ? `<a class="btn btn-outline btn-sm" style="margin-top:14px" href="society.html?id=${l.soc}">View society, map & naksha →</a>` : ""}
   </div><div><div class="contact-card">
     <div style="display:flex;gap:12px;align-items:center"><div class="avatar">${who.split(" ").map(x => x[0]).join("").slice(0, 2)}</div><div><b>${esc(who)}</b><br><small style="color:var(--muted)">${l.owner ? "Owner" : a.r}</small></div></div>
     <a class="btn btn-primary" href="tel:+${phone}">📞 Call Now</a>
     <a class="btn btn-wa" href="https://wa.me/${phone}?text=${msg}" target="_blank" rel="noopener">WhatsApp</a>
   </div></div></div>`;
  $("detail").classList.add("open");
}

/* ---------- shared layout ---------- */
function layout(active) {
  const NAV = [
    ["index.html", "Home"],
    ["properties.html", "Properties", [["properties.html", "All properties"], ["properties.html?purpose=buy", "For sale"], ["properties.html?purpose=rent", "For rent"], ["apartments.html", "Apartments"], ["category.html?c=commercial", "Commercial"], ["category.html?c=land", "Land & plots"], ["dashboard.html#post", "+ Post a property"]]],
    ["developments.html", "Societies", [["developments.html", "Societies & Developments"], ["cities.html", "Societies by city (approved & illegal)"], ["societies.html", "Lahore LDA societies"], ["map.html", "Lahore society map"], ["rates.html", "Plot rates"], ["lahore.html", "Lahore overview"]]],
    ["category.html?c=projects", "Projects", [["devprojects.html", "🏗️ Developer projects & payment plans"], ["dashboard.html#projects", "+ List your project"], ["category.html?c=projects", "All projects"], ["category.html?c=projects&s=New%20Housing%20Projects", "New housing projects"], ["category.html?c=projects&s=Master-Planned%20Communities", "Master-planned communities"], ["category.html?c=projects&s=Smart%20Cities", "Smart cities"], ["category.html?c=projects&s=Waterfront%20Developments", "Waterfront developments"], ["category.html?c=projects&s=Mixed-Use%20Projects", "Mixed-use projects"]]],
    ["category.html?c=investment", "Investment", [["category.html?c=investment", "Investment opportunities"], ["overseas.html", "Overseas buyers"], ["tools.html#t7", "Rental yield calculator"], ["tools.html#t10", "Investment calculator"], ["category.html?c=hospitality", "Hotels & resorts"]]],
    ["classifieds.html", "Classifieds", [["classifieds.html", "All classifieds"], ["classifieds.html?c=property", "🏠 Property for sale & rent"], ["classifieds.html?c=rooms", "🛏️ Rooms, hostels & PG"], ["classifieds.html?c=home", "🛋️ Home & furniture"], ["classifieds.html?c=services", "🛠️ Construction & services"], ["post-ad.html", "+ Post a free ad"]]],
    ["countries.html", "Countries", [["countries.html", "All countries"], ["explore.html", "World map"], ["country.html?c=PK", "🇵🇰 Pakistan"], ["country.html?c=AE", "🇦🇪 United Arab Emirates"], ["country.html?c=SA", "🇸🇦 Saudi Arabia"], ["country.html?c=GB", "🇬🇧 United Kingdom"], ["country.html?c=TR", "🇹🇷 Turkey"]]],
    ["tools.html", "Tools", [["tools.html", "All property tools"], ["tools.html#t1", "Area unit converter"], ["tools.html#t2", "Plot size from dimensions"], ["tools.html#t3", "Installment plan"], ["tools.html#t4", "Home loan calculator"], ["tools.html#t5", "Construction cost"], ["tools.html#t11", "Building material calculator"], ["tools.html#t6", "Transfer & registry cost"], ["tools.html#t7", "Rental yield"], ["tools.html#t8", "Price per Marla comparison"], ["tools.html#t9", "Budget finder"], ["tools.html#t10", "Investment growth"], ["design.html", "3D house designer"]]],
    ["guide.html", "About", [["guide.html", "Buyer guide"], ["pricing.html", "Pricing for agents & dealers"], ["dashboard.html", "Dealer dashboard"], ["login.html#register", "Dealer sign up"], ["contact.html", "Contact us"]]],
    ["contact.html", "Contact"]];
  const GROUP = {"World Map": "Countries", "Overseas": "Investment", "Apartments": "Properties", "Lahore Map": "Societies", "Plot Rates": "Societies", "Lahore": "Societies", "Guide": "About", "House Designer": "Tools", "Dealers": "About"};
  const act = GROUP[active] || active;
  const chev = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M6 9l6 6 6-6"/></svg>';
  document.body.insertAdjacentHTML("afterbegin", `
  <header class="gh"><div class="wrap">
    <a href="index.html" class="logo2"><svg class="gz-logo" width="50" height="50" viewBox="0 0 100 100" aria-hidden="true">
<defs>
<linearGradient id="pzgh" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe7a0"/><stop offset=".55" stop-color="#e3b54c"/><stop offset="1" stop-color="#b8821f"/></linearGradient>
<linearGradient id="pznh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16407a"/><stop offset="1" stop-color="#0b2447"/></linearGradient>
<clipPath id="pzhh"><path d="M50 6 L94 42 L94 90 Q94 95 89 95 L11 95 Q6 95 6 90 L6 42 Z"/></clipPath>
</defs>
<path d="M50 6 L94 42 L94 90 Q94 95 89 95 L11 95 Q6 95 6 90 L6 42 Z" fill="url(#pznh)"/>
<g clip-path="url(#pzhh)"><g transform="translate(4 9) scale(.9)">
<path fill="url(#pzgh)" d="M20 100C14 82 14 62 21 46 28 29 41 19 56 18c7 0 13 2 17 7l1 3 1 14c-3 1-6 2-8 5-2 5-1 10 2 14-7 8-10 22-9 39z"/>
<path fill="#0b2447" d="M25 47c2-15 14-26 30-26 7 0 13 2 17 6l-1 4c-5 0-9 2-11 6-3 6-1 12 4 16l-6 17c-6-4-9-10-9-17-3 4-7 5-12 4-6-2-12-6-12-10z"/>
<path fill="#06132a" d="M47 30c5-3 12-4 19-2l4 3-22 2z"/>
<circle cx="62" cy="38" r="6.6" fill="url(#pzgh)"/><circle cx="62" cy="38" r="4.2" fill="#06132a"/><circle cx="63.6" cy="36.4" r="1.3" fill="#fff"/>
<path fill="url(#pzgh)" d="M64 25.5C75 22 84.5 29 85.5 39.5c.4 5-1 9.5-3.4 13-1-4-3.2-6.4-6.4-7.2L68 44.5z"/>
<path fill="none" stroke="#06132a" stroke-width="1.6" stroke-linecap="round" d="M68 44.5c4-.5 8 0 11 2"/>
<path fill="#06132a" d="M82.5 46c1 3 1 5 0 7-1-2-2-3-3.5-4z" opacity=".75"/>
</g></g>
<path d="M50 6 L94 42 L94 90 Q94 95 89 95 L11 95 Q6 95 6 90 L6 42 Z" fill="none" stroke="url(#pzgh)" stroke-width="3.2" stroke-linejoin="round"/>
</svg>

      <span><b>Prop<em>zoria</em></b><small>Soar to every property, worldwide.</small></span></a>
    <nav id="nav"><ul>${NAV.map(([h, t, sub]) => `<li class="${sub ? "dd" : ""}"><a href="${h}" class="${t === act ? "active" : ""}">${t}${sub ? " " + chev : ""}</a>${sub ? `<div class="ddm">${sub.map(([sh, st]) => `<a href="${sh}">${st}</a>`).join("")}</div>` : ""}</li>`).join("")}</ul></nav>
    <div class="hdr-r notranslate">
      <div class="hpref"><button class="hsel" id="prefBtn" type="button" aria-label="Language, currency and theme"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/></svg><b id="prefLang">EN</b>${chev}</button>
        <div class="hpanel" id="prefPanel">
          <label>Language<select id="langSel">${LANGS.map(([c, n]) => `<option value="${c}">${n}</option>`).join("")}</select></label>
          <label>Currency<select id="curSel">${CURRENCIES.map(c => `<option>${c}</option>`).join("")}</select></label>
          <label class="hp-row">Light / dark mode<button id="themeBtn" type="button">🌙</button></label>
        </div></div>
      <a class="hicon" href="properties.html?saved=1" title="Saved properties" aria-label="Saved"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 21s-7.5-4.6-9.5-9.3C1 8 3.3 4.5 7 4.5c2.1 0 3.6 1.1 5 2.8 1.4-1.7 2.9-2.8 5-2.8 3.7 0 6 3.5 4.5 7.2C19.5 16.4 12 21 12 21z"/></svg></a>
      <a class="hlogin" id="acctBtn" href="login.html"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6"/></svg> Login</a>
      <a class="btn btn-gold hsign" href="login.html#register">Sign Up</a>
    </div>
    <button class="menu-btn" onclick="$('nav').classList.toggle('show')" aria-label="Menu">☰</button>
  </div></header>`);
  $("prefBtn").onclick = e => { e.stopPropagation(); $("prefPanel").classList.toggle("show"); };
  $("prefPanel").onclick = e => e.stopPropagation(); document.addEventListener("click", () => $("prefPanel").classList.remove("show"));
  setTimeout(() => { $("prefLang").textContent = ($("langSel").value || "en").toUpperCase(); }, 0);
  const wa = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent("Hi, I found you on " + CONFIG.name)}`;
  document.body.insertAdjacentHTML("beforeend", `
  <footer><div class="wrap"><div class="foot-grid">
    <div><a href="index.html" class="logo2" style="margin-bottom:14px"><svg class="gz-logo" width="44" height="44" viewBox="0 0 100 100" aria-hidden="true">
<defs>
<linearGradient id="pzgf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe7a0"/><stop offset=".55" stop-color="#e3b54c"/><stop offset="1" stop-color="#b8821f"/></linearGradient>
<linearGradient id="pznf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16407a"/><stop offset="1" stop-color="#0b2447"/></linearGradient>
<clipPath id="pzhf"><path d="M50 6 L94 42 L94 90 Q94 95 89 95 L11 95 Q6 95 6 90 L6 42 Z"/></clipPath>
</defs>
<path d="M50 6 L94 42 L94 90 Q94 95 89 95 L11 95 Q6 95 6 90 L6 42 Z" fill="url(#pznf)"/>
<g clip-path="url(#pzhf)"><g transform="translate(4 9) scale(.9)">
<path fill="url(#pzgf)" d="M20 100C14 82 14 62 21 46 28 29 41 19 56 18c7 0 13 2 17 7l1 3 1 14c-3 1-6 2-8 5-2 5-1 10 2 14-7 8-10 22-9 39z"/>
<path fill="#0b2447" d="M25 47c2-15 14-26 30-26 7 0 13 2 17 6l-1 4c-5 0-9 2-11 6-3 6-1 12 4 16l-6 17c-6-4-9-10-9-17-3 4-7 5-12 4-6-2-12-6-12-10z"/>
<path fill="#06132a" d="M47 30c5-3 12-4 19-2l4 3-22 2z"/>
<circle cx="62" cy="38" r="6.6" fill="url(#pzgf)"/><circle cx="62" cy="38" r="4.2" fill="#06132a"/><circle cx="63.6" cy="36.4" r="1.3" fill="#fff"/>
<path fill="url(#pzgf)" d="M64 25.5C75 22 84.5 29 85.5 39.5c.4 5-1 9.5-3.4 13-1-4-3.2-6.4-6.4-7.2L68 44.5z"/>
<path fill="none" stroke="#06132a" stroke-width="1.6" stroke-linecap="round" d="M68 44.5c4-.5 8 0 11 2"/>
<path fill="#06132a" d="M82.5 46c1 3 1 5 0 7-1-2-2-3-3.5-4z" opacity=".75"/>
</g></g>
<path d="M50 6 L94 42 L94 90 Q94 95 89 95 L11 95 Q6 95 6 90 L6 42 Z" fill="none" stroke="url(#pzgf)" stroke-width="3.2" stroke-linejoin="round"/>
</svg>
<span><b>Prop<em>zoria</em></b></span></a>
      <p style="font-size:14px;max-width:320px">${CONFIG.tagline} Explore properties, societies and developments in 250 countries — including all ${SOCIETIES.length} LDA approved schemes of Lahore with maps and nakshas.</p></div>
    <div><h5>Areas</h5><ul>${AREAS.slice(0, 6).map(a => `<li><a href="societies.html?area=${encodeURIComponent(a)}">${a}</a></li>`).join("")}</ul></div>
    <div><h5>Explore</h5><ul><li><a href="countries.html">Countries</a></li><li><a href="developments.html">Societies &amp; Developments</a></li><li><a href="explore.html">World Map</a></li><li><a href="classifieds.html">Classifieds</a></li><li><a href="properties.html">All Properties</a></li><li><a href="societies.html">LDA Societies</a></li><li><a href="rates.html">Plot Rates</a></li><li><a href="tools.html">Property Tools</a></li><li><a href="guide.html">Buyer Guide</a></li><li><a href="login.html#register">Dealer Sign Up</a></li><li><a href="pricing.html">Pricing</a></li><li><a href="contact.html">Contact</a></li></ul></div>
    <div><h5>Contact</h5><ul><li>📍 ${CONFIG.address}</li><li>📞 ${CONFIG.phone}</li><li>✉ ${CONFIG.email}</li></ul></div>
  </div>
  <div class="copy">© ${new Date().getFullYear()} ${CONFIG.name}. Sources: Lahore Development Authority (lda.gop.pk), CDA, RDA, FDA, GDA, MDA, QDA, PDA, SBCA, PHATA, FGEHA and the Auditor General of Pakistan. Always verify a scheme's status with the authority before buying. Geographic data: <a href="https://github.com/dr5hn/countries-states-cities-database" target="_blank" rel="noopener">Countries States Cities Database</a> (ODbL), <a href="https://www.geonames.org" target="_blank" rel="noopener">GeoNames</a> (CC BY 4.0), Natural Earth; map data © OpenStreetMap contributors.</div></div></footer>
  <a class="wa-float" href="${wa}" target="_blank" rel="noopener" aria-label="WhatsApp"><svg width="30" height="30" viewBox="0 0 24 24" fill="#fff"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.2.1.7-.1 1.3z"/></svg></a>
  <div class="modal" id="detail"><div class="modal-box"><button class="close" onclick="closeModal('detail')">×</button><div id="detailBody"></div></div></div>
  <div class="modal" id="post"><div class="modal-box" style="max-width:680px"><button class="close" onclick="closeModal('post')">×</button>
    <div style="padding:28px 28px 0"><div class="kicker">Free listing</div><h2>Post Your Property</h2></div>
    <form class="form-grid" id="postForm">
      <div class="field"><label>Purpose</label><select name="purpose"><option value="buy">Sell</option><option value="rent">Rent out</option></select></div>
      <div class="field"><label>Type</label><select name="type">${TYPES.map(t => `<option>${t}</option>`).join("")}</select></div>
      <div class="field full"><label>Society</label><input name="society" list="socList" required placeholder="Start typing society name…"></div>
      <div class="field full"><label>Title</label><input name="title" required placeholder="e.g. 10 Marla corner plot near park"></div>
      <div class="field"><label>Size (Marla)</label><input name="marla" type="number" step="0.5" min="1" required></div>
      <div class="field"><label>Price (PKR)</label><input name="price" type="number" min="1" required></div>
      <div class="field"><label>Bedrooms</label><input name="beds" type="number" min="0" value="0"></div>
      <div class="field"><label>Your phone</label><input name="phone" required placeholder="03xx xxxxxxx"></div>
      <div class="field full"><label>Description</label><textarea name="desc" placeholder="Block, possession, features…"></textarea></div>
      <div class="full"><button class="btn btn-primary" type="submit">Publish Listing</button></div>
    </form></div></div>
  <datalist id="socList">${SOCIETIES.map(s => `<option value="${esc(s.n)}">`).join("")}</datalist>
  <div class="toast" id="toast"></div>`);
  $("postForm").addEventListener("submit", submitPost);
  initGlobal();
  document.querySelectorAll(".modal").forEach(m => m.addEventListener("click", e => { if (e.target === m) m.classList.remove("open") }));
  document.addEventListener("keydown", e => { if (e.key === "Escape") document.querySelectorAll(".modal.open").forEach(m => m.classList.remove("open")) });
  if (window.attachHeaderFx) setTimeout(attachHeaderFx, 0);
}
function openPost() { location.href = "dashboard.html#post" }
function closeModal(id) { $(id).classList.remove("open") }
function submitPost(e) {
  e.preventDefault(); const f = Object.fromEntries(new FormData(e.target));
  const soc = SOCIETIES.find(s => s.n.toLowerCase() === f.society.trim().toLowerCase());
  const l = {id: Date.now(), purpose: f.purpose, type: f.type, soc: soc ? soc.id : null, area: soc ? soc.n : f.society.trim(), region: soc ? soc.a : "", marla: +f.marla, price: +f.price,
    beds: +f.beds || 0, baths: +f.beds ? Math.max(1, +f.beds - 1) : 0, title: f.title, img: img(TYPE_IMG[f.type], Math.floor(Math.random() * 6)),
    featured: false, days: 0, desc: f.desc || "Contact owner for details.", phone: f.phone, owner: "Property Owner"};
  userListings.unshift(l); store.set("ps_user", userListings); LISTINGS.unshift(l);
  e.target.reset(); closeModal("post"); toast("✔ Your property is live!");
  if (window.onNewListing) onNewListing(l); else location.href = "index.html#listings";
}
/* ---------- property comparison (up to 4) ---------- */
const cmpKey = id => String(id).replace(/^p(\d+)$/, "$1");
let CMP = (() => { try { return JSON.parse(localStorage.getItem("ps_cmp") || "[]"); } catch (e) { return []; } })();
const cmpHas = id => CMP.includes(cmpKey(id));
function toggleCmp(id, btn) {
  const k = cmpKey(id);
  if (CMP.includes(k)) CMP = CMP.filter(x => x !== k);
  else { if (CMP.length >= 4) { toast("You can compare up to 4 properties"); return; } CMP.push(k); }
  try { localStorage.setItem("ps_cmp", JSON.stringify(CMP)); } catch (e) {}
  document.querySelectorAll(".cmpb").forEach(b => { const on = b.getAttribute("onclick").includes(`'${id}'`) ? CMP.includes(k) : null; if (on !== null) b.classList.toggle("on", on); });
  if (btn) btn.classList.toggle("on", CMP.includes(k)); cmpTray();
}
function cmpTray() {
  let t = document.getElementById("cmpTray");
  if (!CMP.length || location.pathname.endsWith("compare.html")) { if (t) t.remove(); return; }
  if (!t) { t = document.createElement("div"); t.id = "cmpTray"; document.body.appendChild(t); }
  t.innerHTML = `<span>⇄ <b>${CMP.length}</b> of 4 selected to compare</span><a class="btn btn-gold btn-sm" href="compare.html">Compare now</a><button class="btn btn-sm btn-outline" onclick="CMP=[];try{localStorage.setItem('ps_cmp','[]')}catch(e){};document.querySelectorAll('.cmpb').forEach(b=>b.classList.remove('on'));cmpTray()">Clear</button>`;
}
document.addEventListener("DOMContentLoaded", cmpTray); if (document.readyState !== "loading") setTimeout(cmpTray, 0);

function toast(t) { const el = $("toast"); el.textContent = t; el.classList.add("show"); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove("show"), 2200) }

/* account button state */
window._mePrefetch = fetch("/api/auth?action=me", {credentials: "same-origin"}).then(r => r.ok ? r.json() : null).catch(() => null);
window._mePrefetch.then(d => {
  if (d && d.user && typeof loadMe === "function") loadMe(); // syncs favourites for logged-in users
  const b = document.getElementById("acctBtn"); if (!b || !d || !d.user) return;
  document.querySelectorAll(".hsign").forEach(x => x.style.display = "none");
  b.textContent = d.user.role === "admin" ? "Admin Panel" : "My Account"; b.href = d.user.role === "admin" ? "admin.html" : "dashboard.html";
}).catch(() => {});

/* ---------- banner slider (used on every page) ---------- */
function slider(el, slides, {height = 380, interval = 5500} = {}) {
  if (typeof el === "string") el = document.getElementById(el);
  if (!el || !slides.length) return;
  el.classList.add("slider"); el.style.height = height + "px";
  const coded = el.id === "banner" && window.PAGE_FX && window.heroFx;
  if (coded) el.classList.add("coded");
  el.innerHTML = (coded ? '<canvas class="hfx"></canvas>' : "") + slides.map((s, i) => `<div class="slide ${i ? "" : "on"}" style="${coded ? "" : `background-image:url('${s.img}')`}">
      <div class="slide-ov"><div class="wrap">${s.kicker ? `<div class="pill">${s.kicker}</div>` : ""}<h2>${s.title}</h2>${s.text ? `<p>${s.text}</p>` : ""}
      ${s.cta ? `<div class="slide-cta">${s.cta.map(([t, h], j) => `<a class="btn ${j ? "btn-ghost" : "btn-gold"}" href="${h}">${t}</a>`).join("")}</div>` : ""}</div></div></div>`).join("") +
    (slides.length > 1 ? `<button class="sl-arrow l" aria-label="Previous">‹</button><button class="sl-arrow r" aria-label="Next">›</button><div class="sl-dots">${slides.map((_, i) => `<button class="${i ? "" : "on"}" aria-label="Slide ${i + 1}"></button>`).join("")}</div>` : "");
  if (coded) heroFx(el.querySelector("canvas.hfx"), window.PAGE_FX);
  if (slides.length < 2) return;
  let cur = 0, t;
  const go = n => { const ss = el.querySelectorAll(".slide"), ds = el.querySelectorAll(".sl-dots button"); ss[cur].classList.remove("on"); ds[cur].classList.remove("on"); cur = (n + ss.length) % ss.length; ss[cur].classList.add("on"); ds[cur].classList.add("on"); restart() };
  const restart = () => { clearInterval(t); t = setInterval(() => go(cur + 1), interval) };
  el.querySelector(".sl-arrow.l").onclick = () => go(cur - 1); el.querySelector(".sl-arrow.r").onclick = () => go(cur + 1);
  el.querySelectorAll(".sl-dots button").forEach((d, i) => d.onclick = () => go(i));
  let sx = null; el.addEventListener("touchstart", e => sx = e.touches[0].clientX, {passive: true}); el.addEventListener("touchend", e => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) go(cur + (dx < 0 ? 1 : -1)); sx = null });
  restart();
}

/* ---------- Zoria AI assistant widget ---------- */
(function () {
  const KEY = "ps_chat";
  const load = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) || [] } catch (e) { return [] } };
  const save = m => { try { sessionStorage.setItem(KEY, JSON.stringify(m.slice(-20))) } catch (e) {} };
  let msgs = load(), busy = false;
  const md = t => esc(t)
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, (m, p, u) => `${p}<a href="${u}" target="_blank" rel="noopener">${u.replace(/^https?:\/\/(www\.)?/, "").replace(/^primesociety-lahore\.vercel\.app\/?/, "🔗 ").slice(0, 48)}</a>`)
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/^#{1,4}\s*(.+)$/gm, "<b>$1</b>")
    .replace(/^\s*[-•*]\s+(.+)$/gm, "<li>$1</li>").replace(/(<li>.*<\/li>\n?)+/g, m => `<ul>${m}</ul>`).replace(/\n/g, "<br>").replace(/<\/li><br>/g, "</li>").replace(/<ul><br>/g, "<ul>");
  const SUGG = ["What is the 5 Marla rate in Lake City?", "Is Etihad Town LDA approved?", "Societies on Raiwind Road with site plans", "Where can I get 5 Marla for 1 crore?", "Cost to build a 10 Marla house?", "How do I post my ad?"];
  document.body.insertAdjacentHTML("beforeend", `
    <button class="ai-fab" id="aiFab" aria-label="Ask Zoria AI"><span>✦</span><b>Ask Zoria AI</b></button>
    <div class="ai-box" id="aiBox" role="dialog" aria-label="Zoria AI assistant">
      <div class="ai-head"><div class="ai-av">✦</div><div><b>Zoria AI</b><small>Property advisor · knows all 403 LDA societies</small></div><button id="aiNew" title="New chat">⟲</button><button id="aiX" aria-label="Close">×</button></div>
      <div class="ai-body" id="aiBody"></div>
      <div class="ai-sugg" id="aiSugg">${SUGG.map(s => `<button>${esc(s)}</button>`).join("")}</div>
      <div class="ai-voice" id="aiVoiceBar"><button type="button" id="aiLang" title="Voice language">🎙 اردو</button><button type="button" id="aiSpeakToggle" title="Read answers aloud">🔊 Awaaz: ON</button><span id="aiVoiceMsg"></span></div>
      <form class="ai-in" id="aiForm"><button type="button" class="ai-mic" id="aiMic" aria-label="Speak">🎤</button><input id="aiText" placeholder="Bol kar ya likh kar poochein…" maxlength="1000" autocomplete="off"><button aria-label="Send">➤</button></form>
      <div class="ai-foot">AI can make mistakes — verify with the society office before buying.</div>
    </div>`);
  const box = $("aiBox"), bodyEl = $("aiBody");
  function render() {
    bodyEl.innerHTML = `<div class="ai-msg bot">Assalam o Alaikum! 👋 I'm <b>Zoria AI</b>. Ask me about any LDA approved society in Lahore — status, map, naksha, plot rates, dealer ads, or calculations.</div>` +
      msgs.map((m, i) => `<div class="ai-msg ${m.role === "user" ? "me" : "bot"}">${m.role === "user" ? esc(m.content) : md(m.content) + `<button class="ai-say" data-i="${i}" title="Sunein">🔊</button>`}</div>`).join("") + (busy ? `<div class="ai-msg bot typing"><i></i><i></i><i></i></div>` : "");
    $("aiSugg").style.display = msgs.length ? "none" : "";
    bodyEl.scrollTop = bodyEl.scrollHeight;
    bodyEl.querySelectorAll(".ai-say").forEach(b => b.onclick = () => speak(msgs[+b.dataset.i].content, true));
  }
  async function ask(text) {
    if (!text.trim() || busy) return;
    msgs.push({role: "user", content: text.trim()}); busy = true; render(); save(msgs);
    try {
      const r = await fetch("/api/chat", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({messages: msgs, page: document.title})});
      const d = await r.json().catch(() => ({}));
      msgs.push({role: "assistant", content: d.reply || d.error || "Sorry, something went wrong."});
    } catch (e) { msgs.push({role: "assistant", content: "Connection problem. Please try again, or WhatsApp us: https://wa.me/" + CONFIG.whatsapp}); }
    busy = false; save(msgs); render();
    if (speakOn && (viaVoice || autoSpeak)) speak(msgs[msgs.length - 1].content);
    viaVoice = false;
  }
  $("aiFab").onclick = () => { box.classList.add("open"); $("aiFab").classList.add("hide"); render(); setTimeout(() => $("aiText").focus(), 50); };
  $("aiX").onclick = () => { box.classList.remove("open"); $("aiFab").classList.remove("hide"); };
  $("aiNew").onclick = () => { msgs = []; save(msgs); render(); };
  $("aiForm").onsubmit = e => { e.preventDefault(); const t = $("aiText").value; $("aiText").value = ""; ask(t); };
  $("aiSugg").querySelectorAll("button").forEach(b => b.onclick = () => ask(b.textContent));
  window.askAI = q => { $("aiFab").onclick(); if (q) ask(q); };

  /* ---- voice: speech-to-text (mic) + text-to-speech (answers) ---- */
  let speakOn = (() => { try { return localStorage.getItem("ps_speak") !== "0" } catch (e) { return true } })(), viaVoice = false, autoSpeak = false;
  let vLang = (() => { try { return localStorage.getItem("ps_vlang") || "ur-PK" } catch (e) { return "ur-PK" } })();
  const setLangBtn = () => $("aiLang").textContent = vLang === "ur-PK" ? "🎙 اردو" : "🎙 English";
  const setSpkBtn = () => $("aiSpeakToggle").textContent = speakOn ? "🔊 Awaaz: ON" : "🔇 Awaaz: OFF";
  setLangBtn(); setSpkBtn();
  $("aiLang").onclick = () => { vLang = vLang === "ur-PK" ? "en-US" : "ur-PK"; try { localStorage.setItem("ps_vlang", vLang) } catch (e) {} setLangBtn(); };
  $("aiSpeakToggle").onclick = () => { speakOn = !speakOn; try { localStorage.setItem("ps_speak", speakOn ? "1" : "0") } catch (e) {} if (!speakOn) speechSynthesis.cancel(); setSpkBtn(); };
  const vmsg = t => { $("aiVoiceMsg").textContent = t || ""; };

  function cleanForSpeech(t) {
    return t.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/https?:\/\/\S+/g, "").replace(/[*#_`>|]/g, "").replace(/[🔗📍📞🌐🗺💰✔✦👋🏡📐]/gu, "")
      .replace(/PKR/g, "rupay ").replace(/\bLDA\b/g, "L D A").replace(/^\s*-\s*/gm, "").replace(/\n+/g, ". ").replace(/\s{2,}/g, " ").trim();
  }
  function pickVoice(urduScript) {
    const vs = speechSynthesis.getVoices();
    const by = re => vs.find(v => re.test(v.lang));
    return urduScript ? (by(/^ur/i) || null) : (by(/^en-IN/i) || by(/^hi-IN/i) || by(/^en-GB/i) || by(/^en/i) || null);
  }
  function speak(text, force) {
    if (!("speechSynthesis" in window) || (!speakOn && !force)) return;
    speechSynthesis.cancel();
    const t = cleanForSpeech(text).slice(0, 1200), urdu = /[\u0600-\u06FF]/.test(t);
    const v = pickVoice(urdu);
    if (urdu && !v) { vmsg("No Urdu voice is installed on this device — please ask in English"); return; }
    t.split(/(?<=[.!?۔])\s+/).reduce((chunks, s) => { const last = chunks[chunks.length - 1]; if (last && last.length + s.length < 220) chunks[chunks.length - 1] = last + " " + s; else chunks.push(s); return chunks; }, [])
      .forEach(c => { const u = new SpeechSynthesisUtterance(c); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = urdu ? "ur-PK" : "en-IN"; u.rate = 1; speechSynthesis.speak(u); });
  }
  if ("speechSynthesis" in window) speechSynthesis.onvoiceschanged = () => {};

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, listening = false;
  if (!SR) { $("aiMic").title = "Voice input is not supported in this browser — use Chrome"; }
  $("aiMic").onclick = () => {
    if (!SR) { vmsg("This browser does not support the microphone — please use Chrome"); return; }
    if (listening) { rec.stop(); return; }
    speechSynthesis && speechSynthesis.cancel();
    rec = new SR(); rec.lang = vLang; rec.interimResults = true; rec.maxAlternatives = 1;
    let finalText = "";
    rec.onstart = () => { listening = true; $("aiMic").classList.add("rec"); vmsg(vLang === "ur-PK" ? "Bolein… sun raha hoon" : "Listening…"); };
    rec.onresult = e => { let t = ""; for (const r of e.results) { t += r[0].transcript; if (r.isFinal) finalText = t; } $("aiText").value = t; };
    rec.onerror = e => { vmsg(e.error === "not-allowed" ? "Please allow microphone access in your browser settings" : e.error === "no-speech" ? "No speech detected — please try again" : "Mic error: " + e.error); };
    rec.onend = () => { listening = false; $("aiMic").classList.remove("rec"); const t = ($("aiText").value || finalText).trim(); if (t) { vmsg(""); $("aiText").value = ""; viaVoice = true; ask(t); } };
    try { rec.start(); } catch (e) { vmsg("Could not start the microphone"); }
  };
})();

/* ---------- theme, language, currency, animated background ---------- */
const LANGS = [["en","🌐 English"],["ur","اردو Urdu"],["pa","ਪੰਜਾਬੀ Punjabi"],["ar","العربية Arabic"],["fa","فارسی Persian"],["hi","हिन्दी Hindi"],["zh-CN","中文 Chinese"],["tr","Türkçe"],["fr","Français"],["de","Deutsch"],["es","Español"],["it","Italiano"],["nl","Nederlands"],["no","Norsk"],["sv","Svenska"],["da","Dansk"],["ru","Русский"],["ms","Bahasa Melayu"],["id","Bahasa Indonesia"],["ja","日本語"],["ko","한국어"],["pt","Português"]];
const CURRENCIES = ["PKR","USD","GBP","EUR","AED","SAR","QAR","KWD","OMR","BHD","CAD","AUD","NZD","NOK","SEK","DKK","CHF","TRY","MYR","SGD","CNY","JPY","HKD","ZAR"];
const CUR_SYM = {USD:"US$",GBP:"£",EUR:"€",AED:"AED ",SAR:"SAR ",QAR:"QAR ",KWD:"KWD ",OMR:"OMR ",BHD:"BHD ",CAD:"C$",AUD:"A$",NZD:"NZ$",NOK:"NOK ",SEK:"SEK ",DKK:"DKK ",CHF:"CHF ",TRY:"₺",MYR:"RM ",SGD:"S$",CNY:"¥",JPY:"¥",HKD:"HK$",ZAR:"R "};
const FALLBACK_FX = {USD:.003619,GBP:.002834,EUR:.003385,AED:.013283,SAR:.013564,QAR:.01317,KWD:.00111,OMR:.00139,BHD:.00136,CAD:.005235,AUD:.005656,NZD:.0063,NOK:.039,SEK:.036,DKK:.0253,CHF:.0032,TRY:.15,MYR:.016,SGD:.0048,CNY:.026,JPY:.55,HKD:.028,ZAR:.066};
let CUR = store.get("ps_cur", "PKR"), FX = store.get("ps_fx", null);
function fxConv(n, cur = CUR) { const r = (FX && FX.rates && FX.rates[cur]) || FALLBACK_FX[cur]; return r ? n * r : null; }
function fmtCur(v, cur = CUR) { const s = CUR_SYM[cur] || cur + " "; return s + (v >= 1e6 ? (v / 1e6).toFixed(2).replace(/\.?0+$/, "") + "M" : v >= 1e4 ? Math.round(v / 1e3) + "k" : Math.round(v).toLocaleString()); }
function fxTag(n) { if (CUR === "PKR" || !n) return ""; const v = fxConv(n); return v ? `<span class="fx">≈ ${fmtCur(v)}</span>` : ""; }
async function loadFx() {
  if (FX && Date.now() - FX.t < 12 * 3600e3) return;
  try { const d = await (await fetch("https://open.er-api.com/v6/latest/PKR")).json(); if (d.result === "success") { FX = {t: Date.now(), rates: d.rates, upd: d.time_last_update_utc}; store.set("ps_fx", FX); } } catch (e) {}
}
function applyTheme(t) { document.documentElement.dataset.theme = t; const b = document.getElementById("themeBtn"); if (b) b.textContent = t === "dark" ? "☀️" : "🌙"; }
function initGlobal() {
  applyTheme(store.get("ps_theme", matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  $("themeBtn").onclick = () => { const t = document.documentElement.dataset.theme === "dark" ? "light" : "dark"; store.set("ps_theme", t); applyTheme(t); };
  $("curSel").value = CUR; $("curSel").onchange = () => { CUR = $("curSel").value; store.set("ps_cur", CUR); loadFx().then(() => location.reload()); };
  loadFx();
  const m = document.cookie.match(/googtrans=\/en\/([^;]+)/); $("langSel").value = m ? decodeURIComponent(m[1]) : "en";
  $("langSel").onchange = () => { const l = $("langSel").value, exp = l === "en" ? "Thu, 01 Jan 1970 00:00:00 GMT" : "Fri, 31 Dec 2032 23:59:59 GMT";
    document.cookie = `googtrans=/en/${l};expires=${exp};path=/`; document.cookie = `googtrans=/en/${l};expires=${exp};path=/;domain=.${location.hostname}`; location.reload(); };
  if (m && m[1] !== "en") {
    document.documentElement.dir = ["ur", "ar", "fa"].includes(m[1]) ? "rtl" : "ltr";
    document.body.insertAdjacentHTML("beforeend", '<div id="google_translate_element"></div>');
    window.gtInit = () => new google.translate.TranslateElement({pageLanguage: "en", autoDisplay: false}, "google_translate_element");
    const s = document.createElement("script"); s.src = "https://translate.google.com/translate_a/element.js?cb=gtInit"; document.body.appendChild(s);
  }
  startBgFx();
}
function startBgFx() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const cv = document.createElement("canvas"); cv.id = "bgfx"; document.body.prepend(cv);
  skylineFx(cv);
}
/* Skyline engine: used for the site background and (with its own palette) the global hero */
function skylineFx(cv, o = {}) {
  const host = o.host || null, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ctx = cv.getContext("2d"), dpr = Math.min(devicePixelRatio || 1, 1.5);
  const CW = 1150; // width of one city section
  // Cities in order; landmarks drawn procedurally (silhouettes only)
  const CITIES = [
    {n: "Lahore", cur: ["PKR"], lm: [["mosque", 640], ["arfa", 250]]},
    {n: "Dubai", cur: ["AED", "OMR", "BHD"], lm: [["burj", 560], ["arab", 850], ["twin", 250]]},
    {n: "London", cur: ["GBP"], lm: [["bigben", 430], ["eye", 800], ["shard", 220]]},
    {n: "New York", cur: ["USD"], lm: [["empire", 520], ["liberty", 900], ["slant", 250]]},
    {n: "Paris", cur: ["EUR", "CHF", "NOK", "SEK", "DKK"], lm: [["eiffel", 560], ["arc", 880]]},
    {n: "Toronto", cur: ["CAD"], lm: [["cn", 560]]},
    {n: "Riyadh", cur: ["SAR", "QAR", "KWD"], lm: [["kingdom", 520], ["faisal", 800]]},
    {n: "Sydney", cur: ["AUD", "NZD"], lm: [["opera", 520], ["bridge", 860]]},
    {n: "Istanbul", cur: ["TRY"], lm: [["mosque", 560]]},
    {n: "Kuala Lumpur", cur: ["MYR", "SGD"], lm: [["petronas", 560]]},
  ];
  const cur = (typeof CUR !== "undefined" && CUR) || "PKR";
  let startIdx = o.start != null ? o.start : Math.max(0, CITIES.findIndex(c => c.cur.includes(cur)));
  let W, H, HH, near, far, lights = [], theme;
  const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

  function bake() {
    const dark = document.documentElement.dataset.theme === "dark" || document.body.classList.contains("home"); theme = dark;
    W = host ? host.clientWidth : innerWidth; H = host ? host.clientHeight : innerHeight; HH = o.hh ? Math.round(o.hh(W, H)) : Math.round(Math.min(420, Math.max(220, H * 0.46)));
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const C = o.pal ? o.pal(dark) : dark
      ? {fill: "rgba(91,157,255,.075)", line: "rgba(156,194,255,.30)", win: "rgba(255,215,122,.22)", gold: "rgba(255,215,122,.45)", farF: "rgba(91,157,255,.04)", farL: "rgba(156,194,255,.13)", text: "rgba(255,215,122,.5)"}
      : {fill: "rgba(22,64,122,.055)", line: "rgba(22,64,122,.24)", win: "rgba(22,64,122,.12)", gold: "rgba(201,154,46,.45)", farF: "rgba(22,64,122,.03)", farL: "rgba(22,64,122,.11)", text: "rgba(22,64,122,.42)"};
    const k = HH / 470; // scale factor for landmark sizes
    const BG = o.bg || getComputedStyle(document.body).backgroundColor || (dark ? "#0b1411" : "#f5f7f6");
    // ---------- far layer: generic towers ----------
    far = document.createElement("canvas"); far.width = 1600 * dpr; far.height = HH * dpr;
    let g = far.getContext("2d"); g.scale(dpr, dpr); g.lineWidth = 1;
    let r = rnd(7);
    for (let x = 0; x < 1600;) { const w = 30 + r() * 50, h = HH * (0.18 + r() * 0.42); g.fillStyle = C.farF; g.strokeStyle = C.farL; g.fillRect(x, HH - h, w, h); g.strokeRect(x + .5, HH - h + .5, w - 1, h); x += w + 4 + r() * 14; }
    // ---------- near layer: all cities in a strip ----------
    near = document.createElement("canvas"); near.width = CW * CITIES.length * dpr; near.height = HH * dpr;
    g = near.getContext("2d"); g.scale(dpr, dpr); g.lineJoin = "round"; lights = [];
    const P = (fn) => { g.beginPath(); fn(); g.fillStyle = BG; g.fill("evenodd"); g.fillStyle = C.fill; g.fill("evenodd"); g.strokeStyle = C.line; g.lineWidth = 1.3; g.stroke(); };
    const box = (x, w, h, y0 = HH) => P(() => g.rect(x, y0 - h, w, h));
    const windows = (x, w, h, y0 = HH, gap = 9) => {
      g.fillStyle = C.win;
      for (let yy = y0 - h + 10; yy < y0 - 8; yy += gap) for (let xx = x + 6; xx < x + w - 6; xx += 8) if (r() > .45) { g.fillRect(xx, yy, 3, 4); if (r() > .93) lights.push([xx, yy]); }
    };
    const tower = (x, w, h, roof) => {
      box(x, w, h); windows(x, w, h);
      if (roof === "spire") P(() => { g.moveTo(x + w / 2 - 2, HH - h); g.lineTo(x + w / 2, HH - h - 30 * k); g.lineTo(x + w / 2 + 2, HH - h); });
      if (roof === "slant") P(() => { g.moveTo(x, HH - h); g.lineTo(x + w, HH - h - 24 * k); g.lineTo(x + w, HH - h); g.closePath(); });
    };
    const dome = (cx, y, rad) => P(() => { g.moveTo(cx - rad, y); g.bezierCurveTo(cx - rad, y - rad * 1.3, cx - rad * .15, y - rad * 1.5, cx, y - rad * 1.9); g.bezierCurveTo(cx + rad * .15, y - rad * 1.5, cx + rad, y - rad * 1.3, cx + rad, y); g.closePath(); });
    const minaret = (x, h, w = 12) => { box(x, w, h); P(() => g.rect(x - 3, HH - h - 4, w + 6, 4)); dome(x + w / 2, HH - h - 4, w / 2 + 2); };
    const LM = {
      minar(x) { const h = 400 * k; P(() => g.rect(x - 70 * k, HH - 14 * k, 140 * k, 14 * k)); P(() => { g.moveTo(x - 40 * k, HH - 14 * k); g.quadraticCurveTo(x - 18 * k, HH - 70 * k, x - 12 * k, HH - 110 * k); g.lineTo(x - 7 * k, HH - h); g.lineTo(x + 7 * k, HH - h); g.lineTo(x + 12 * k, HH - 110 * k); g.quadraticCurveTo(x + 18 * k, HH - 70 * k, x + 40 * k, HH - 14 * k); g.closePath(); }); dome(x, HH - h, 10 * k); for (let i = 1; i < 4; i++) P(() => g.rect(x - (11 - i * 1.2) * k, HH - (110 + i * 70) * k, (22 - i * 2.4) * k, 4)); return h + 20 * k; },
      mosque(x) { const w = 300 * k, b = 95 * k; box(x - w / 2, w, b); for (let i = 0; i < 5; i++) P(() => { const ax = x - w / 2 + 25 * k + i * 55 * k; g.moveTo(ax, HH); g.lineTo(ax, HH - 45 * k); g.quadraticCurveTo(ax + 15 * k, HH - 70 * k, ax + 30 * k, HH - 45 * k); g.lineTo(ax + 30 * k, HH); }); dome(x, HH - b, 48 * k); dome(x - 95 * k, HH - b, 30 * k); dome(x + 95 * k, HH - b, 30 * k); minaret(x - w / 2 - 22 * k, 250 * k, 14 * k); minaret(x + w / 2 + 8 * k, 250 * k, 14 * k); return 280 * k; },
      arfa(x) { const h = 300 * k, w = 64 * k; box(x - w / 2, w, h); windows(x - w / 2, w, h); P(() => { g.moveTo(x - w / 2, HH - h); g.lineTo(x + w / 2, HH - h - 30 * k); g.lineTo(x + w / 2, HH - h); g.closePath(); }); return h + 30 * k; },
      burj(x) { const T = [[72, .16], [60, .30], [50, .44], [40, .57], [30, .69], [21, .79], [13, .87]], H0 = 400 * k; let y = HH; T.forEach(([w, f]) => { const top = HH - H0 * f; P(() => g.rect(x - w * k / 2, top, w * k, y - top)); y = top; }); P(() => { g.moveTo(x - 4 * k, y); g.lineTo(x, HH - H0 * 1.02); g.lineTo(x + 4 * k, y); }); windows(x - 36 * k, 72 * k, H0 * .16); return H0 * 1.02 + 10; },
      arab(x) { const h = 270 * k; P(() => { g.moveTo(x - 20 * k, HH); g.lineTo(x - 20 * k, HH - h); g.quadraticCurveTo(x + 70 * k, HH - h * .55, x + 40 * k, HH); g.closePath(); }); P(() => { g.moveTo(x - 20 * k, HH - h); g.lineTo(x - 20 * k, HH - h - 40 * k); }); return h + 40 * k; },
      twin(x) { tower(x - 50 * k, 40 * k, 260 * k, "spire"); tower(x + 10 * k, 40 * k, 240 * k, "spire"); return 290 * k; },
      bigben(x) { const h = 300 * k, w = 40 * k; box(x - 130 * k, 260 * k, 90 * k); for (let i = 0; i < 6; i++) P(() => g.rect(x - 125 * k + i * 45 * k, HH - 105 * k, 8 * k, 15 * k)); box(x - w / 2, w, h); P(() => { g.arc(x, HH - h + 40 * k, 14 * k, 0, Math.PI * 2); }); P(() => { g.moveTo(x - w / 2 - 3, HH - h); g.lineTo(x, HH - h - 70 * k); g.lineTo(x + w / 2 + 3, HH - h); g.closePath(); }); return h + 70 * k; },
      eye(x) { const R = 120 * k, cy = HH - R - 20 * k; g.beginPath(); g.arc(x, cy, R, 0, Math.PI * 2); g.strokeStyle = C.line; g.lineWidth = 1.6; g.stroke(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; g.beginPath(); g.moveTo(x, cy); g.lineTo(x + Math.cos(a) * R, cy + Math.sin(a) * R); g.lineWidth = .6; g.stroke(); g.fillStyle = C.gold; g.fillRect(x + Math.cos(a) * R - 3, cy + Math.sin(a) * R - 3, 6, 6); } P(() => { g.moveTo(x - 40 * k, HH); g.lineTo(x, cy); g.lineTo(x + 40 * k, HH); }); return 2 * R + 30 * k; },
      shard(x) { const h = 330 * k; P(() => { g.moveTo(x - 40 * k, HH); g.lineTo(x - 3 * k, HH - h); g.lineTo(x + 6 * k, HH - h + 10); g.lineTo(x + 40 * k, HH); g.closePath(); }); return h; },
      empire(x) { const S = [[90, .48], [70, .62], [50, .72], [30, .80], [16, .86]], H0 = 390 * k; let y = HH; S.forEach(([w, f]) => { const top = HH - H0 * f; P(() => g.rect(x - w * k / 2, top, w * k, y - top)); y = top; }); windows(x - 45 * k, 90 * k, H0 * .48); P(() => { g.moveTo(x - 1.5, y); g.lineTo(x, HH - H0); g.lineTo(x + 1.5, y); }); return H0 + 10; },
      liberty(x) { const h = 230 * k; box(x - 40 * k, 80 * k, 60 * k); box(x - 25 * k, 50 * k, 100 * k); P(() => { g.moveTo(x - 12 * k, HH - 100 * k); g.lineTo(x - 9 * k, HH - 190 * k); g.lineTo(x + 9 * k, HH - 190 * k); g.lineTo(x + 12 * k, HH - 100 * k); g.closePath(); }); P(() => g.arc(x, HH - 198 * k, 9 * k, 0, Math.PI * 2)); P(() => { g.moveTo(x + 6 * k, HH - 185 * k); g.lineTo(x + 18 * k, HH - h); g.lineTo(x + 22 * k, HH - h + 2); g.lineTo(x + 12 * k, HH - 180 * k); }); g.fillStyle = C.gold; g.fillRect(x + 16 * k, HH - h - 8 * k, 6 * k, 8 * k); return h + 10 * k; },
      slant(x) { tower(x - 30 * k, 60 * k, 250 * k, "slant"); return 280 * k; },
      eiffel(x) { const h = 400 * k; P(() => { g.moveTo(x - 95 * k, HH); g.quadraticCurveTo(x - 30 * k, HH - 150 * k, x - 6 * k, HH - h * .92); g.lineTo(x + 6 * k, HH - h * .92); g.quadraticCurveTo(x + 30 * k, HH - 150 * k, x + 95 * k, HH); g.lineTo(x + 50 * k, HH); g.quadraticCurveTo(x, HH - 90 * k, x - 50 * k, HH); g.closePath(); }); [[.30, 52], [.55, 26]].forEach(([f, w]) => P(() => g.rect(x - w * k, HH - h * f, 2 * w * k, 6 * k))); g.beginPath(); for (let i = 0; i < 12; i++) { const y = HH - i * h * .075, w = 90 * k * (1 - i / 13); g.moveTo(x - w, y); g.lineTo(x + w * .7, y - h * .075); } g.strokeStyle = C.farL; g.lineWidth = .6; g.stroke(); P(() => { g.moveTo(x - 2, HH - h * .92); g.lineTo(x, HH - h); g.lineTo(x + 2, HH - h * .92); }); return h + 10; },
      arc(x) { const w = 120 * k, h = 140 * k; P(() => { g.rect(x - w / 2, HH - h, w, h); g.moveTo(x - 22 * k, HH); g.lineTo(x - 22 * k, HH - 60 * k); g.arc(x, HH - 60 * k, 22 * k, Math.PI, 0); g.lineTo(x + 22 * k, HH); g.closePath(); }); return h + 20 * k; },
      cn(x) { const h = 410 * k; P(() => { g.moveTo(x - 22 * k, HH); g.lineTo(x - 7 * k, HH - h * .66); g.lineTo(x + 7 * k, HH - h * .66); g.lineTo(x + 22 * k, HH); g.closePath(); }); P(() => g.ellipse(x, HH - h * .68, 26 * k, 12 * k, 0, 0, Math.PI * 2)); P(() => g.ellipse(x, HH - h * .80, 8 * k, 6 * k, 0, 0, Math.PI * 2)); P(() => { g.moveTo(x - 4, HH - h * .70); g.lineTo(x - 1.5, HH - h); g.lineTo(x + 1.5, HH - h); g.lineTo(x + 4, HH - h * .70); }); g.fillStyle = C.gold; g.fillRect(x - 20 * k, HH - h * .685, 40 * k, 3); return h + 10; },
      kingdom(x) { const h = 380 * k, w = 80 * k; P(() => { g.moveTo(x - w / 2, HH); g.lineTo(x - w / 2 + 10 * k, HH - h * .55); g.quadraticCurveTo(x - 12 * k, HH - h * .85, x - 22 * k, HH - h); g.lineTo(x + 22 * k, HH - h); g.quadraticCurveTo(x + 12 * k, HH - h * .85, x + w / 2 - 10 * k, HH - h * .55); g.lineTo(x + w / 2, HH); g.closePath(); g.moveTo(x - 14 * k, HH - h * .97); g.quadraticCurveTo(x, HH - h * .70, x + 14 * k, HH - h * .97); g.closePath(); }); windows(x - w / 2 + 8, w - 16, h * .5); return h + 10; },
      faisal(x) { const h = 250 * k; P(() => { g.moveTo(x - 50 * k, HH); g.lineTo(x - 4 * k, HH - h); g.lineTo(x + 4 * k, HH - h); g.lineTo(x + 50 * k, HH); g.closePath(); }); P(() => g.arc(x, HH - h * .72, 14 * k, 0, Math.PI * 2)); return h; },
      opera(x) { const sail = (sx, s) => P(() => { g.moveTo(sx, HH - 40 * k); g.quadraticCurveTo(sx + 10 * s, HH - 150 * s, sx + 95 * s, HH - 160 * s); g.quadraticCurveTo(sx + 70 * s, HH - 80 * s, sx + 85 * s, HH - 40 * k); g.closePath(); }); box(x - 150 * k, 300 * k, 40 * k); sail(x - 140 * k, k); sail(x - 70 * k, k * 1.15); sail(x + 10 * k, k * .95); sail(x + 75 * k, k * .7); return 200 * k; },
      bridge(x) { const R = 170 * k; g.beginPath(); g.ellipse(x, HH - 20 * k, R, 140 * k, 0, Math.PI, 0); g.strokeStyle = C.line; g.lineWidth = 2; g.stroke(); g.beginPath(); g.moveTo(x - R - 40 * k, HH - 70 * k); g.lineTo(x + R + 40 * k, HH - 70 * k); g.stroke(); g.lineWidth = .6; for (let i = -8; i <= 8; i++) { const xx = x + i * R / 9; g.beginPath(); g.moveTo(xx, HH - 70 * k); g.lineTo(xx, HH - 20 * k - 140 * k * Math.sqrt(Math.max(0, 1 - (i / 9) ** 2))); g.stroke(); } box(x - R - 50 * k, 30 * k, 100 * k); box(x + R + 20 * k, 30 * k, 100 * k); return 180 * k; },
      petronas(x) { [-45, 45].forEach(o => { const cx = x + o * k; [[46, .55], [38, .72], [30, .82], [20, .88]].reduce((y, [w, f]) => { const top = HH - 400 * k * f; P(() => g.rect(cx - w * k / 2, top, w * k, y - top)); return top; }, HH); windows(cx - 23 * k, 46 * k, 400 * k * .55); P(() => { g.moveTo(cx - 2, HH - 400 * k * .88); g.lineTo(cx, HH - 400 * k); g.lineTo(cx + 2, HH - 400 * k * .88); }); }); box(x - 30 * k, 60 * k, 8 * k, HH - 170 * k); return 410 * k; },
    };
    CITIES.forEach((c, ci) => {
      const ox = ci * CW; r = rnd(31 + ci * 97);
      // filler skyline
      for (let x = ox + 10; x < ox + CW - 40;) { const w = 34 + r() * 46, h = HH * (0.12 + r() * 0.3); tower(x, w, h, r() > .85 ? "spire" : r() > .8 ? "slant" : ""); x += w + 6 + r() * 26; }
      // landmarks on top (clear area behind them a little by drawing over)
      let peak = 0, px = ox + 500;
      c.lm.forEach(([t, lx]) => { const ph = LM[t](ox + lx); if (ph > peak) { peak = ph; px = ox + lx; } });
      g.font = "700 11px Inter, system-ui, sans-serif"; g.fillStyle = C.text; g.textAlign = "center";
      /* city names intentionally not drawn */
    });
    // ground line
    g.fillStyle = C.line; g.fillRect(0, HH - 1, near.width / dpr, 1.2);
  }
  bake();
  let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(bake, 200); });
  const t0 = performance.now(); let last = 0;
  const total = CW * CITIES.length, SPEED = o.speed || 14, startOff = startIdx * CW - 120;
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden || now - last < 40) return; last = now;
    if (host && !host.isConnected) return;
    if ((document.documentElement.dataset.theme === "dark" || document.body.classList.contains("home")) !== theme) bake();
    const t = (now - t0) / 1000, dark = theme;
    ctx.clearRect(0, 0, W, H);
    const y = H - HH;
    // far layer (slower)
    const fo = (t * SPEED * 0.45) % 1600;
    for (let x = -fo; x < W; x += 1600) ctx.drawImage(far, x, y - HH * 0.06, 1600, HH);
    // near layer
    const no = (startOff + t * SPEED) % total;
    for (let x = -no; x < W; x += total) ctx.drawImage(near, x, y, total, HH);
    // twinkling windows
    ctx.fillStyle = o.lit || (dark ? "rgba(255,215,122,.75)" : "rgba(201,154,46,.55)");
    for (let i = 0; i < lights.length; i++) {
      const [lx, ly] = lights[i]; const on = Math.sin(t * 0.9 + i * 2.3) > 0.55; if (!on) continue;
      let sx = lx - no; while (sx < -10) sx += total; if (sx > W) continue; ctx.fillRect(sx, y + ly, 3, 4);
    }
  }
  requestAnimationFrame(frame);
}

/* canonical for pages that depend on ?id= (keeps only the meaningful parameter) */
if (!document.querySelector('link[rel="canonical"]')) { const q = new URLSearchParams(location.search), keep = new URLSearchParams(); ["id", "cc", "c", "s"].forEach(k => q.get(k) && keep.set(k, q.get(k)));
  const l = document.createElement("link"); l.rel = "canonical"; l.href = "https://propzoria.vercel.app" + location.pathname + (keep.toString() ? "?" + keep : ""); document.head.appendChild(l); }
/* ---------- PWA: offline support + "Install app" ---------- */
if ("serviceWorker" in navigator && location.protocol === "https:") window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
let _installEv = null;
window.addEventListener("beforeinstallprompt", e => {
  e.preventDefault(); _installEv = e; if (document.getElementById("gzInstall")) return;
  let dismissed = false; try { dismissed = localStorage.getItem("gz_inst_no") === "1"; } catch (x) {} if (dismissed) return;
  const b = document.createElement("div"); b.id = "gzInstall";
  b.innerHTML = `<img src="/img/brand/icon-192.png" alt=""><span><b>Install Propzoria</b><br><small>Open it like an app, works offline</small></span><button class="btn btn-gold btn-sm" id="gzInstYes">Install</button><button class="gzx" aria-label="Close" id="gzInstNo">✕</button>`;
  document.body.appendChild(b);
  document.getElementById("gzInstYes").onclick = async () => { b.remove(); _installEv.prompt(); try { await _installEv.userChoice; } catch (x) {} _installEv = null; };
  document.getElementById("gzInstNo").onclick = () => { b.remove(); try { localStorage.setItem("gz_inst_no", "1"); } catch (x) {} };
});
