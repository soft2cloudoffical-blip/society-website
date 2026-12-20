import os, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")) + "/"
import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shell import page
body = '''<section class="ghero-sub"><div class="wrap"><div class="crumbs"><a href="index.html">Home</a> › Pricing</div>
  <h1>Packages for agents, dealers &amp; developers</h1><p>Start free. Upgrade when you need more live ads, featured placement and leads.</p></div></section>
<section style="padding-top:18px"><div class="wrap">
  <div class="role-tabs" id="rt"></div>
  <div class="pkgs big" id="pp"><div class="empty-g">Loading packages…</div></div>
  <div class="ghead" style="margin-top:34px"><h2>One-off boosts</h2></div><div class="pkgs" id="boosts"></div>
  <div class="panel" style="margin-top:28px"><h3>How payment works</h3><ol class="howpay"><li>Choose a package in <b>My Account → Plans &amp; Billing</b>.</li><li>Pay by JazzCash, Easypaisa or bank transfer and enter the transaction ID.</li><li>We check the payment and activate your package — you get an invoice for your records.</li></ol><p class="src" id="payNote"></p></div>
</div></section>'''
script = '''
let role = new URLSearchParams(location.search).get("role") || "dealer";
const RN = {agent: "Agents", dealer: "Dealers & agencies", developer: "Developers", buyer: "Owners & buyers"};
loadPlans().then(() => {
  const draw = () => {
    $("rt").innerHTML = Object.entries(RN).map(([k, v]) => `<button class="${k === role ? "on" : ""}" onclick="role='${k}';history.replaceState(null,'','pricing.html?role=${k}');draw()">${v}</button>`).join("");
    const subs = PLAN_LIST.filter(p => p.kind === "subscription" && (!p.audience.length || p.audience.includes(role)));
    $("pp").innerHTML = subs.map(p => `<div class="pkg"><b>${esc(p.name)}</b><big>${p.price ? "PKR " + p.price.toLocaleString() + `<small>/${p.period_days === 30 ? "month" : p.period_days + " days"}</small>` : "Free"}</big>
      <p class="src">${esc(p.description || "")}</p><ul>${(p.perks || []).map(x => `<li>${esc(x)}</li>`).join("")}</ul>
      <a class="btn ${p.price ? "btn-gold" : "btn-outline"}" href="${p.price ? "dashboard.html#billing" : "login.html?role=" + role + "#register"}">${p.price ? "Choose " + esc(p.name) : "Start free"}</a></div>`).join("");
    $("boosts").innerHTML = PLAN_LIST.filter(p => p.kind !== "subscription" && (role !== "buyer" || p.kind !== "banner")).map(p => `<div class="pkg"><b>${esc(p.name)}</b><big>PKR ${p.price.toLocaleString()}</big><p class="src">${esc(p.description || "")}</p><a class="btn btn-outline" href="dashboard.html#promote">Buy</a></div>`).join("");
  };
  window.draw = draw; draw();
  $("payNote").textContent = PAYMENT ? (TAX.percent ? `Prices exclude ${TAX.percent}% ${TAX.label}.` : "") : "Online payment is opening soon — contact us to activate a package today.";
}).catch(() => { $("pp").innerHTML = `<div class="empty-g">Packages could not be loaded. Please try again.</div>`; });
'''
open(ROOT + "pricing.html", "w").write(page("Pricing – packages for agents, dealers & developers | Propzoria", "Free and paid packages for property agents, dealers and developers on Propzoria.", body, script, "About"))
print("ok")
