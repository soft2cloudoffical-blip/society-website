import os, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")) + "/"
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shell import page
body = '''<section class="auth-wrap" style="padding:48px 0"><div class="wrap" style="max-width:520px"><div class="panel" style="padding:28px" id="rbox">
  <h2>Set a new password</h2><p class="src" id="rwho">Checking your link…</p>
  <form id="fReset" style="display:none;margin-top:14px">
    <div class="field"><label>New password (min 8 characters)</label><input name="p1" type="password" minlength="8" required autocomplete="new-password"></div>
    <div class="field"><label>Type it again</label><input name="p2" type="password" minlength="8" required autocomplete="new-password"></div>
    <div class="err" id="rerr"></div>
    <button class="btn btn-primary" type="submit" style="width:100%">Save new password</button>
  </form></div></div></section>'''
script = r'''
(async () => {
  const t = new URLSearchParams(location.search).get("t") || "";
  history.replaceState(null, "", "reset.html");  // keep the one-time link out of the address bar and history
  try { const r = await api("auth?action=reset_check&t=" + encodeURIComponent(t)); $("rwho").textContent = "For the account " + r.email + "."; $("fReset").style.display = ""; }
  catch (e) { $("rwho").innerHTML = esc(e.message) + ` <a href="login.html">Ask for a new link →</a>`; return; }
  $("fReset").onsubmit = async e => {
    e.preventDefault(); const f = e.target; $("rerr").textContent = "";
    if (f.p1.value !== f.p2.value) { $("rerr").textContent = "The two passwords are not the same."; return; }
    const b = f.querySelector("button"); b.disabled = true;
    try { await api("auth?action=reset", {method: "POST", body: {token: t, password: f.p1.value}});
      $("rbox").innerHTML = `<h2>✔ Password changed</h2><p>You can now log in with your new password.</p><a class="btn btn-primary" href="login.html" style="margin-top:12px">Log in</a>`;
    } catch (x) { $("rerr").textContent = x.message; b.disabled = false; }
  };
})();
'''
open(ROOT + "reset.html", "w").write(page("Set a new password | Propzoria", "Set a new password for your Propzoria account.", body, script, ""))
print("ok")
