import os, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")) + "/"
import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shell import page
body = '''<section class="ghero-sub"><div class="wrap"><div class="crumbs"><a href="index.html">Home</a> › Compare properties</div>
<h1>Compare properties</h1><p>Put up to 4 properties side by side — price, size, price per marla, rooms and the society's official approval status.</p></div></section>
<section style="padding-top:18px"><div class="wrap"><div class="panel" id="cmpw"><div class="empty-g">Loading…</div></div></div></section>'''
script = r'''
const cmpSize = l => l.area_value && l.area_unit && l.area_unit !== "marla" ? `${(+l.area_value).toLocaleString()} ${l.area_unit}` : `${l.marla} Marla`;
async function loadOne(k) {
  if (/^[sa]/.test(k)) { const s = LISTINGS.find(x => x.id === k); if (!s) return null; const soc = socById(s.soc);
    return {k, url: "property.html?id=" + k, title: s.title, img: (s.gallery || [])[0] || img(TYPE_IMG[s.type] || "plot", 1), price: s.price, marla: s.marla, size: s.marla + " Marla", beds: s.beds, baths: s.baths, type: s.type, purpose: s.purpose, where: s.area + ", Lahore", soc, example: true}; }
  try { const l = (await api("listings?id=" + encodeURIComponent(k))).listing; const soc = l.society_id ? socById(l.society_id) : null;
    return {k, url: "property.html?id=" + l.id, title: l.title, img: (l.images || [])[0] ? imgUrl(l.images[0]) : img(TYPE_IMG[l.type] || "plot", 1), price: +l.price, marla: +l.marla, size: cmpSize(l), beds: l.beds, baths: l.baths, type: l.type, purpose: l.purpose, where: [l.society_name, l.city].filter(Boolean).join(", "), soc, orig: l.currency && l.currency !== "PKR" ? l.currency + " " + (+l.orig_price).toLocaleString() : "", verified: l.verified, posted: l.created_at}; } catch (e) { return null; }
}
(async () => {
  const L = (await Promise.all(CMP.map(loadOne))).filter(Boolean);
  if (!L.length) { $("cmpw").innerHTML = `<div class="empty-g">Nothing selected yet. Tap <b>⇄</b> on any property card to add it here (up to 4).<br><a href="properties.html">Browse properties →</a></div>`; return; }
  const ppm = l => l.marla ? Math.round(l.price / l.marla) : 0;
  const min = f => Math.min(...L.map(f).filter(v => v > 0)), max = f => Math.max(...L.map(f).filter(v => v > 0));
  const best = (v, b) => v && v === b ? ' class="best"' : "";
  const rows = [
    ["", l => `<a href="${l.url}"><img src="${l.img}" alt=""></a><a href="${l.url}" style="display:block;font-weight:700;margin-top:8px">${esc(l.title)}</a>${l.example ? '<span class="cl-ex">Example</span>' : ""}`],
    ["Price", l => `<span${best(l.price, min(x => x.price))}>PKR ${pkr(l.price)}</span>${l.orig ? `<br><small>${esc(l.orig)}</small>` : ""}`],
    ["Size", l => esc(l.size)],
    ["Price per marla", l => ppm(l) ? `<span${best(ppm(l), min(ppm))}>PKR ${pkr(ppm(l))}</span>` : "—"],
    ["Type", l => esc(l.type || "—")], ["Purpose", l => esc(l.purpose ? l.purpose[0].toUpperCase() + l.purpose.slice(1) : "—")],
    ["Bedrooms", l => l.beds ? `<span${best(+l.beds, max(x => +x.beds || 0))}>${l.beds}</span>` : "—"], ["Bathrooms", l => l.baths || "—"],
    ["Location", l => esc(l.where || "—")],
    ["Society status (official list)", l => l.soc ? `<a href="society.html?id=${l.soc.id}">${esc(l.soc.s)}</a>${l.soc.k ? "<br><small>Naksha available</small>" : ""}` : "<small>Not linked to a listed society — check yourself</small>"],
    ["Seller", l => l.example ? "<small>Example ad</small>" : l.verified ? '<span class="vbadge">✔ Verified</span>' : "<small>Not verified yet</small>"],
    ["", l => `<a class="btn btn-gold btn-sm" href="${l.url}">View</a> <button class="btn btn-outline btn-sm" onclick="toggleCmp('${l.k}');location.reload()">Remove</button>`],
  ];
  $("cmpw").innerHTML = `<div class="tbl-wrap"><table class="rtable cmp-t"><tbody>${rows.map(([h, f]) => `<tr><th>${h}</th>${L.map(l => `<td>${f(l)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
    <p class="src">Green = best value in that row. Prices are what the seller entered; society status comes from the official lists we hold — always confirm with the authority.</p>`;
})();
'''
open(ROOT + "compare.html", "w").write(page("Compare properties | Propzoria", "Compare up to 4 properties side by side.", body, script, "Properties"))
print("ok")
