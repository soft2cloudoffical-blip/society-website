/* shared helpers for developer projects */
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
