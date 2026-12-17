/* ============ PORTAL SETTINGS – edit payment details & prices here ============ */
const PAYMENT = {
  jazzcash: { title: "PrimeSociety", number: "0300 1234567" },
  easypaisa: { title: "PrimeSociety", number: "0300 1234567" },
  bank: { bank: "Meezan Bank", title: "PrimeSociety", iban: "PK00 MEZN 0000 0000 0000 0000" }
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
async function loadMe() { try { ME = (await api("auth?action=me")).user } catch (e) { ME = null } return ME; }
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
    beds: l.beds, baths: l.baths, title: l.title, img: l.images && l.images.length ? imgUrl(l.images[0]) : img(TYPE_IMG[l.type] || "plot", l.id),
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
