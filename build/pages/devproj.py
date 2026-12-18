import os, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")) + "/"
import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shell import page
R = ROOT + ""
COMMON = r'''
const dpImg = id => "/api/projects?image=" + id;
const money = (n, c) => !n ? "" : (c && c !== "PKR" ? c + " " + (+n).toLocaleString() : "PKR " + pkr(+n));
const norm = s => String(s || "").toLowerCase().replace(/\b(housing|scheme|society|town|city|phase|the|pvt|ltd|private|limited)\b/g, "").replace(/[^a-z0-9]/g, "");
// look for the same name in the official lists (LDA, CDA, GDA, MDA, QDA, SBCA …)
function officialMatch(p) {
  const key = norm(p.name); if (key.length < 4) return null;
  return allProjects().find(x => x.cc === (p.country || "PK") && norm(x.n) === key && (!x.city || !p.city || x.city.toLowerCase() === p.city.toLowerCase() || x.cc !== "PK")) || null;
}
function planSchedule(price, pl) {
  const down = Math.round(price * (pl.down_pct || 0) / 100), poss = Math.round(price * (pl.possession_pct || 0) / 100), ball = Math.round(price * (pl.balloon_pct || 0) / 100);
  const n = pl.months ? Math.max(1, Math.floor(pl.months / (pl.every || 1))) : 0, rest = price - down - poss - ball, inst = n ? Math.round(rest / n) : 0;
  return {down, poss, ball, n, inst, every: pl.every || 1, rest};
}
function projectCardDev(p) {
  return `<a class="pc dpc" href="devproject.html?id=${p.id}"><div class="pc-img" style="${p.cover ? `background-image:url('${dpImg(p.cover)}')` : ""}">${p.cover ? "" : `<span class="pc-ph">🏗️</span>`}<span class="dp-stage">${esc(p.stage || p.kind || "")}</span></div>
    <div class="pc-body"><h4>${esc(p.name)}</h4><div class="pc-meta">📍 ${esc([p.location, p.city].filter(Boolean).join(", "))}</div>
    <div class="pc-meta">${p.price_min ? "From <b>" + money(p.price_min, p.currency) + "</b>" : ""}${p.plan && p.plan.months ? ` · ${p.plan.months}-month plan` : ""}</div>
    <div class="pc-meta">by ${esc(p.agency || p.developer)}${p.dev_verified ? ' <span class="vbadge">✔</span>' : ""}</div></div></a>`;
}
'''
# ---------------- project page ----------------
body = '''<section class="ghero-sub cl-adh"><div class="wrap"><div class="crumbs"><a href="index.html">Home</a> › <a href="devprojects.html">Developer projects</a> › <span id="bc"></span></div></div></section>
<section style="padding-top:0"><div class="wrap" id="dpw"><div class="empty-g">Loading project…</div></div></section>'''
script = COMMON + r'''
(async () => {
  const id = +new URLSearchParams(location.search).get("id");
  let p; try { p = (await api("projects?id=" + id)).project; } catch (e) {}
  if (!p) { $("dpw").innerHTML = `<div class="empty-g">This project is not listed. <a href="devprojects.html">See all developer projects →</a></div>`; return; }
  document.title = p.name + " – " + p.city + " | Globeazi"; $("bc").textContent = p.name;
  const pics = p.images || [], plansImg = p.plans || [], pl = p.plan || {}, units = p.units || [], off = officialMatch(p);
  const offBox = off ? `<div class="dp-off ${off.ok === -1 ? "bad" : off.ok === 1 ? "good" : ""}">${off.ok === -1 ? "⚠️" : off.ok === 1 ? "✅" : "ℹ️"} <b>Official list:</b> “${esc(off.n)}” appears as <b>${esc(off.status)}</b>${off.srcN ? ` — ${esc(off.srcN)}` : ""}. <a href="${esc(projUrl(off))}">Details →</a></div>`
    : `<div class="dp-off">ℹ️ We could not find this project by name in the official lists we hold. Ask the developer for the approval letter / NOC and check it with ${esc(p.authority || "the authority")}.</div>`;
  const sel = units.filter(x => x.price);
  $("dpw").innerHTML = `<div class="ad-lay">
   <div>
    <div class="ad-gal">${pics.length ? `<img id="dpmain" src="${dpImg(pics[0])}" alt="${esc(p.name)}">` : `<div class="dp-noimg">🏗️</div>`}${p.status !== "active" ? `<span class="cl-ex big">${esc(p.status)}</span>` : ""}</div>
    ${pics.length > 1 ? `<div class="ad-th">${pics.map((x, i) => `<img src="${dpImg(x)}" class="${i ? "" : "on"}" onclick="$('dpmain').src=this.src;this.parentNode.querySelectorAll('img').forEach(y=>y.classList.remove('on'));this.classList.add('on')">`).join("")}</div>` : ""}
    <div class="panel ad-box"><h3>Overview</h3><div class="ad-f">
      <div><span>Type</span><b>${esc(p.kind || "")}</b></div><div><span>Stage</span><b>${esc(p.stage || "—")}</b></div><div><span>Location</span><b>${esc([p.location, p.city].filter(Boolean).join(", "))}</b></div>
      <div><span>Approval (as stated by developer)</span><b>${esc([p.authority, p.approval_ref].filter(Boolean).join(" · ") || "Not stated")}</b></div><div><span>Price range</span><b>${p.price_min ? money(p.price_min, p.currency) + (p.price_max > p.price_min ? " – " + money(p.price_max, p.currency) : "") : "On request"}</b></div><div><span>Listed</span><b>${fmtDate(p.created_at)}</b></div></div>
      ${offBox}
      ${p.description ? `<h3 style="margin-top:18px">About the project</h3><p style="white-space:pre-wrap">${esc(p.description)}</p>` : ""}
      ${(p.amenities || []).length ? `<h3 style="margin-top:18px">Amenities</h3><div class="chips">${p.amenities.map(a => `<span class="chip">${esc(a)}</span>`).join("")}</div>` : ""}</div>
    ${units.length ? `<div class="panel ad-box"><h3>Units &amp; prices</h3><div class="tbl-wrap"><table class="rtable"><thead><tr><th>Unit</th><th>Size</th><th>Price</th><th></th></tr></thead><tbody>${units.map(x => `<tr><td><b>${esc(x.type)}</b></td><td>${esc(x.size || "")}</td><td>${x.price ? money(x.price, p.currency) : "On request"}</td><td><small>${esc(x.note || "")}</small></td></tr>`).join("")}</tbody></table></div></div>` : ""}
    ${pl.months || pl.down_pct ? `<div class="panel ad-box"><h3>💳 Payment plan</h3>
      <div class="ad-f"><div><span>Down payment</span><b>${pl.down_pct ?? 0}%</b></div><div><span>Instalments</span><b>${pl.months || 0} months · ${({1: "monthly", 3: "quarterly", 6: "half-yearly"})[pl.every || 1]}</b></div>${pl.balloon_pct ? `<div><span>Balloon payments</span><b>${pl.balloon_pct}%</b></div>` : ""}${pl.possession_pct ? `<div><span>On possession</span><b>${pl.possession_pct}%</b></div>` : ""}</div>
      ${pl.note ? `<p class="src">${esc(pl.note)}</p>` : ""}
      ${sel.length ? `<div class="field" style="margin-top:14px"><label>See the schedule for</label><select id="pu">${sel.map((x, i) => `<option value="${i}">${esc(x.type)} — ${money(x.price, p.currency)}</option>`).join("")}</select></div><div id="sched"></div>` : ""}
      <p class="src">Schedule calculated from the developer's stated plan. The booking form / allotment letter is the final word.</p></div>` : ""}
    ${plansImg.length ? `<div class="panel ad-box"><h3>Master plan</h3>${plansImg.map(x => `<a href="${dpImg(x)}" target="_blank"><img src="${dpImg(x)}" style="width:100%;border-radius:12px;margin-bottom:8px"></a>`).join("")}</div>` : ""}
    ${p.video ? `<div class="panel ad-box"><h3>Video</h3><a class="btn btn-outline" href="${esc(p.video)}" target="_blank" rel="noopener">▶ Watch the project video</a></div>` : ""}
    ${+p.lat && +p.lng ? `<div class="panel ad-box"><h3>Location</h3><iframe class="map-frame" style="height:300px" loading="lazy" src="https://maps.google.com/maps?q=${p.lat},${p.lng}&z=14&output=embed" title="Map"></iframe></div>` : ""}
   </div>
   <aside><div class="panel ad-side"><div class="kicker">${esc(p.kind || "Project")}</div><h1>${esc(p.name)}</h1><div class="ad-loc">📍 ${esc([p.location, p.city].filter(Boolean).join(", "))}</div>
     ${p.price_min ? `<div class="ad-p" style="margin-top:10px"><small>From</small> ${money(p.price_min, p.currency)}</div>` : ""}
     <div class="ad-seller">By <a href="agent.html?id=${p.user_id}"><b>${esc(p.agency || p.developer)}</b></a>${p.dev_verified ? ' <span class="vbadge">✔ Verified</span>' : ""}</div>
     ${p.website ? `<a class="btn btn-outline" style="width:100%;margin-top:12px" href="${esc(p.website)}" target="_blank" rel="noopener nofollow">🌐 Developer website</a>` : ""}
     <button class="btn btn-outline" style="width:100%;margin-top:8px" onclick="navigator.clipboard&&navigator.clipboard.writeText(location.href).then(()=>toast('Link copied'))">🔗 Copy link</button></div>
     <div class="panel" id="dplead" style="margin-top:16px"></div>
     <div class="panel ad-safe"><h3>🛡️ Before you book</h3><ul><li>Ask for the approval letter / NOC and check it with the authority.</li><li>Pay only to the developer's company account — get a receipt for every instalment.</li><li>Read the booking form for cancellation and late-payment terms.</li></ul></div></aside></div>`;
  leadForm($("dplead"), {kind: "devproject", ref_id: String(p.id), ref_title: p.name, heading: "✉️ Ask the developer", note: "Prices, availability, booking and site visits — goes straight to the developer."});
  $("dplead").insertAdjacentHTML("beforeend", reportLink({ref_id: "devproject:" + p.id, ref_title: p.name}));
  const drawS = () => { const x = sel[+$("pu").value], s = planSchedule(x.price, pl), m = v => money(v, p.currency);
    $("sched").innerHTML = `<div class="tbl-wrap"><table class="rtable"><tbody><tr><td>Down payment (${pl.down_pct || 0}%)</td><td><b>${m(s.down)}</b></td></tr>${s.n ? `<tr><td>${s.n} × ${({1: "monthly", 3: "quarterly", 6: "half-yearly"})[s.every]} instalment</td><td><b>${m(s.inst)}</b></td></tr>` : ""}${s.ball ? `<tr><td>Balloon payments (${pl.balloon_pct}%)</td><td><b>${m(s.ball)}</b></td></tr>` : ""}${s.poss ? `<tr><td>On possession (${pl.possession_pct}%)</td><td><b>${m(s.poss)}</b></td></tr>` : ""}<tr><td>Total</td><td><b>${m(x.price)}</b></td></tr></tbody></table></div>`; };
  if ($("pu")) { $("pu").onchange = drawS; drawS(); }
  // structured data for search engines
  const ld = {"@context": "https://schema.org", "@type": "Place", name: p.name, address: {"@type": "PostalAddress", addressLocality: p.city, addressCountry: p.country, streetAddress: p.location || undefined}, url: location.href};
  if (p.lat && p.lng) ld.geo = {"@type": "GeoCoordinates", latitude: +p.lat, longitude: +p.lng};
  const s = document.createElement("script"); s.type = "application/ld+json"; s.textContent = JSON.stringify(ld); document.head.appendChild(s);
})();
'''
open(R + "devproject.html", "w").write(page("Developer project | Globeazi", "Housing society or building project with units, prices and payment plan.", body, script, "Projects"))

# ---------------- list page ----------------
body = '''<section class="ghero-sub"><div class="wrap"><div class="crumbs"><a href="index.html">Home</a> › Developer projects</div>
  <h1>Developer projects &amp; payment plans</h1><p>New societies, towers and communities posted by their developers — with unit prices and instalment plans. Each one is checked against the official lists we hold.</p>
  <div class="cl-hs"><input id="dq" placeholder="Project, developer or area…"><input id="dcity" placeholder="City"><button class="btn btn-gold" id="dgo">Search</button><a class="btn cl-post" href="dashboard.html#projects">+ List your project</a></div></div></section>
<section style="padding-top:18px"><div class="wrap"><div class="cl-bar"><b id="dn"></b><span id="saveS"></span></div><div class="pgrid" id="dg"><div class="empty-g">Loading…</div></div>
  <div class="cl-cta"><div><h3>Are you a developer or builder?</h3><p>Showcase your project with units, payment plan, master plan and photos. Enquiries go straight to your inbox.</p></div><a class="btn btn-gold" href="login.html?role=developer#register">Create a developer account</a></div></div></section>'''
script = COMMON + r'''
persistFilters(["dq", "dcity"]);
async function go() {
  const qs = new URLSearchParams(); if ($("dq").value.trim()) qs.set("q", $("dq").value.trim()); if ($("dcity").value.trim()) qs.set("city", $("dcity").value.trim());
  let L = []; try { L = (await api("projects?" + qs)).projects; } catch (e) {}
  $("dn").textContent = L.length + (L.length === 1 ? " project" : " projects");
  $("dg").innerHTML = L.length ? L.map(projectCardDev).join("") : `<div class="empty-g">No developer projects listed yet${qs.toString() ? " for this search" : ""}. Developers can add theirs from their account.<br><a href="developments.html">Browse 5,000+ societies & developments from official lists →</a></div>`;
}
$("dgo").onclick = go; $("dq").onkeydown = $("dcity").onkeydown = e => { if (e.key === "Enter") go(); };
saveSearchButton($("saveS"), () => "Developer projects: " + ([$("dq").value, $("dcity").value].filter(Boolean).join(" · ") || "all"));
go();
'''
open(R + "devprojects.html", "w").write(page("Developer projects & payment plans | Globeazi", "New housing societies and building projects from developers, with unit prices and instalment plans.", body, script, "Projects"))
open(R + "devcommon.js", "w").write("/* shared helpers for developer projects */" + COMMON)
print("ok")
