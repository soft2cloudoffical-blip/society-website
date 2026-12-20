import os, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")) + "/"
import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shell import page
body = '''<section class="ghero-sub cl-adh"><div class="wrap"><div class="crumbs"><a href="index.html">Home</a> › <a href="properties.html">Properties</a> › Profile</div></div></section>
<section style="padding-top:0"><div class="wrap" id="agw"><div class="empty-g">Loading profile…</div></div></section>'''
script = '''
(async () => {
  const id = +new URLSearchParams(location.search).get("id");
  let p; try { p = (await api("auth?action=profile&id=" + id)).profile; } catch (e) {}
  if (!p) { $("agw").innerHTML = `<div class="empty-g">This profile is not available. <a href="properties.html">Browse properties →</a></div>`; return; }
  document.title = (p.agency || p.name) + " – Property profile | Propzoria";
  const roleName = {agent: "Property agent", dealer: "Dealer / agency", developer: "Developer / builder", admin: "Propzoria desk"}[p.role] || "Advertiser";
  const ads = (await fetchPortalListings("user=" + p.id + "&limit=60"));
  $("agw").innerHTML = `<div class="ag-head panel"><div class="avatar big">${esc((p.agency || p.name).split(" ").map(x => x[0]).join("").slice(0, 2))}</div>
    <div style="flex:1"><h1>${esc(p.agency || p.name)} ${p.verified ? '<span class="vbadge">✔ Verified</span>' : ""}</h1>
    <div class="ag-meta">${esc(roleName)}${p.agency ? " · " + esc(p.name) : ""}${p.city ? " · 📍 " + esc(p.city) : ""} · Member since ${fmtDate(p.created_at)} · ${p.live_ads} live ads</div>
    ${p.bio ? `<p>${esc(p.bio)}</p>` : ""}${p.website ? `<a href="${esc(p.website)}" target="_blank" rel="noopener nofollow" style="color:var(--green);font-weight:600">🌐 Website ↗</a>` : ""}
    ${p.verified ? "" : `<p class="src">This advertiser has not been verified by Propzoria yet. Check documents before paying anything.</p>`}</div>
    <div class="panel" id="aglead" style="min-width:280px;margin:0"></div></div>
    <div id="agproj"></div>
    <div class="ghead" style="margin-top:26px"><h2>Ads by ${esc(p.agency || p.name)}</h2></div>
    <div class="grid">${ads.length ? ads.map(propertyCard).join("") : `<div class="empty-g">No live ads right now.</div>`}</div>`;
  api("projects?user=" + p.id).then(r => { if (r.projects.length) $("agproj").innerHTML = `<div class="ghead" style="margin-top:26px"><h2>Projects by ${esc(p.agency || p.name)}</h2></div><div class="pgrid">${r.projects.map(projectCardDev).join("")}</div>`; }).catch(() => {});
  leadForm($("aglead"), {kind: "contact", ref_id: "user:" + p.id, ref_title: "Profile: " + (p.agency || p.name), heading: "✉️ Contact via Propzoria", note: "Our desk passes your message on."});
})();
'''
open(ROOT + "agent.html", "w").write(page("Profile | Propzoria", "Agent, dealer or developer profile with all live ads.", body, script, "Properties", extra_js='<script src="devcommon.js"></script>'))
print("ok")
