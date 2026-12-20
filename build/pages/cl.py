import os, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")) + "/"
import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shell import page
X = '<script src="data/classifieds.js"></script>\n<script src="cl.js"></script>'
R = ROOT + ""

# ---------- hub / category ----------
body = '''<section class="ghero-sub"><div class="wrap">
  <div class="crumbs"><a href="index.html">Home</a> › <a href="classifieds.html">Classifieds</a><span id="cbc"></span></div>
  <h1 id="ctitle">Classifieds</h1><p id="cdesc">Buy, sell and rent property, rooms, furniture and home services — posted directly by people in Pakistan.</p>
  <div class="cl-hs"><input id="clq" placeholder="Search classifieds… e.g. hostel, sofa, plumber"><select id="clcity"><option value="">All cities</option><option>Lahore</option><option>Islamabad</option><option>Rawalpindi</option><option>Karachi</option><option>Faisalabad</option></select><button class="btn btn-gold" id="clgo">Search</button><a class="btn cl-post" href="post-ad.html">+ Post free ad</a></div><div id="saveS" style="margin-top:10px"></div>
</div></section>
<section style="padding-top:18px"><div class="wrap">
  <div class="cltiles" id="cltiles"></div>
  <div class="cl-lay">
    <aside class="cl-side" id="clside"></aside>
    <div><div class="cl-bar"><b id="clcount"></b><select id="clsort"><option value="new">Newest first</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select></div>
      <div class="cl-note" id="clnote"></div>
      <div class="clgrid" id="clgrid"></div><div style="text-align:center;margin-top:22px"><button class="btn btn-primary" id="clmore" style="display:none"></button></div></div>
  </div>
  <div class="cl-cta"><div><h3>Have something to sell or rent out?</h3><p>Posting is free. Every ad is checked before it goes live.</p></div><a class="btn btn-gold" href="post-ad.html">+ Post your ad</a></div>
</div></section>'''
script = '''
const qs = new URLSearchParams(location.search), cat = clCat(qs.get("c"));
let sub = qs.get("s") || "", q = qs.get("q") || "", city = qs.get("city") || "", min = "", max = "";
if (cat) { document.title = cat.n + " – Classifieds | Propzoria"; $("cbc").innerHTML = " › " + esc(cat.s); $("ctitle").textContent = cat.n; $("cdesc").textContent = cat.d; }
else document.title = "Classifieds – Property, Rooms, Furniture & Services | Propzoria";
$("clq").value = q; $("clcity").value = city;
$("cltiles").innerHTML = clTiles(cat && cat.k);
function side() {
  $("clside").innerHTML = `<h4>Category</h4><a href="classifieds.html" class="${cat ? "" : "on"}">All classifieds</a>` + CL_CATS.map(c => `<a href="classifieds.html?c=${c.k}" class="${cat && c.k === cat.k ? "on" : ""}">${c.ico} ${esc(c.s)}</a>`).join("") +
    (cat ? `<h4>Type</h4><a href="#" data-s="" class="${sub ? "" : "on"}">All</a>` + cat.sub.map(s => `<a href="#" data-s="${esc(s)}" class="${s === sub ? "on" : ""}">${esc(s)}</a>`).join("") : "") +
    `<h4>Price (PKR)</h4><div class="cl-pr"><input id="clmin" type="number" placeholder="Min" value="${min}"><input id="clmax" type="number" placeholder="Max" value="${max}"></div><button class="btn btn-primary" id="clapply" style="width:100%;margin-top:8px">Apply</button>`;
  $("clside").querySelectorAll("[data-s]").forEach(a => a.onclick = e => { e.preventDefault(); sub = a.dataset.s; side(); draw(); });
  $("clapply").onclick = () => { min = $("clmin").value; max = $("clmax").value; draw(); };
}
function draw() {
  let A = clAds(cat && cat.k);
  const ex = A.length && A[0].id.startsWith("ex");
  if (sub) A = A.filter(a => a.sub === sub);
  if (city) A = A.filter(a => a.city === city);
  if (q) { const r = new RegExp(q.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\\\$&"), "i"); A = A.filter(a => r.test(a.t + " " + a.d + " " + a.sub + " " + a.area)); }
  if (min) A = A.filter(a => a.p >= +min); if (max) A = A.filter(a => a.p <= +max);
  const s = $("clsort").value; A = [...A].sort((a, b) => s === "low" ? a.p - b.p : s === "high" ? b.p - a.p : b.date.localeCompare(a.date));
  $("clcount").textContent = A.length + (A.length === 1 ? " ad" : " ads") + (sub ? " · " + sub : "") + (city ? " · " + city : "");
  $("clnote").innerHTML = ex ? "ℹ️ Ads tagged <b>Example</b> show how listings in this section look. They have no contact details and disappear as soon as real ads are published." : "";
  CLIST = A; shown = 24; more();
  const u = new URLSearchParams(); if (cat) u.set("c", cat.k); if (sub) u.set("s", sub); if (q) u.set("q", q); if (city) u.set("city", city); history.replaceState(null, "", "classifieds.html" + (u.toString() ? "?" + u : ""));
}
let CLIST = [], shown = 24;
function more() {
  $("clgrid").innerHTML = CLIST.length ? CLIST.slice(0, shown).map(clCard).join("") : `<div class="empty-g">No ads match your filters.</div>`;
  $("clmore").style.display = CLIST.length > shown ? "" : "none";
  $("clmore").textContent = `Load more (${(CLIST.length - shown).toLocaleString()} left)`;
}
$("clsort").onchange = draw; $("clmore").onclick = () => { shown += 24; more(); };
$("clgo").onclick = () => { q = $("clq").value.trim(); city = $("clcity").value; draw(); };
$("clq").onkeydown = e => { if (e.key === "Enter") $("clgo").click(); };
side(); draw();
saveSearchButton($("saveS"), () => "Classifieds: " + ([cat ? cat.s : "", sub, q, city].filter(Boolean).join(" · ") || "all"));
clLoadReal().then(r => { if (r.length) { $("cltiles").innerHTML = clTiles(cat && cat.k); draw(); } });
'''
open(R + "classifieds.html", "w").write(page("Classifieds | Propzoria", "Free classified ads for property, rooms and hostels, furniture and home services in Pakistan.", body, script, "Classifieds", extra_js=X))

# ---------- ad detail ----------
body = '''<section class="ghero-sub cl-adh"><div class="wrap">
  <div class="crumbs"><a href="index.html">Home</a> › <a href="classifieds.html">Classifieds</a> › <span id="abc"></span></div>
</div></section>
<section style="padding-top:0"><div class="wrap" id="adw"></div></section>'''
script = '''
(async function () {
const id = new URLSearchParams(location.search).get("id") || "";
let a = CL_EXAMPLES.find(x => x.id === id);
if (!a && /^c\d+$/.test(id)) { try { a = clFromApi((await api("classifieds?id=" + id.slice(1))).ad); } catch (e) {} }
if (!a) $("adw").innerHTML = `<div class="empty-g">This ad was not found or has expired. <a href="classifieds.html">Browse classifieds →</a></div>`;
else {
  const c = clCat(a.cat), ex = a.id.startsWith("ex"), pics = [a.img, ...a.imgs];
  document.title = a.t + " | Propzoria Classifieds";
  $("abc").innerHTML = `<a href="classifieds.html?c=${c.k}">${esc(c.s)}</a> › ${esc(a.sub)}`;
  const rows = c.f.filter(([k]) => a.f[k]).map(([k, n]) => `<div><span>${esc(n)}</span><b>${esc(a.f[k])}</b></div>`).join("");
  const sim = (a.real ? [] : CL_EXAMPLES).filter(x => x.cat === a.cat && x.sub === a.sub && x.id !== a.id).slice(0, 8);
  $("adw").innerHTML = `<div class="ad-lay">
    <div><div class="ad-gal"><img id="admain" src="${CL_IMG(pics[0])}" alt="${esc(a.t)}">${ex ? '<span class="cl-ex big">Example</span>' : ""}</div>
      <div class="ad-cr">Photo: Unsplash (Unsplash License)</div>${pics.length > 1 ? `<div class="ad-th">${pics.map((p, i) => `<img src="${CL_IMG(p)}" class="${i ? "" : "on"}" onclick="$('admain').src=this.src;this.parentNode.querySelectorAll('img').forEach(x=>x.classList.remove('on'));this.classList.add('on')">`).join("")}</div>` : ""}
      <div class="panel ad-box"><h3>Details</h3><div class="ad-f"><div><span>Type</span><b>${esc(a.sub)}</b></div>${rows}<div><span>Location</span><b>${esc(a.area)}, ${esc(a.city)}</b></div><div><span>Posted</span><b>${clDate(a.date)}</b></div><div><span>Ad ID</span><b>${a.id.toUpperCase()}</b></div></div>
      <h3 style="margin-top:20px">Description</h3><p>${esc(a.d)}</p></div></div>
    <aside><div class="panel ad-side"><div class="ad-p">${clPrice(a)}</div><h1>${esc(a.t)}</h1><div class="ad-loc">📍 ${esc(a.area)}, ${esc(a.city)} · ${clAgo(a.date)}</div>
      ${ex ? `<div class="cl-note" style="margin:16px 0 0">This is an <b>example ad</b> that shows how ads in ${esc(c.s)} look. It has no seller, so there are no contact details.</div><a class="btn btn-gold" style="width:100%;margin-top:14px" href="post-ad.html?c=${c.k}">+ Post a real ${esc(c.s.toLowerCase())} ad</a>`
        : `${a.status && a.status !== "active" ? `<div class="cl-note" style="margin:16px 0 0">Status: <b>${esc(a.status)}</b> — only you and the admin can see this ad until it is approved.</div>` : ""}<div class="ad-seller">Posted by <b>${esc(a.seller || "Seller")}</b></div><button class="btn btn-gold" style="width:100%;margin-top:12px" id="showph">📞 Show phone number</button><a class="btn" style="width:100%;margin-top:8px;background:#25d366;color:#fff" target="_blank" rel="noopener" href="https://wa.me/${esc(String(a.phone || "").replace(/\D/g, "").replace(/^0/, "92"))}">WhatsApp seller</a>`}</div>
      <div class="panel ad-safe"><h3>🛡️ Stay safe</h3><ul><li>Meet in a public place and inspect before paying.</li><li>Never send an advance payment or token money online to someone you have not met.</li><li>For property, check approval, ownership papers and the naksha first — see our <a href="guide.html">buyer guide</a>.</li><li>Report any ad that looks wrong.</li></ul></div></aside></div>
    ${sim.length ? `<div class="ghead" style="margin-top:34px"><h2>More in ${esc(c.s)}</h2><a href="classifieds.html?c=${c.k}">View all →</a></div><div class="clgrid">${sim.map(clCard).join("")}</div>` : ""}`;
  if (!ex) { $("adw").querySelector(".ad-side").insertAdjacentHTML("afterend", '<div class="panel" id="adlead" style="margin-top:16px"></div>'); leadForm($("adlead"), {kind: "classified", ref_id: a.id, ref_title: a.t, note: "Your message goes straight to the seller."}); }
  $("adw").querySelector(".ad-safe").insertAdjacentHTML("beforeend", reportLink({ref_id: "classified:" + a.id, ref_title: a.t}));
  if (!ex) $("adw").querySelector(".ad-safe").insertAdjacentHTML("beforebegin", `<div class="panel">${shareBar(a.t)}</div>`);
  const sp = $("showph"); if (sp) sp.onclick = () => { sp.outerHTML = `<a class="btn btn-gold" style="width:100%;margin-top:12px" href="tel:${esc(a.phone)}">📞 ${esc(a.phone)}</a>`; };
}
})();
'''
open(R + "ad.html", "w").write(page("Classified ad | Propzoria", "Classified ad details.", body, script, "Classifieds", extra_js=X))

# ---------- post ad ----------
body = '''<section class="ghero-sub"><div class="wrap">
  <div class="crumbs"><a href="index.html">Home</a> › <a href="classifieds.html">Classifieds</a> › Post an ad</div>
  <h1>Post a free classified ad</h1><p>Takes about two minutes. Every ad is reviewed before it goes live.</p>
</div></section>
<section style="padding-top:18px"><div class="wrap pa-w">
  <div class="panel"><h3>1. Choose a category</h3><div class="cltiles sm" id="pacat"></div>
  <form id="paf" style="display:none">
    <h3>2. Ad details</h3>
    <div class="pa-g"><label>Type<select id="pasub" required></select></label><label>Title<input id="pat" required maxlength="90" placeholder="e.g. 10 Marla house for rent"></label>
    <label>Price (PKR)<input id="pap" type="number" required min="0"></label><label>Price basis<select id="pau"><option value="">Total</option><option>/month</option><option>/night</option><option>/sq ft</option><option>/visit</option><option>/project</option></select></label>
    <label>City<select id="pac"><option>Lahore</option><option>Islamabad</option><option>Rawalpindi</option><option>Karachi</option><option>Faisalabad</option><option>Multan</option><option>Other</option></select></label><label>Area / society<input id="paa" required placeholder="e.g. Johar Town"></label></div>
    <div class="pa-g" id="pafields"></div>
    <label class="pa-full">Description<textarea id="pad" rows="5" required maxlength="2000" placeholder="Condition, features, what's included…"></textarea></label>
    <h3>3. Photos</h3><label class="pa-drop"><input type="file" id="paimg" accept="image/*" multiple hidden>📷 Add up to 8 photos</label><div class="pa-th" id="path"></div>
    <h3>4. Your contact</h3><div class="pa-g"><label>Name<input id="pan" required></label><label>Phone / WhatsApp<input id="paph" required pattern="[0-9+ ]{10,15}" placeholder="03xx xxxxxxx"></label></div>
    <label class="pa-chk"><input type="checkbox" required> I confirm this ad is genuine, I have the right to sell or rent it, and I agree to the posting rules.</label>
    <button class="btn btn-gold" style="margin-top:14px">Submit for review</button>
    <p class="src" id="pamsg"></p>
  </form></div>
  <aside class="panel ad-safe"><h3>Posting rules</h3><ul><li>One item or service per ad, with real photos.</li><li>Correct price and location — no "call for price".</li><li>No duplicate ads; renew instead.</li><li>Ads stay live for 30 days and can be renewed.</li><li>Fake or misleading ads are removed and the account blocked.</li></ul></aside>
</div></section>'''
script = '''
let pc = clCat(new URLSearchParams(location.search).get("c"));
$("pacat").innerHTML = CL_CATS.map(c => `<a href="#" class="cltile" data-k="${c.k}"><span class="ct-i">${c.ico}</span><b>${esc(c.s)}</b></a>`).join("");
function pickCat(c) {
  pc = c; $("pacat").querySelectorAll("a").forEach(a => a.classList.toggle("on", a.dataset.k === c.k)); $("paf").style.display = "";
  $("pasub").innerHTML = c.sub.map(s => `<option>${esc(s)}</option>`).join("");
  $("pafields").innerHTML = c.f.map(([k, n, opts]) => `<label>${esc(n)}${opts ? `<select data-k="${k}">${opts.map(o => `<option>${esc(o)}</option>`).join("")}</select>` : `<input data-k="${k}">`}</label>`).join("");
}
$("pacat").querySelectorAll("a").forEach(a => a.onclick = e => { e.preventDefault(); pickCat(clCat(a.dataset.k)); });
if (pc) pickCat(pc);
$("paimg").onchange = e => { $("path").innerHTML = [...e.target.files].slice(0, 8).map(f => `<img src="${URL.createObjectURL(f)}">`).join(""); };
loadMe().then(u => { if (u) { $("pan").value = u.name || ""; $("paph").value = u.phone || ""; } else $("pamsg").innerHTML = `You need a free account to post. <a href="login.html#register">Sign up</a> or <a href="login.html">log in</a> first.`; });
$("paf").onsubmit = async e => {
  e.preventDefault(); const btn = $("paf").querySelector("button"), msg = $("pamsg");
  if (!ME) { msg.innerHTML = `Please <a href="login.html">log in</a> or <a href="login.html#register">sign up</a> to post your ad.`; return; }
  btn.disabled = true; msg.textContent = "Posting…";
  try {
    const fields = {}; $("pafields").querySelectorAll("[data-k]").forEach(x => { if (x.value.trim()) fields[x.dataset.k] = x.value.trim(); });
    const r = await api("classifieds", {method: "POST", body: {cat: pc.k, sub: $("pasub").value, title: $("pat").value, price: $("pap").value, unit: $("pau").value, city: $("pac").value, area: $("paa").value, description: $("pad").value, phone: $("paph").value, fields}});
    const files = [...$("paimg").files].slice(0, 8);
    for (let i = 0; i < files.length; i++) { msg.textContent = `Uploading photo ${i + 1} of ${files.length}…`; await api("classifieds?img=1", {method: "POST", body: {ad_id: r.id, data: await resizeImage(files[i])}}); }
    msg.innerHTML = r.status === "active" ? `✅ Your ad is live. <a href="ad.html?id=c${r.id}">View it →</a>` : `✅ Your ad has been submitted and will go live after review. <a href="ad.html?id=c${r.id}">Preview it →</a>`;
    $("paf").reset();
  } catch (err) { msg.textContent = "⚠️ " + err.message; btn.disabled = false; }
};
'''
open(R + "post-ad.html", "w").write(page("Post a free ad | Propzoria Classifieds", "Post a free classified ad on Propzoria.", body, script, "Classifieds", extra_js=X))
print("ok")
