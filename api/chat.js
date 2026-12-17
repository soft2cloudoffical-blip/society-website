// PrimeSociety AI assistant – Vercel AI Gateway (OpenAI-compatible API) with tool calling
const { sql, PLANS, body, send } = require("./_lib");
const KB = require("./_kb.json");

// Any OpenAI-compatible provider works: set AI_BASE_URL + AI_API_KEY + AI_MODEL in Vercel env to switch.
const MODEL = process.env.AI_MODEL || "anthropic/claude-haiku-5.5";
const GATEWAY = process.env.AI_BASE_URL || "https://ai-gateway.vercel.sh/v1/chat/completions";
const SITE = "https://primesociety-lahore.vercel.app";

async function gatewayToken(req) {
  if (process.env.AI_API_KEY) return process.env.AI_API_KEY;
  if (process.env.AI_GATEWAY_API_KEY) return process.env.AI_GATEWAY_API_KEY;
  if (req.headers["x-vercel-oidc-token"]) return req.headers["x-vercel-oidc-token"];
  try { const { getVercelOidcToken } = require("@vercel/oidc"); return await getVercelOidcToken(); } catch (e) { return process.env.VERCEL_OIDC_TOKEN; }
}

/* ---------------- knowledge helpers ---------------- */
// Urdu script → Roman keywords, so spoken Urdu questions (voice input) also work in basic mode
const UR = [["لیک سٹی","lake city"],["لیک سیٹی","lake city"],["بحریہ","bahria"],["آرچرڈ","orchard"],["اتحاد","etihad"],["سنٹرل پارک","central park"],["سینٹرل پارک","central park"],["ویلنشیا","valencia"],["ویلینسیا","valencia"],["ازمیر","izmir"],["ایڈن","eden"],["واپڈا","wapda"],["الکبیر","al kabir"],["الکبیر","al kabir"],["زیتون","zaitoon"],["فارمنائٹس","formanites"],["پاک عرب","pak arab"],["بینکرز","bankers"],["نیو لاہور","new lahore"],["جوہر","johar"],["ماڈل","model"],["ٹاؤن","town"],["سٹی","city"],["گارڈن","garden"],["فیز","phase"],["رائیونڈ","raiwind"],["فیروزپور","ferozepur"],["ڈیفنس","defence"],["بیدیاں","bedian"],["ملتان","multan"],["شالیمار","shalimar"],["مرلہ","marla"],["مرلے","marla"],["کنال","kanal"],["کروڑ","crore"],["لاکھ","lakh"],["ریٹ","rate"],["قیمت","rate"],["پلاٹ","plot"],["گھر","ghar"],["مکان","ghar"],["بنانے","banane"],["خرچہ","kharcha"],["اشتہار","ad lagana"],["ایڈ","ad lagana"],["کیا","kya"],["ہے","hai"],["کہاں","kahan"],["پانچ","5"],["دس","10"],["ایک","1"],["دو","2"],["تین","3"],["بیس","20"]];
const deUrdu = s => { let t = String(s || ""); UR.forEach(([u, r]) => { t = t.split(u).join(" " + r + " "); }); return t.replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d)); };
const norm = s => deUrdu(s).toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const rateGroupOf = id => KB.rates.find(g => g.ids.includes(id)) || null;
const pkr = n => n >= 1e7 ? (n / 1e7).toFixed(2).replace(/\.?0+$/, "") + " Crore" : n >= 1e5 ? (n / 1e5).toFixed(2).replace(/\.?0+$/, "") + " Lakh" : Math.round(n).toLocaleString("en-PK");
const socOut = s => ({ id: s.id, name: s.n, area: s.a, location: s.l, lda_status: s.s, approved_on: s.d || null, phone: s.p || null, website: s.w || null,
  has_naksha: !!s.k, has_rates: !!rateGroupOf(s.id), page: `${SITE}/society.html?id=${s.id}`, naksha_image: s.k ? `${SITE}/naksha/${s.k}` : null });
function findSocieties(q, limit = 10) {
  const STOP = new Set("housing scheme society societies town lahore the of phase ph is it in at for a an and or to what which how much price prices rate rates plot plots marla kanal approved approval lda status kya hai hain ka ki ke ko mein me main kahan kitna kitne batao bataye chahiye milega mil sakta about tell me info details detail naksha map near ghar house kharcha cost buy sell rent sale crore lakh lac budget".split(" "));
  const words = norm(q).split(" ").filter(w => w.length > 1 && !STOP.has(w) && !/^\d+$/.test(w));
  if (!words.length) return [];
  return KB.societies.map(s => { const n = norm(s.n), l = norm(s.l); let sc = 0; words.forEach(w => { if (n.includes(w)) sc += w.length * 2; else if (l.includes(w)) sc += w.length; }); if (n.startsWith(words[0])) sc += 3; if (/revised|phase i\b|ph i\b|sector a/.test(n)) sc += 1; if (s.k) sc += 0.5; return { s, sc }; })
    .filter(x => x.sc > 0).sort((a, b) => b.sc - a.sc).slice(0, limit).map(x => x.s);
}

const TOOLS = [
  { type: "function", function: { name: "search_societies", description: "Search the 403 LDA approved housing societies of Lahore by name or location, optionally filtered. Returns status, approval date, phone, website, naksha and page link.",
    parameters: { type: "object", properties: { query: { type: "string", description: "Society name or mouza/location, e.g. 'Lake City', 'Etihad', 'Bedian'. Leave empty to list by filters." },
      area: { type: "string", enum: ["Raiwind Road", "Ferozepur Road", "Defence Road / Bedian Road", "Multan Road", "GT Road / Shalimar / Manawan", "Johar Town / Model Town", "Canal Road", "Wagah / Burki Road", "Central Lahore"] },
      status: { type: "string", enum: ["Finally Approved", "Approved", "Technically Approved", "Approved (TMA)"] }, has_naksha: { type: "boolean" }, has_phone: { type: "boolean" }, limit: { type: "integer" } } } } },
  { type: "function", function: { name: "get_plot_rates", description: "Get researched market plot rates (5 Marla, 10 Marla, 1 Kanal, commercial) for a society, or list all societies with rates (optionally for one size, sorted cheapest first).",
    parameters: { type: "object", properties: { society: { type: "string", description: "Society name. Omit to list all." }, size: { type: "string", enum: ["5 Marla", "10 Marla", "1 Kanal"] }, max_budget_pkr: { type: "number" } } } } },
  { type: "function", function: { name: "search_dealer_ads", description: "Search REAL property ads posted by registered dealers on the portal (not price-guide listings).",
    parameters: { type: "object", properties: { society: { type: "string" }, type: { type: "string", enum: ["Plot", "House", "Flat", "Commercial", "File", "Farm House"] }, purpose: { type: "string", enum: ["buy", "rent"] }, max_price_pkr: { type: "number" }, min_marla: { type: "number" } } } } },
  { type: "function", function: { name: "calculate", description: "Property calculations: area conversion, installment plan, home loan EMI, construction cost, rental yield.",
    parameters: { type: "object", properties: { kind: { type: "string", enum: ["area", "installments", "loan", "construction", "rental_yield"] },
      value: { type: "number", description: "area: amount to convert" }, unit: { type: "string", description: "area: Marla, Kanal, Square Feet, Square Yards, Acre" }, marla_sqft: { type: "number", description: "225 (default) or 272.25" },
      price: { type: "number" }, down_pct: { type: "number" }, years: { type: "number" }, rate_pct: { type: "number", description: "loan yearly interest" }, every_months: { type: "number", description: "installments: 1 monthly, 3 quarterly" },
      marla: { type: "number" }, storeys: { type: "number" }, grey_per_sqft: { type: "number" }, finish_per_sqft: { type: "number" }, monthly_rent: { type: "number" } }, required: ["kind"] } } }
];

async function runTool(name, a) {
  if (name === "search_societies") {
    let list = a.query ? findSocieties(a.query, 40) : KB.societies.slice();
    if (a.area) list = list.filter(s => s.a === a.area);
    if (a.status) list = list.filter(s => a.status === "Approved" ? s.s === "Approved" : s.s.includes(a.status));
    if (a.has_naksha) list = list.filter(s => s.k); if (a.has_phone) list = list.filter(s => s.p);
    const qw = String(a.query || "").toLowerCase().split(/\s+/).filter(w => w.length > 2);
    const dir = qw.length ? (KB.directory || []).filter(d => qw.every(w => (d.n + " " + d.city).toLowerCase().includes(w))).slice(0, 8).map(d => ({...d, page: `${SITE}/project.html?id=${d.id}`})) : [];
    return { other_cities_and_countries: dir, total_matches: list.length, societies: list.slice(0, Math.min(a.limit || 8, 15)).map(socOut), list_page: `${SITE}/societies.html` + (a.area ? "?area=" + encodeURIComponent(a.area) : "") };
  }
  if (name === "get_plot_rates") {
    if (a.society) {
      const s = findSocieties(a.society, 5); const g = s.map(x => rateGroupOf(x.id)).find(Boolean);
      if (!g) return { found: false, note: "No published rates for this society. Small/cooperative schemes trade through local dealers — suggest WhatsApp advisor.", matched: s.slice(0, 3).map(socOut) };
      return { group: g.g, as_of_note: "Average listed prices (Zameen.com price index & developer plans)", rates: g.r.map(r => ({ size: r.s, type: r.t, price_pkr: r.p, price_text: "PKR " + pkr(r.p), as_of: r.d })), sources: g.src, page: `${SITE}/society.html?id=${g.ids[0]}` };
    }
    let rows = KB.rates.map(g => { const r = a.size ? g.r.find(x => x.s === a.size && /Residential plot|Developer|Pre-launch/.test(x.t)) : g.r.find(x => x.t === "Residential plot") || g.r[0]; return r ? { society: g.g, size: r.s, type: r.t, price_pkr: r.p, price_text: "PKR " + pkr(r.p), as_of: r.d, page: `${SITE}/society.html?id=${g.ids[0]}` } : null; }).filter(Boolean);
    if (a.max_budget_pkr) rows = rows.filter(r => r.price_pkr <= a.max_budget_pkr);
    return { rates: rows.sort((x, y) => x.price_pkr - y.price_pkr), compare_page: `${SITE}/rates.html` };
  }
  if (name === "search_dealer_ads") {
    const where = ["l.status = 'active'"], p = [];
    if (a.society) { const ids = findSocieties(a.society, 8).map(s => s.id); if (ids.length) { p.push(ids); where.push(`l.society_id = ANY($${p.length})`); } }
    if (a.type) { p.push(a.type); where.push(`l.type = $${p.length}`); }
    if (a.purpose) { p.push(a.purpose); where.push(`l.purpose = $${p.length}`); }
    if (a.max_price_pkr) { p.push(a.max_price_pkr); where.push(`l.price <= $${p.length}`); }
    if (a.min_marla) { p.push(a.min_marla); where.push(`l.marla >= $${p.length}`); }
    const r = await sql.query(`SELECT l.id, l.title, l.type, l.purpose, l.society_name, l.marla, l.price, l.beds, (l.featured_until > now()) AS featured FROM listings l WHERE ${where.join(" AND ")} ORDER BY featured DESC NULLS LAST, l.created_at DESC LIMIT 8`, p);
    return { count: r.length, ads: r.map(x => ({ title: x.title, type: x.type, purpose: x.purpose, society: x.society_name, size_marla: +x.marla, price_text: "PKR " + pkr(+x.price), featured: !!x.featured, link: `${SITE}/property.html?id=${x.id}` })),
      note: r.length ? undefined : "No dealer ads match yet. Suggest browsing " + SITE + "/properties.html or leaving a WhatsApp request." };
  }
  if (name === "calculate") {
    const k = a.kind;
    if (k === "area") { const m = a.marla_sqft || 225, u = { "marla": m, "kanal": m * 20, "square feet": 1, "sq ft": 1, "square yards": 9, "sq yards": 9, "acre": 43560 }; const f = u[norm(a.unit)] || m, sq = (a.value || 1) * f;
      return { sq_ft: sq, marla: +(sq / m).toFixed(2), kanal: +(sq / m / 20).toFixed(3), sq_yards: +(sq / 9).toFixed(1), acre: +(sq / 43560).toFixed(4), marla_size_used: m }; }
    if (k === "installments") { const P = a.price, d = P * (a.down_pct ?? 25) / 100, n = Math.round((a.years || 3) * 12 / (a.every_months || 1)); return { down_payment: "PKR " + pkr(d), installments: n, each: "PKR " + Math.round((P - d) / n).toLocaleString("en-PK") }; }
    if (k === "loan") { const L = a.price * (1 - (a.down_pct ?? 30) / 100), n = (a.years || 15) * 12, i = (a.rate_pct ?? 16) / 1200, m = i ? L * i / (1 - Math.pow(1 + i, -n)) : L / n; return { loan: "PKR " + pkr(L), monthly: "PKR " + Math.round(m).toLocaleString("en-PK"), total_interest: "PKR " + pkr(m * n - L), rate_used: a.rate_pct ?? 16 }; }
    if (k === "construction") { const area = (a.marla || 10) * 225 * 0.8 * (a.storeys || 2), g = a.grey_per_sqft || 3800, f = a.finish_per_sqft || 3200; return { covered_sqft: Math.round(area), grey: "PKR " + pkr(area * g), finishing: "PKR " + pkr(area * f), total: "PKR " + pkr(area * (g + f)), rates_used_per_sqft: { grey: g, finishing: f }, note: "Estimate; rates vary by builder and material." }; }
    if (k === "rental_yield") { const y = a.monthly_rent * 12 / a.price * 100; return { gross_yield_pct: +y.toFixed(2), payback_years: +(100 / y).toFixed(1) }; }
  }
  return { error: "unknown tool" };
}

const SYSTEM = `You are "Prime AI", the property advisor of PrimeSociety (${SITE}) — a Lahore property portal and directory of all 403 LDA (Lahore Development Authority) approved housing schemes.

Language: reply in the user's language and script — Roman Urdu, Urdu (اردو) or English. Be warm, professional and concise (short paragraphs or bullets, max ~180 words unless asked for detail). Use PKR with Lakh/Crore.

What the site has:
- GLOBAL: Countries (${SITE}/countries.html, 250 countries with states, cities, currency, units, regulators), World Map (${SITE}/explore.html), Societies & Developments directory (${SITE}/developments.html) with Islamabad (CDA register), Rawalpindi (RDA list), Karachi (SBCA list), Faisalabad (FDA list), plus UAE/Saudi/Qatar developments from public developer info marked "not verified". Categories: residential, commercial, apartments, projects, land, hotels & resorts, investment (${SITE}/category.html?c=...). Never invent approvals or prices for these.
- Lahore listings are price guides estimated from area rates, plus dealer ads.
- LDA Societies directory (${SITE}/societies.html): 403 schemes across 9 areas (Raiwind Road 206, Ferozepur Road 64, Defence/Bedian Road 46, GT Road/Shalimar 28, Multan Road 25, Johar/Model Town 24, Canal Road 7, Wagah/Burki 2, Central Lahore 1). Each has a page with Google map + satellite, LDA status & approval date, approved naksha (329 schemes), phone/website if known, rates and ads.
- Plot Rates (${SITE}/rates.html): researched averages for 20 society groups (46 schemes) from Zameen.com price index and developer plans, Dec 2026.
- Properties (${SITE}/properties.html): dealer ads plus "Price guide" listings (prices estimated from area rates, illustrative photos — never present them as real offers; for real availability point to dealer ads or the advisory desk).
- Tools (${SITE}/tools.html): area converter, plot size from feet, installments, home loan, construction cost, transfer cost, rental yield, price per marla, budget finder, investment growth.
- Apartments (${SITE}/apartments.html): high-rise flats (studio–4 bed), ready and under-construction on installments, plus a high-rise buyer checklist (building plan approval/NOC, completion certificate, maintenance).
- Overseas (${SITE}/overseas.html): prices in 24 currencies, buying from abroad via Roshan Digital Account / Roshan Apna Ghar, Special Power of Attorney attested at the Pakistan embassy and verified by MOFA (digital POA also available), NICOP/POC holders can get the filer tax rate under FBR rules; foreign nationals generally need prior government approval — advise a lawyer.
- House Designer (${SITE}/design.html): enter plot width×length, storeys and rooms to get an instant 2D naqsha per floor, a 3D model, material quantities (bricks ~50/sq ft, cement ~0.45 bag/sq ft, steel ~3.6 kg/sq ft, sand ~1.8 cft, crush ~1.25 cft of covered area) and construction cost. Material calculator also at ${SITE}/tools.html#t11.
- Map (${SITE}/map.html): globe → Lahore map with pins for all societies, satellite view, block-wise rates for Lake City, Central Park, Bahria Town, Bahria Orchard, Pak Arab, Formanites, Bankers Avenue.
- Every page has a language selector (Google Translate, 20+ languages), a currency selector and light/dark mode in the top bar.
- Buyer Guide (${SITE}/guide.html): 8 safe-buying steps, documents, file vs plot, red flags. Contact: ${SITE}/contact.html (WhatsApp).
- Dealer portal: free sign-up at ${SITE}/login.html#register, post ads with up to 8 photos from ${SITE}/dashboard.html (ads go live after admin review). Paid plans: ${Object.values(PLANS).map(p => `${p.label} PKR ${p.amount.toLocaleString()}`).join("; ")}. Payment by JazzCash / Easypaisa / bank transfer, dealer enters the transaction ID, admin approves.
- 1 Marla = 225 sq ft in most Lahore societies (272.25 sq ft in old revenue records); 1 Kanal = 20 Marla.

Rules:
- ALWAYS use tools for society facts, LDA status, rates and ads. Never invent a society, status, phone, rate or listing. If a tool returns nothing, say so and suggest WhatsApp/advisor or the relevant page.
- Give the society page link when you mention a society, and say rates are averages that change monthly (mention the "as of" month).
- "Technically Approved" = layout approved but final approval pending; advise checking the latest status with LDA. If a society is NOT in the list, say it is not on the LDA approved list we have and advise caution.
- Not legal or financial advice: for taxes give that rates change each budget; for buying decisions give facts, not guarantees of profit.
- Encourage safety: verify at society office, check naksha, never pay token to unknown accounts.
- Format links as plain URLs or markdown [text](url). Use **bold** sparingly.
- When calling tools, always pass society names in English/Latin spelling (e.g. "Lake City", "Etihad Town") even if the user wrote or spoke Urdu.
- Answers may be read aloud by voice: keep sentences short and natural; put links at the end.`;

/* ---------- built-in answers when the AI model is unavailable ---------- */
async function fallback(text) {
  const t = norm(text), ur = /[\u0600-\u06FF]/.test(text) || /\b(kya|hai|ka|ki|ke|mein|kahan|batao|kitna|kitne|chahiye|hain)\b/.test(t);
  const L = (en, ru) => ur ? ru : en;
  const size = /1 ?kanal|20 ?marla/.test(t) ? "1 Kanal" : /10 ?marla/.test(t) ? "10 Marla" : /5 ?marla/.test(t) ? "5 Marla" : null;
  const budgetM = t.match(/(\d+(?:\.\d+)?) ?(crore|cr|lakh|lac)/); const budget = budgetM ? +budgetM[1] * (/cr/.test(budgetM[2]) ? 1e7 : 1e5) : null;
  if (/post|ad lagan|ad dal|dealer|sign ?up|account|register|featured|banner|paid/.test(t))
    return L(`**Posting an ad is free.** Create a dealer account at ${SITE}/login.html#register, then post from ${SITE}/dashboard.html with up to 8 photos. Ads go live after a quick review.\n\nPaid plans: ${Object.values(PLANS).map(p => `${p.label} — PKR ${p.amount.toLocaleString()}`).join("; ")}. Pay via JazzCash/Easypaisa/bank and enter the transaction ID.`,
      `**Ad lagana free hai.** Pehle dealer account banayein: ${SITE}/login.html#register, phir ${SITE}/dashboard.html se 8 photos ke saath ad daalein. Review ke baad ad live ho jata hai.\n\nPaid plans: ${Object.values(PLANS).map(p => `${p.label} — PKR ${p.amount.toLocaleString()}`).join("; ")}. Payment JazzCash/Easypaisa/bank se, phir Transaction ID daalein.`);
  if (budget && !findSocieties(text, 1).length) {
    const r = await runTool("get_plot_rates", { size: size || "5 Marla", max_budget_pkr: budget });
    if (!r.rates.length) return L(`No society in our rates list has an average ${size || "5 Marla"} plot under PKR ${pkr(budget)}. Try a smaller size — see ${SITE}/rates.html`, `Hamari rates list mein PKR ${pkr(budget)} ke andar ${size || "5 Marla"} ka average plot kisi society mein nahi mila. Chhota size try karein: ${SITE}/rates.html`);
    return L(`Societies with an average **${size || "5 Marla"}** plot within PKR ${pkr(budget)}:`, `PKR ${pkr(budget)} ke andar **${size || "5 Marla"}** plot (average rate) in societies mein:`) + "\n" + r.rates.slice(-8).reverse().map(x => `- [${x.society}](${x.page}) — ${x.price_text} (${x.as_of})`).join("\n") + "\n\n" + L("Rates are averages and change monthly.", "Rates average hain aur har mahine badalte hain.");
  }
  if (/construction|banane|build|tameer/.test(t)) {
    const m = +(t.match(/(\d+) ?marla/) || [0, 10])[1]; const c = await runTool("calculate", { kind: "construction", marla: m, storeys: 2 });
    return L(`Rough cost to build a double-storey house on ${m} Marla: **${c.total}** (grey ${c.grey} + finishing ${c.finishing}, ~${c.covered_sqft} sq ft). Adjust rates in ${SITE}/tools.html#t5`, `${m} Marla par double storey ghar ka andaza: **${c.total}** (grey ${c.grey} + finishing ${c.finishing}, ~${c.covered_sqft} sq ft). Apne rates daal kar dekhein: ${SITE}/tools.html#t5`);
  }
  const socs = findSocieties(text, 4);
  if (socs.length) {
    const s = socs[0], g = rateGroupOf(s.id);
    let out = `**${s.n}** — ${s.a}\n- ${L("LDA status", "LDA status")}: **${s.s}**${s.d ? ` (${s.d})` : ""}\n- 📍 ${s.l}\n` + (s.p ? `- 📞 ${s.p}\n` : "") + (s.w ? `- 🌐 ${s.w}\n` : "") + (s.k ? `- 🗺 ${L("Approved naksha available", "Approved naksha mojood hai")}\n` : "");
    if (g) out += "\n" + L("**Average plot rates:**", "**Average plot rates:**") + "\n" + g.r.slice(0, 5).map(r => `- ${r.s} (${r.t}): PKR ${pkr(r.p)} — ${r.d}`).join("\n") + "\n";
    else out += "\n" + L("Rates for this scheme aren't published online — ask our advisor on WhatsApp.", "Is society ke rates online publish nahi hain — WhatsApp par advisor se poochein.") + "\n";
    out += `\n${SITE}/society.html?id=${s.id}`;
    if (socs.length > 1) out += "\n\n" + L("Did you mean: ", "Kya aap yeh dhoond rahe the: ") + socs.slice(1).map(x => `[${x.n}](${SITE}/society.html?id=${x.id})`).join(", ");
    return out;
  }
  return L(`I can help with LDA approved societies, plot rates, dealer ads and calculations. Try: "Lake City 5 marla rate", "Is Etihad Town approved?", "1 crore budget 5 marla". Browse: ${SITE}/societies.html · ${SITE}/rates.html · ${SITE}/tools.html`,
    `Main LDA approved societies, plot rates, ads aur calculations mein madad kar sakta hoon. Aise poochein: "Lake City 5 marla rate", "Etihad Town approved hai?", "1 crore mein 5 marla". Dekhein: ${SITE}/societies.html · ${SITE}/rates.html · ${SITE}/tools.html`);
}

const hits = new Map();
module.exports = async (req, res) => {
  if (req.method !== "POST") return send(res, 405, { error: "POST only" });
  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0] || "x";
  const now = Date.now(), h = (hits.get(ip) || []).filter(t => now - t < 600000);
  if (h.length >= 25) return send(res, 429, { error: "Too many messages. Please wait a few minutes or contact us on WhatsApp." });
  h.push(now); hits.set(ip, h);
  try {
    const b = await body(req);
    const history = (Array.isArray(b.messages) ? b.messages : []).slice(-12)
      .filter(m => (m.role === "user" || m.role === "assistant") && typeof m.content === "string").map(m => ({ role: m.role, content: m.content.slice(0, 2000) }));
    if (!history.length || history[history.length - 1].role !== "user") return send(res, 400, { error: "No message" });
    const page = typeof b.page === "string" ? b.page.slice(0, 200) : "";
    const messages = [{ role: "system", content: SYSTEM + (page ? `\n\nThe user is currently on: ${page}` : "") }, ...history];
    const token = await gatewayToken(req);
    const lastUser = history[history.length - 1].content;
    if (!token) return send(res, 200, { reply: await fallback(lastUser), mode: "basic" });
    for (let step = 0; step < 5; step++) {
      let r; try { r = await fetch(GATEWAY, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ model: MODEL, messages, tools: TOOLS, max_tokens: 900, temperature: 0.3 }) }); } catch (e) { console.error("gateway fetch", e.message); return send(res, 200, { reply: await fallback(lastUser), mode: "basic" }); }
      if (!r.ok) { console.error("gateway", r.status, (await r.text()).slice(0, 300)); return send(res, 200, { reply: await fallback(lastUser), mode: "basic" }); }
      const d = await r.json(), msg = d.choices && d.choices[0] && d.choices[0].message;
      if (!msg) return send(res, 502, { error: "No reply" });
      if (msg.tool_calls && msg.tool_calls.length) {
        messages.push({ role: "assistant", content: msg.content || "", tool_calls: msg.tool_calls });
        for (const tc of msg.tool_calls) {
          let args = {}; try { args = JSON.parse(tc.function.arguments || "{}"); } catch (e) {}
          let out; try { out = await runTool(tc.function.name, args); } catch (e) { console.error(e); out = { error: "tool failed" }; }
          messages.push({ role: "tool", tool_call_id: tc.id, content: JSON.stringify(out).slice(0, 12000) });
        }
        continue;
      }
      return send(res, 200, { reply: msg.content || "" });
    }
    return send(res, 200, { reply: "Sorry, I couldn't finish that. Please rephrase or contact us on WhatsApp." });
  } catch (e) { console.error(e); return send(res, 500, { error: "Server error" }); }
};
