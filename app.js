/* ================== EDIT YOUR BUSINESS DETAILS HERE ================== */
const CONFIG = {
  name: "PrimeSociety",
  tagline: "Lahore's LDA Approved Society Directory & Property Portal",
  phone: "+92 300 1234567",
  whatsapp: "923001234567",          // country code + number, no +
  email: "info@primesociety.pk",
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

/* ---------- property listings (sample data, linked to real societies) ---------- */
const IMG = {
  house: ["photo-1600596542815-ffad4c1539a9","photo-1600585154340-be6161a56a0c","photo-1512917774080-9991f1c4c750","photo-1570129477492-45c003edd2be","photo-1564013799919-ab600027ffc6","photo-1613490493576-7fde63acd811"],
  flat: ["photo-1502672260266-1c1ef2d93688","photo-1545324418-cc1a3fa10c00","photo-1522708323590-d24dbb6b0267"],
  plot: ["photo-1500382017468-9049fed747ef","photo-1500076656116-558758c991c1"],
  com: ["photo-1486406146926-c627a92ad1ab","photo-1497366216548-37526070297c","photo-1441986300917-64674bd600d8"]
};
const img = (k, i) => `https://images.unsplash.com/${IMG[k][i % IMG[k].length]}?w=800&q=65`;
const TYPES = ["Plot","House","Flat","Commercial","File","Farm House"];
const TYPE_IMG = {Plot:"plot",House:"house",Flat:"flat",Commercial:"com",File:"plot","Farm House":"house"};
const AGENTS = [
  {n:"Ahmed Raza",r:"Senior Consultant – Raiwind Road",p:CONFIG.whatsapp},
  {n:"Sana Malik",r:"Bahria & Lake City Specialist",p:CONFIG.whatsapp},
  {n:"Usman Tariq",r:"Ferozepur & Defence Road",p:CONFIG.whatsapp},
  {n:"Hira Khan",r:"Commercial & Rentals",p:CONFIG.whatsapp}
];
const FEATURED_NAMES = ["Bahria Town Sector A, B, C","Lake City Bella Vista Housing Scheme (revised)","Etihad Town Housing Scheme","Central Park Phase-II Housing Scheme","Valencia Town Ph-I-IV","Izmir Town PH-I","Eden Abad Housing Scheme","Al-Kabir Town","Punjab University Town Phase-I","Formanites Housing Phase-I & II","Bahria Orchards Phase-I","Eden Garden Housing scheme"];
const featuredSocieties = () => FEATURED_NAMES.map(n => SOCIETIES.find(s => s.n === n)).filter(Boolean).sort((a, b) => !!b.k - !!a.k);

function seedListings() {
  const pool = [...featuredSocieties(), ...SOCIETIES.filter(s => s.k).filter((s, i) => i % 9 === 0)];
  const sizes = [3,5,5,7,8,10,10,12,20,40];
  const out = []; let id = 1;
  pool.forEach((soc, si) => {
    for (let k = 0; k < 2; k++) {
      const seed = si * 7 + k * 5 + soc.id;
      const type = TYPES[seed % TYPES.length];
      const marla = type === "Flat" ? [2,3,4][seed % 3] : type === "Farm House" ? 40 : sizes[seed % sizes.length];
      const purpose = (type !== "Plot" && type !== "File" && seed % 4 === 0) ? "rent" : "buy";
      const tier = si < 12 ? 2.4 : 1.3;
      const base = marla * tier * (type === "House" ? 2.6 : type === "Commercial" ? 4 : type === "Flat" ? 3.2 : type === "File" ? 0.45 : type === "Farm House" ? 1.6 : 1) * 1e6 * (0.85 + (seed % 5) * 0.07);
      const price = purpose === "rent" ? Math.round(base / 260 / 1000) * 1000 : Math.round(base / 100000) * 100000;
      const beds = (type === "House" || type === "Farm House") ? Math.min(2 + Math.floor(marla / 5), 7) : type === "Flat" ? 1 + marla % 3 : 0;
      const st = sizeTxt(marla);
      const titles = {Plot:`${st} Residential Plot`,House:`${st} Modern House`,Flat:`${beds} Bed Apartment`,Commercial:`${st} Commercial Plot`,File:`${st} Plot File`,"Farm House":`${st} Farm House`};
      out.push({id: id++, purpose, type, soc: soc.id, area: soc.n, region: soc.a, marla, price, beds,
        baths: beds ? Math.max(1, beds - (seed % 2)) : 0,
        title: titles[type] + (seed % 3 === 0 ? " – Corner" : seed % 3 === 1 ? " – Near Park" : ""),
        img: img(TYPE_IMG[type], seed), featured: seed % 6 === 0, days: (seed * 3) % 30,
        desc: `${titles[type]} in ${soc.n} (${soc.a}, Lahore). ${type === "File" ? "Allocation file with easy installment plan." : "All dues clear, wide road access, possession available."} LDA status: ${soc.s}.`,
        agent: seed % 4});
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
const LISTINGS = seedListings();

function propertyCard(l) {
  const badge = (l.featured ? '<span class="badge gold">★ Featured</span>' : l.purpose === "rent" ? '<span class="badge rent">For Rent</span>' : l.type === "File" ? '<span class="badge">File</span>' : '<span class="badge">For Sale</span>') + (l.portal ? '' : '<span class="badge sample">Sample</span>');
  return `<div class="card" onclick="openDetail('${l.id}')">
    <div class="img"><img src="${l.img}" alt="${esc(l.title)}" loading="lazy" onerror="this.style.display='none'">${badge}
      <button class="fav ${favs.has(String(l.id)) ? "on" : ""}" onclick="event.stopPropagation();toggleFav('${l.id}',this)" aria-label="Save">${favs.has(String(l.id)) ? "♥" : "♡"}</button></div>
    <div class="body"><div class="price"><small>PKR</small> ${pkr(l.price)}${l.purpose === "rent" ? ' <small>/ month</small>' : ""}</div>
      <h4>${esc(l.title)}</h4><div class="loc">📍 ${esc(l.area)}, Lahore</div>
      <div class="meta"><span>📐 ${sizeTxt(l.marla)}</span>${l.beds ? `<span>🛏 ${l.beds}</span><span>🛁 ${l.baths}</span>` : `<span>🏷 ${l.type}</span>`}<span style="margin-left:auto">${l.days === 0 ? "Today" : l.days + "d ago"}</span></div>
    </div></div>`;
}
function toggleFav(id, btn) {
  id = String(id);
  favs.has(id) ? favs.delete(id) : favs.add(id); store.set("ps_favs", [...favs]);
  btn.classList.toggle("on"); btn.textContent = favs.has(id) ? "♥" : "♡";
  toast(favs.has(id) ? "Saved to favourites" : "Removed from favourites");
  if (window.onFavChange) onFavChange();
}
function openDetail(id) {
  if (String(id).startsWith("p")) { location.href = "property.html?id=" + String(id).slice(1); return; }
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
  const nav = [["index.html","Home"],["index.html#listings","Properties"],["societies.html","LDA Societies"],["rates.html","Plot Rates"],["dashboard.html","Dealers"],["index.html#contact","Contact"]];
  document.body.insertAdjacentHTML("afterbegin", `
  <div class="topbar"><div class="wrap"><span>📞 <a href="${telHref(CONFIG.phone)}">${CONFIG.phone}</a> &nbsp;|&nbsp; ✉ ${CONFIG.email}</span><span>Mon – Sat: 9:00 AM – 7:00 PM</span></div></div>
  <header><div class="wrap">
    <a href="index.html" class="logo"><div class="logo-mark"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg></div>Prime<span>Society</span></a>
    <nav id="nav"><ul>${nav.map(([h, t]) => `<li><a href="${h}" class="${t === active ? "active" : ""}">${t}</a></li>`).join("")}</ul></nav>
    <div class="header-cta hdr-btns"><a class="btn btn-outline" id="acctBtn" href="login.html">Dealer Login</a><button class="btn btn-primary" onclick="openPost()">+ Post Ad</button></div>
    <button class="menu-btn" onclick="$('nav').classList.toggle('show')" aria-label="Menu">☰</button>
  </div></header>`);
  const wa = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent("Hi, I found you on " + CONFIG.name)}`;
  document.body.insertAdjacentHTML("beforeend", `
  <footer><div class="wrap"><div class="foot-grid">
    <div><a href="index.html" class="logo" style="color:#fff;margin-bottom:12px"><div class="logo-mark">⌂</div>Prime<span>Society</span></a>
      <p style="font-size:14px;max-width:320px">${CONFIG.tagline}. Search all ${SOCIETIES.length} LDA approved housing schemes, see their maps and approved layout plans, and find plots, houses and files.</p></div>
    <div><h5>Areas</h5><ul>${AREAS.slice(0, 6).map(a => `<li><a href="societies.html?area=${encodeURIComponent(a)}">${a}</a></li>`).join("")}</ul></div>
    <div><h5>Explore</h5><ul><li><a href="societies.html">All LDA Societies</a></li><li><a href="societies.html?naksha=1">Societies with Naksha</a></li><li><a href="index.html#listings">Properties</a></li><li><a href="index.html#tools">Calculators</a></li></ul></div>
    <div><h5>Contact</h5><ul><li>📍 ${CONFIG.address}</li><li>📞 ${CONFIG.phone}</li><li>✉ ${CONFIG.email}</li></ul></div>
  </div>
  <div class="copy">© ${new Date().getFullYear()} ${CONFIG.name}. Society list and layout plans: Lahore Development Authority (lda.gop.pk). Always verify a scheme's status with LDA before buying.</div></div></footer>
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
  document.querySelectorAll(".modal").forEach(m => m.addEventListener("click", e => { if (e.target === m) m.classList.remove("open") }));
  document.addEventListener("keydown", e => { if (e.key === "Escape") document.querySelectorAll(".modal.open").forEach(m => m.classList.remove("open")) });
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
function toast(t) { const el = $("toast"); el.textContent = t; el.classList.add("show"); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove("show"), 2200) }

/* account button state */
fetch("/api/auth?action=me", {credentials: "same-origin"}).then(r => r.ok ? r.json() : null).then(d => {
  const b = document.getElementById("acctBtn"); if (!b || !d || !d.user) return;
  b.textContent = d.user.role === "admin" ? "Admin Panel" : "My Account"; b.href = d.user.role === "admin" ? "admin.html" : "dashboard.html";
}).catch(() => {});
