import os, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")) + "/"
import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shell import page
body = '''<section style="padding-top:26px"><div class="wrap"><div class="inv-bar noprint"><a href="dashboard.html#orders" class="btn btn-outline btn-sm">← Back to invoices</a> <button class="btn btn-primary btn-sm" onclick="print()">🖨 Print / Save as PDF</button></div><div id="inv" class="inv"><div class="empty-g">Loading invoice…</div></div></div></section>'''
script = '''
(async () => {
  const id = +new URLSearchParams(location.search).get("id");
  if (!(await loadMe())) { location.href = "login.html?next=" + encodeURIComponent("invoice.html?id=" + id); return; }
  let d; try { d = await api("orders?id=" + id); } catch (e) { $("inv").innerHTML = `<div class="empty-g">${esc(e.message)}</div>`; return; }
  const o = d.order, B = d.business || {}, money = n => "PKR " + (+n || 0).toLocaleString();
  const paid = o.status === "approved", tax = +o.tax || 0, sub = +o.amount, total = +(o.total || o.amount);
  const what = o.listing_title ? "For ad: " + o.listing_title : o.banner_title ? "Banner: " + o.banner_title : o.kind === "subscription" ? "Account package" : "";
  document.title = "Invoice " + (o.invoice_no || id) + " – " + (B.name || "Propzoria");
  $("inv").innerHTML = `<div class="inv-top"><div class="inv-brand"><img src="img/brand/propzoria-logo.svg" width="54" height="54" alt=""><div><b>${esc(B.name || "Propzoria")}</b>${B.address ? `<small>${esc(B.address)}</small>` : ""}${B.phone || B.email ? `<small>${esc([B.phone, B.email].filter(Boolean).join(" · "))}</small>` : ""}${B.ntn ? `<small>NTN: ${esc(B.ntn)}</small>` : ""}</div></div>
    <div class="inv-meta"><h1>${paid ? "Invoice" : "Proforma invoice"}</h1><div><span>Invoice no.</span><b>${esc(o.invoice_no || "#" + o.id)}</b></div><div><span>Date</span><b>${fmtDate(o.created_at)}</b></div>${paid && o.paid_at ? `<div><span>Paid on</span><b>${fmtDate(o.paid_at)}</b></div>` : ""}<div class="inv-st ${esc(o.status)}">${paid ? "PAID" : o.status === "rejected" ? "REJECTED" : "AWAITING PAYMENT CHECK"}</div></div></div>
    <div class="inv-to"><span>Billed to</span><b>${esc(o.agency || o.name)}</b>${o.agency ? `<small>${esc(o.name)}</small>` : ""}<small>${esc([o.email, o.phone, o.city].filter(Boolean).join(" · "))}</small></div>
    <table class="inv-t"><thead><tr><th>Description</th><th>Period</th><th style="text-align:right">Amount</th></tr></thead><tbody>
      <tr><td><b>${esc(o.plan_name || o.plan)}</b>${what ? `<br><small>${esc(what)}</small>` : ""}</td><td>${o.period_days ? o.period_days + " days" : ""}${o.starts_at ? `<br><small>${fmtDate(o.starts_at)} – ${fmtDate(o.ends_at)}</small>` : ""}</td><td style="text-align:right">${money(sub)}</td></tr></tbody>
      <tfoot><tr><td colspan="2">Subtotal</td><td>${money(sub)}</td></tr>${tax ? `<tr><td colspan="2">${esc(B.tax_label || "Tax")}${B.tax_percent ? " (" + B.tax_percent + "%)" : ""}</td><td>${money(tax)}</td></tr>` : ""}<tr class="tot"><td colspan="2">Total</td><td>${money(total)}</td></tr></tfoot></table>
    <div class="inv-pay"><span>Payment</span>${esc(o.method || "")} · Transaction ID <b>${esc(o.txn_ref || "")}</b>${o.notes ? `<br><small>Note: ${esc(o.notes)}</small>` : ""}</div>
    <p class="inv-foot">${paid ? "Thank you for your business." : "This invoice becomes final once the payment is confirmed."} This is a computer-generated document.</p>`;
})();
'''
open(ROOT + "invoice.html", "w").write(page("Invoice | Propzoria", "Invoice", body, script, "Account").replace('<title>', '<meta name="robots" content="noindex">\n<title>', 1))
print("ok")
