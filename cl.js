/* ============ Classifieds UI ============ */
const CL_IMG = i => typeof i === "string" ? i : `img/cl/${String(i).padStart(2, "0")}.jpg`;
const clCat = k => CL_CATS.find(c => c.k === k);
const clAgo = d => { const days = Math.round((Date.now() - new Date(d)) / 864e5); return days < 1 ? "Today" : days < 30 ? days + "d ago" : days < 365 ? Math.round(days / 30) + " mo ago" : Math.round(days / 365) + " yr ago"; };
const clDate = d => new Date(d).toLocaleDateString("en-GB", {day: "numeric", month: "short", year: "numeric"});
function clPrice(a) { return `<small>PKR</small> ${pkr(a.p)}${a.u ? ` <small>${esc(a.u)}</small>` : ""}`; }
/* Example ads stay only while a category has no real ads */
let CL_REAL = [];
const CL_FALLBACK = {property: 0, rooms: 12, home: 21, services: 14};
function clFromApi(x) {
  const im = (x.images || []).map(id => "/api/classifieds?image=" + id);
  return {id: "c" + x.id, real: true, cat: x.cat, sub: x.sub, t: x.title, p: +x.price, u: x.unit || "", img: im[0] || CL_FALLBACK[x.cat], imgs: im.slice(1), d: x.description || "", f: x.fields || {}, city: x.city, area: x.area, date: x.created_at, phone: x.phone, seller: x.seller, status: x.status};
}
async function clLoadReal() { try { const r = await fetch("/api/classifieds"); if (r.ok) CL_REAL = (await r.json()).ads.map(clFromApi); } catch (e) {} return CL_REAL; }
function clAds(cat) {
  const real = CL_REAL.filter(a => !cat || a.cat === cat);
  return real.length ? real : CL_EXAMPLES.filter(a => !cat || a.cat === cat);
}
function clCard(a) {
  return `<a class="clc" href="ad.html?id=${a.id}">
    <div class="clc-img"><img src="${CL_IMG(a.img)}" alt="${esc(a.t)}" loading="lazy">${a.ex !== false && a.id.startsWith("ex") ? '<span class="cl-ex">Example</span>' : ""}<span class="clc-sub">${esc(a.sub)}</span></div>
    <div class="clc-b"><div class="clc-p">${clPrice(a)}</div><h4>${esc(a.t)}</h4>
      <div class="clc-m"><span>📍 ${esc(a.area)}, ${esc(a.city)}</span><span>${clAgo(a.date)}</span></div></div></a>`;
}
function clTiles(active) {
  return CL_CATS.map(c => `<a class="cltile ${c.k === active ? "on" : ""}" href="classifieds.html?c=${c.k}"><span class="ct-i">${c.ico}</span><b>${esc(c.s)}</b><small>${clAds(c.k).length} ads</small></a>`).join("");
}
