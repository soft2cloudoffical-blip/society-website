/* ============ PORTAL SETTINGS – edit payment details & prices here ============ */
const PAYMENT = {
  jazzcash: { title: "Globeazi", number: "0300 1234567" },
  easypaisa: { title: "Globeazi", number: "0300 1234567" },
  bank: { bank: "Meezan Bank", title: "Globeazi", iban: "PK00 MEZN 0000 0000 0000 0000" }
};
// Must match PLANS in api/_lib.js
const PLANS = {
  featured_7: { label: "Featured Ad – 7 days", amount: 1500, kind: "listing", desc: "Your ad shows at the top of listings and its society page with a gold ★ Featured badge for 7 days." },
  featured_30: { label: "Featured Ad – 30 days", amount: 4000, kind: "listing", desc: "Top placement and gold badge for a full month. Best value for active dealers." },
  banner_30: { label: "Society Banner – 30 days", amount: 15000, kind: "banner", desc: "A sponsored banner on a society's page and the home page — for developers, society offices and agencies." }
};
/* ============================================================================ */

async function api(path, opts = {}) {
  const r = await fetch("/api/" + path, { credentials: "same-origin", headers: { "Content-Type": "application/json" }, ...opts, body: opts.body ? JSON.stringify(opts.body) : undefined });
  let d = {}; try { d = await r.json() } catch (e) {}
  if (!r.ok) throw new Error(d.error || "Something went wrong");
  return d;
}
let ME = null;
var loadMe = async function () { try { const pre = window._mePrefetch && await window._mePrefetch; window._mePrefetch = null; ME = pre ? pre.user : (await api("auth?action=me")).user } catch (e) { ME = null } return ME; };
const imgUrl = id => "/api/img?id=" + id;
const fmtDate = d => d ? new Date(d).toLocaleDateString("en-GB", {day: "numeric", month: "short", year: "numeric"}) : "";

// resize photo in the browser before upload (max 1280px, JPEG)
function resizeImage(file, max = 1280, q = 0.78) {
  return new Promise((ok, bad) => {
    const fr = new FileReader();
    fr.onload = () => { const im = new Image(); im.onload = () => {
      const s = Math.min(1, max / Math.max(im.width, im.height)); const c = document.createElement("canvas");
      c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL("image/jpeg", q));
    }; im.onerror = bad; im.src = fr.result; };
    fr.onerror = bad; fr.readAsDataURL(file);
  });
}

// convert a portal listing into the card format used by propertyCard()
function portalToCard(l) {
  return { id: "p" + l.id, portal: true, purpose: l.purpose, type: l.type, soc: l.society_id, area: l.society_name, marla: +l.marla, price: +l.price,
    beds: l.beds, baths: l.baths, title: l.title, city: l.city, country: l.country, currency: l.currency, orig_price: l.orig_price, img: l.images && l.images.length ? imgUrl(l.images[0]) : img(TYPE_IMG[l.type] || "plot", l.id),
    featured: l.featured, days: Math.floor((Date.now() - new Date(l.created_at)) / 864e5), desc: l.description, phone: l.phone, owner: l.agency || l.dealer };
}
async function fetchPortalListings(params = "") {
  try { return (await api("listings?" + params)).listings.map(portalToCard) } catch (e) { return [] }
}

function bannerHTML(b) {
  const wa = waNum(b.phone || "") || (b.phone || "").replace(/\D/g, "").replace(/^0/, "92");
  return `<div class="sponsor"><span class="tag gold">Sponsored</span><div style="flex:1"><b>${esc(b.banner_title)}</b>${b.banner_text ? `<p>${esc(b.banner_text)}</p>` : ""}<small>${esc(b.agency || b.name)}</small></div>
    <div class="sponsor-btns">${b.banner_link ? `<a class="btn btn-outline btn-sm" href="${esc(b.banner_link)}" target="_blank" rel="noopener sponsored">Visit</a>` : ""}<a class="btn btn-wa btn-sm" href="https://wa.me/${wa}" target="_blank" rel="noopener">WhatsApp</a></div></div>`;
}

/* ============ Leads / enquiries ============ */
// leadForm(el, {kind, ref_id, ref_title, heading, note, button})
function leadForm(el, o) {
  if (!el) return;
  const id = "lf" + Math.random().toString(36).slice(2, 7);
  el.innerHTML = `<h3><span>${esc(o.heading || "✉️ Send an enquiry")}</span></h3>${o.note ? `<p class="src" style="margin:-4px 0 10px">${esc(o.note)}</p>` : ""}
    <form class="lead-f" id="${id}"><input name="name" placeholder="Your name" required maxlength="80"><input name="phone" placeholder="Phone / WhatsApp" maxlength="20"><input name="email" type="email" placeholder="Email (optional)" maxlength="120">
    <textarea name="message" rows="3" maxlength="2000">${esc(o.message || (o.ref_title ? `Hi, I'm interested in "${o.ref_title}". Please share details.` : ""))}</textarea>
    <input name="website_url" tabindex="-1" autocomplete="off" class="hp" aria-hidden="true"><button class="btn btn-primary" style="width:100%">${esc(o.button || "Send enquiry")}</button><p class="src lead-msg"></p></form>`;
  const f = $(id);
  loadMe().then(u => { if (u) { f.name.value = u.name || ""; f.phone.value = u.phone || ""; f.email.value = u.email || ""; } });
  f.onsubmit = async e => {
    e.preventDefault(); const m = f.querySelector(".lead-msg"), b = f.querySelector("button"); b.disabled = true; m.textContent = "Sending…";
    try {
      const r = await api("leads", {method: "POST", body: {...Object.fromEntries(new FormData(f)), kind: o.kind, ref_id: o.ref_id, ref_title: o.ref_title, ref_url: location.pathname.slice(1) + location.search}});
      m.innerHTML = r.routed === "owner" ? "✅ Sent to the advertiser. They will contact you directly." : "✅ Received by our desk. We will get back to you.";
      f.querySelector("textarea").value = "";
    } catch (x) { m.textContent = "⚠️ " + x.message; }
    b.disabled = false;
  };
}
function reportLink(o) { return `<a href="#" class="report-l" onclick="event.preventDefault();openReport(${esc(JSON.stringify(o))})">⚑ Report wrong or outdated information</a>`; }
function openReport(o) {
  let d = $("reportDlg");
  if (!d) { d = document.createElement("div"); d.id = "reportDlg"; d.className = "modal-bg"; document.body.appendChild(d); d.onclick = e => { if (e.target === d) d.classList.remove("on"); }; }
  d.innerHTML = `<div class="modal-box panel"><button class="modal-x" onclick="$('reportDlg').classList.remove('on')">✕</button><div id="reportBox"></div></div>`; d.classList.add("on");
  leadForm($("reportBox"), {kind: "report", ref_id: o.ref_id, ref_title: o.ref_title, heading: "⚑ Report an issue", note: "Tell us what is wrong — e.g. approval status changed, wrong location, duplicate, scam. Our team checks every report.", message: "", button: "Send report"});
}

/* ============ Favourites that follow the account ============ */
const favUrl = id => /^c\d+$|^ex\d+$/.test(id) ? "ad.html?id=" + id : "property.html?id=" + String(id).replace(/^p(\d+)$/, "$1");
async function syncFavs() {
  if (!ME || typeof favs === "undefined") return;
  try {
    const key = "ps_fsync_" + ME.id;
    if (!store.get(key, false) && favs.size) { await api("me?what=favs", {method: "POST", body: {items: [...favs].map(ref => ({ref, url: favUrl(ref)}))}}); store.set(key, true); }
    const srv = (await api("me?what=favs")).favs;
    srv.forEach(f => favs.add(String(f.ref))); store.set("ps_favs", [...favs]);
  } catch (e) {}
}
window.favChanged = (id, on, btn) => {
  if (!ME) return;
  const card = btn && btn.closest(".card, .fcard, .clc");
  const title = card ? (card.querySelector("h4, h3") || {}).textContent : "";
  const url = favUrl(id);
  (on ? api("me?what=favs", {method: "POST", body: {ref: id, title, url}}) : api("me?what=favs&ref=" + encodeURIComponent(id), {method: "DELETE"})).catch(() => {});
};
const _loadMe = loadMe;
let _mePromise = null;
loadMe = function (fresh) { if (!_mePromise || fresh) _mePromise = _loadMe().then(u => { if (u && !window._favSynced) { window._favSynced = true; syncFavs(); } return u; }); return _mePromise; };

/* ============ Saved searches ============ */
function saveSearchButton(el, nameFn) {
  if (!el) return;
  el.innerHTML = `<button class="btn btn-outline btn-sm save-s">🔖 Save this search</button>`;
  el.querySelector("button").onclick = async () => {
    const u = await loadMe();
    if (!u) { location.href = "login.html?next=" + encodeURIComponent(location.pathname.slice(1) + location.search); return; }
    const name = (typeof nameFn === "function" ? nameFn() : nameFn) || document.title.split("|")[0].trim();
    try { await api("me?what=searches", {method: "POST", body: {name: name.slice(0, 100), url: location.pathname.split("/").pop() + location.search}}); toast("🔖 Search saved to your account"); } catch (x) { toast(x.message); }
  };
}

/* Keep list filters in the page address, so searches can be saved, shared and bookmarked */
function persistFilters(ids) {
  const qs = new URLSearchParams(location.search);
  ids.forEach(id => {
    const el = $(id); if (!el) return;
    if (qs.has(id)) {
      const v = qs.get(id);
      if (el.type === "checkbox") el.checked = v === "1"; else el.value = v;
      el.dispatchEvent(new Event(el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input", {bubbles: true}));
    }
    const upd = () => { const q = new URLSearchParams(location.search); const v = el.type === "checkbox" ? (el.checked ? "1" : "") : el.value; v ? q.set(id, v) : q.delete(id); const s = q.toString(); history.replaceState(null, "", location.pathname + (s ? "?" + s : "") + location.hash); };
    el.addEventListener("change", upd); el.addEventListener("input", upd);
  });
}
