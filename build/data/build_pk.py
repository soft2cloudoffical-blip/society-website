import json, re, html, sys
sys.path.insert(0, "/home/claude/pk")
from tbl import tables
P = "/home/claude/pk/"
R = "/home/claude/repo/"
CITIES = {}
for n, st, la, lo in json.load(open(R + "data/geo/cities/PK.json")):
    CITIES.setdefault(n.lower(), (n, st, la, lo))
for n, st, la, lo in [("Sheikhupura", "Punjab", 31.7131, 73.9783), ("Haroonabad", "Punjab", 29.6100, 73.1360), ("Farooqabad", "Punjab", 31.7158, 73.5965), ("Nowshera Virkan", "Punjab", 31.9629, 73.9718), ("Muridke", "Punjab", 31.8020, 74.2550)]:
    CITIES.setdefault(n.lower(), (n, st, la, lo))
ALIAS = {"dera ghazi khan": "Dera Ghazi Khan", "d.g khan": "Dera Ghazi Khan", "ahmad pur (east)": "Ahmadpur East", "ahmad pur east": "Ahmadpur East", "mandi bahauddin": "Mandi Bahauddin", "wah cantt": "Wah", "farooq abad": "Farooqabad", "khairpur tamiwali": "Khairpur Tamewah", "toba tek singh": "Toba Tek Singh", "nankana sahib": "Nankana Sahib", "haroon abad": "Haroonabad", "fort abbas": "Fort Abbas", "minchanabad": "Minchinabad"}
PARENT = {"haroon abad": "Haroonabad", "farooq abad": "Farooqabad"}
def city(name):
    k = name.lower().strip()
    k2 = ALIAS.get(k, name).lower()
    c = CITIES.get(k2) or CITIES.get(k)
    if not c and k in PARENT:
        p = CITIES[PARENT[k].lower()]; c = (name.strip().title(), p[1], p[2], p[3])
    return c
slug = lambda s: re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:60]
def ptype(n):
    if re.search(r"farm|agro", n, re.I): return "Farm housing scheme"
    if re.search(r"\bLSD\b|sub.?division", n, re.I): return "Land sub-division"
    if re.search(r"commercial", n, re.I): return "Commercial scheme"
    if re.search(r"apartment|flats|heights|residency\b", n, re.I): return "Apartment project"
    return "Housing society"
out, seen = [], set()
def add(pref, n, cityname, auth, status, ok, loc="", area="", src="", srcN="", typ=None, g=None, extra=None):
    n = re.sub(r"\s+", " ", html.unescape(n)).strip(" .,")
    n = n.replace("â€œ", "").replace("â€\x9d", "").replace("“", "").replace("”", "")
    if not n or len(n) < 3: return
    key = (cityname.lower(), re.sub(r"[^a-z0-9]", "", n.lower()), ok)
    if key in seen: return
    seen.add(key)
    c = city(cityname)
    st = c[1] if c else ""
    if not g: g = [c[2], c[3], 3] if c else None
    if not g: print("no city", cityname); return
    i = pref + "-" + slug(n)
    j, k = i, 2
    while j in ids: j = f"{i}-{k}"; k += 1
    ids.add(j)
    d = dict(id=j, n=n, city=c[0] if c else cityname, st8=st, cc="PK", type=typ or ptype(n), auth=auth, status=status, ok=ok, loc=loc.strip(" ,."), area=area, g=g, src=src, srcN=srcN)
    if extra: d.update(extra)
    out.append(d)
ids = set()
# existing ids to avoid clashes
exist = open(R + "data/directory.js").read()
for m in re.finditer(r'"id":"([^"]+)"', exist): ids.add(m.group(1))
EXIST_NAMES = set(re.sub(r"[^a-z0-9]", "", m.group(1).lower()) for m in re.finditer(r'"n":"([^"]+)"', exist))

# ---------- LDA (Lahore division) ----------
L = json.load(open(P + "lda.json"))
SRC_L = "https://lda.gop.pk/illegal-schemes"
for r in L["illegal"]:
    loc = r.get("location") or ""
    cn = next((x for x in ["Kasur", "Sheikhupura", "Nankana Sahib", "Muridke", "Raiwind", "Pattoki", "Chunian"] if x.lower() in loc.lower()), "Lahore")
    add("lda-il", r["scheme_name"], cn, "LDA", "Illegal (LDA list)", -1, loc, "", SRC_L, "LDA — Illegal private housing schemes (checked Dec 2026)", extra={"zone": f"{r.get('directorate') or ''} Zone {r.get('zone') or ''}".strip()})
socs = open(R + "data.js").read()
SOC_NAMES = set(re.sub(r"[^a-z0-9]", "", m.group(1).lower()) for m in re.finditer(r'"n":"([^"]+)"', socs))
newap = 0
for r in L["approved"]:
    nm = re.sub(r"â€œ|â€\x9d|[“”]", "", r["scheme_name"])
    if re.sub(r"[^a-z0-9]", "", nm.lower()) in SOC_NAMES: continue
    loc = r.get("location") or r.get("mauza") or ""
    cn = next((x for x in ["Kasur", "Sheikhupura", "Nankana Sahib"] if x.lower() in loc.lower()), "Lahore")
    st = r.get("approval_stage") or "Approved"
    extra = {"dt": r.get("date_of_approval") or ""}
    if r.get("residential_plots"): extra["plots"] = f'{r["residential_plots"]} residential · {r.get("commercial_plots") or 0} commercial'
    add("lda-ap", nm, cn, "LDA", st + " (LDA list)", 1, loc, (r.get("approved_area") or "") + (" kanal" if r.get("approved_area") else ""), "https://lda.gop.pk/approved-schemes", "LDA — Approved private housing schemes (checked Dec 2026)", extra=extra); newap += 1
for r in L["regular"]:
    mc = r.get("map_center") or {}
    g = [round(mc["lat"], 5), round(mc["lng"], 5), 1] if mc.get("lat") else None
    add("lda-rs", r["scheme_name"], "Lahore", "LDA", "LDA scheme (developed by LDA)", 1, "Lahore", (r.get("area") or "") + " kanal", "https://lda.gop.pk/regular-schemes", "LDA — Regular schemes developed by LDA (checked Dec 2026)", typ="Housing scheme (government)", g=g, extra={"plots": f'{r.get("no_of_residential_plots") or 0} residential · {r.get("no_of_commercial_plots") or 0} commercial'})

# ---------- GDA Gujranwala ----------
G = json.load(open(P + "gda.json"))
for r in G["A"]:
    if len(r) < 4: continue
    n, loc, st = r[1], r[2], r[3]
    area = re.search(r"([\d.,]+)\s*-?\s*Kanal", " ".join(r[4:5]) or "", re.I)
    ban = re.search(r"ban on sale", n, re.I)
    n2 = re.sub(r"\(Ban on sale,? ?purchase of plots\)|&\s*Illegal Extension", "", n, flags=re.I).strip()
    cn = "Wazirabad" if "wazirabad" in loc.lower() else ("Kamoke" if "kamok" in loc.lower() else "Gujranwala")
    status = "Approved (GDA list)" + (" · illegal extension" if "illegal extension" in n.lower() else "") + (" · ban on sale/purchase of plots" if ban else "")
    add("gda", n2, cn, "GDA", status, 0 if ban else 1, loc, (area.group(1) + " kanal") if area else "", "https://gda.punjab.gov.pk/system/files/Approved.pdf", "GDA — Approved housing schemes, District Gujranwala & Wazirabad (checked Dec 2026)")
for r in G["I"]:
    if len(r) < 3: continue
    teh, n = r[1], r[2]
    nm = re.split(r",", n)[0]; loc = n[len(nm):].strip(" ,") or teh
    cn = "Wazirabad" if "wazirabad" in teh.lower() else ("Kamoke" if "kamok" in teh.lower() else ("Nowshera Virkan" if "nowshera" in teh.lower() else "Gujranwala"))
    if re.match(r"un-?named|land sub[- ]?divi?s", nm, re.I):
        rest = re.sub(r"^(un-?named housing scheme|land sub[- ]?divi?si?on)\s*,?\s*(located\s*(at)?)?\s*", "", n, flags=re.I).strip(" ,")
        kind = "Unnamed land sub-division" if re.match(r"land", nm, re.I) else "Unnamed housing scheme"
        nm = kind + (" — " + rest[:70] if rest else ""); loc = rest or teh
    add("gda-il", nm, cn, "GDA", "Illegal / unauthorised (GDA list)", -1, loc + (", " + teh if teh and teh not in loc else ""), (r[3] + " kanal") if len(r) > 3 and re.match(r"^[\d.]+$", r[3] or "") else "", "https://gda.punjab.gov.pk/system/files/Illegal%20housing%20Scheme.pdf", "GDA — Unauthorised housing schemes, District Gujranwala (checked Dec 2026)")

# ---------- MDA Multan (secondary copy) ----------
for l in open(P + "mda.tsv"):
    z, n, mz, rd, ar = l.rstrip("\n").split("\t")
    add("mda", n, "Multan", "MDA", "Listed as MDA-approved · verify with MDA", 1, f"Mouza {mz}, {rd} ({z} Zone)", ar + " kanal", "https://mda.punjab.gov.pk/housing-schemes", "MDA approved list (Nov 2024 copy via raabty.com; MDA site not reachable for direct check)")

# ---------- QDA Quetta ----------
for l in open(P + "qda_appr.txt"):
    n, f = l.rstrip("\n").split("|")
    add("qda", n, "Quetta", "QDA", "NOC approved (QDA list)", 1, "Quetta", "", "https://qda.gob.pk/img/scheme_lists/approved_scheme.pdf", "QDA — Approved private housing schemes (checked Dec 2026)", extra={"file": f})
for l in open(P + "qda_ill.txt"):
    n, loc = (l.rstrip("\n").split("|") + [""])[:2]
    add("qda-il", n, "Quetta", "QDA", "Illegal (QDA list, Dec 2024)", -1, (loc + ", Quetta") if loc else "Quetta", "", "https://qda.gob.pk/img/scheme_lists/illegal_scheme_list.pdf", "QDA — Illegal private housing schemes (dated 9-12-2024)")
import pdfplumber
with pdfplumber.open(P + "qda_under.pdf") as p:
    for pg in p.pages:
        for t in pg.extract_tables():
            for r in t:
                r = [re.sub(r"\s+", " ", (c or "")).strip() for c in r]
                if r and re.match(r"^\d+$", r[0]) and len(r) >= 8:
                    ar = r[7] if re.match(r"^[\d.]+$", r[7]) else ""
                    add("qda-up", r[1], "Quetta", "QDA", "Under process · NOC " + (r[6] or "not issued").lower(), 0, r[3], (ar + " acres") if ar else "", "https://qda.gob.pk/img/scheme_lists/under%20process.pdf", "QDA — Housing schemes under process (checked Dec 2026)")

# ---------- CDA Islamabad: illegal + commercial ----------
def lines(f):
    h = open(f, errors="ignore").read(); t = re.sub(r"<script.*?</script>|<style.*?</style>", "", h, flags=re.S); t = html.unescape(re.sub(r"<[^>]+>", "\n", t))
    return [x.strip() for x in t.split("\n") if x.strip()]
Lc = lines(P + "cda_illegal-housing-schemes.html")
i = Lc.index("Search illegal housing schemes"); zone = ""
started = False
for x in Lc[i:]:
    if re.match(r"^Zone \d$", x): zone = x; started = True; continue
    if re.match(r"^\d+$", x) or not started: continue
    if x.startswith("Together, let"): break
    nm, _, loc = x.partition(",")
    add("cda-il", nm, "Islamabad", "CDA", "Illegal (CDA list)", -1, (loc.strip() + ", " if loc else "") + zone, "", "https://www.cda.gov.pk/public/illegal-housing-schemes", "CDA — Illegal private housing schemes (checked Dec 2026)")
Lc = lines(P + "cda_commercial-schemes.html")
for k, x in enumerate(Lc):
    if k + 9 < len(Lc) and Lc[k + 1] == "Zone:":
        lop, noc = Lc[k + 7].replace("LOP: ", ""), Lc[k + 8].replace("NOC: ", "")
        add("cda-cm", x, "Islamabad", "CDA", f"LOP: {lop} · NOC: {noc}", 1 if noc == "Issued" else 0, f"{Lc[k+2].strip(' |')}, {Lc[k+4].strip(' |')}", Lc[k + 6].lower(), "https://www.cda.gov.pk/public/commercial-schemes", "CDA — Private commercial schemes (checked Dec 2026)", typ="Commercial scheme")

# ---------- SBCA Karachi: public-sale housing projects 2021–2026 + registered lessors ----------
for y in range(2021, 2027):
    for t in tables(P + f"sbca_{y}.html"):
        for r in t:
            if len(r) >= 6 and re.match(r"^\d+$", r[0]):
                loc = r[1]
                cn = "Hyderabad" if "hyderabad" in loc.lower() else "Karachi"
                add("sbca", r[5].title(), cn, "SBCA", f"Public-sale NOC issued {r[4]} (SBCA)", 1, loc, "", f"https://sbca.gos.pk/housing-Year-{y}", f"SBCA — Public sale projects (housing schemes), year {y}", extra={"dev": r[2], "noc": r[3]})
for kind, lab in [("Cooperative", "Cooperative housing society"), ("Private", "Private society")]:
    for t in tables(P + f"sbca_{kind}.html"):
        for r in t:
            if len(r) >= 2 and re.match(r"^\d+$", r[0]):
                add("sbca-ls", r[1], "Karachi", "SBCA", "Registered lessor with SBCA", 0, "Karachi", "", f"https://sbca.gos.pk/home/GetLessorStatus/{kind}", f"SBCA — Registered lessors: {lab.lower()}s (checked Dec 2026)", typ="Cooperative housing society" if kind == "Cooperative" else "Housing society")

# ---------- PHATA: government housing schemes across Punjab ----------
KW = re.compile(r"ADS|STS|Scheme|Quarters|Colony|Flats|Housing|Garden|Town|Apartments|Abadi", re.I)
for reg in ["lahore", "rawalpindi", "faisalabad", "multan", "bahawalpur", "bhakkar"]:
    Lp = lines(P + f"phata_{reg}.html")
    h = f"{reg.title()} Region Schemes"; i = len(Lp) - 1 - Lp[::-1].index(h)
    cur = None
    for x in Lp[i + 1:]:
        if x == "Follow Us": break
        if not KW.search(x) and city(x): cur = x; continue
        cn = None
        tail = x.split(",")[-1].strip() if "," in x else ""
        if tail and city(tail): cn = city(tail)[0]
        for cand in ([] if cn else sorted(CITIES.keys(), key=len, reverse=True)):
            if cand in ("model town", "township", "garden town", "cantt"): continue
            if re.search(r"\b" + re.escape(cand) + r"\b", x.lower()): cn = CITIES[cand][0]; break
        for a, b in list(ALIAS.items()) + [(k, k.title()) for k in PARENT]:
            if not cn and a in x.lower(): cn = b
        cn = cn or cur or reg.title()
        add("phata", x, cn, "PHATA", "Government scheme (PHATA)", 1, f"{cn}, Punjab", "", f"https://phata.punjab.gov.pk/{reg}-region-schemes", "Punjab Housing & Town Planning Agency — region-wise schemes (checked Dec 2026)", typ="Housing scheme (government)")

json.dump(out, open(P + "pk_new.json", "w"), ensure_ascii=False)
from collections import Counter
print(len(out), "new ap lahore", newap)
print(Counter((d["auth"], d["ok"]) for d in out))
print(Counter(d["city"] for d in out).most_common(40))

# ================= round 2 =================
# Peshawar (KP Urban Policy & Planning Unit, Peshawar Land Use Plan 2020)
for l in open(P + "pesh.tsv"):
    k, n, rd, ar, own = l.rstrip("\n").split("\t")
    add("pesh" if k == "A" else "pesh-un", n, "Peshawar", "PDA", ("Approved" if k == "A" else "Un-approved") + " (Peshawar Land Use Plan 2020)", 1 if k == "A" else -1, rd, (ar + " kanal") if ar else "", "https://urbanpolicyunit.gkp.pk/wp-content/uploads/2020/07/PESHAWAR-LAND-USE-PLAN-final-final-final.pdf", "KP Urban Policy & Planning Unit — Peshawar Land Use Plan (2020), tables 4-8 and 4-9", typ="Housing scheme (government)" if own == "Government" else None)
# Bahawalpur (Auditor General of Pakistan special study, MC Bahawalpur, 2009-19)
B = json.load(open(P + "ext/bwp.json"))
for r in B["A"]:
    if len(r) < 7: continue
    full = r[1]; nm = full.split(",")[0]; loc = full[len(nm):].strip(" ,")
    kind = "Land sub-division" if "Land" in (r[3] or "") else None
    add("bwp", nm, "Bahawalpur", "MC Bahawalpur", "Approved " + (r[6] or "") + " (per AGP audit 2009-19)", 1, loc, f"{r[4]} kanal {r[5]} marla" if r[4] else "", "https://agp.gov.pk/SiteImage/Policy/special%20study%20report%20on%20establishment%20of%20housing%20colonies%20munciplal%20corporation%20bahawalpur.pdf", "Auditor General of Pakistan — Special study on private housing schemes, MC Bahawalpur (2009-19), Annexure-A", typ=kind)
for r in B["B"]:
    if len(r) != 6 or not re.search(r"Land|Housing", (r[2] or "") + (r[3] or "")): continue
    full = r[1]; nm = full.split(",")[0]; loc = full[len(nm):].strip(" ,")
    add("bwp-un", nm, "Bahawalpur", "MC Bahawalpur", "Un-approved (per AGP audit 2009-19)", -1, loc, f"{r[4]} kanal {r[5]} marla" if r[4] else "", "https://agp.gov.pk/SiteImage/Policy/special%20study%20report%20on%20establishment%20of%20housing%20colonies%20munciplal%20corporation%20bahawalpur.pdf", "Auditor General of Pakistan — Special study on private housing schemes, MC Bahawalpur (2009-19), Annexure-B", typ="Land sub-division" if "Land" in (r[3] or "") else None)
# FGEHA federal government schemes
for l in open(P + "fgeha.tsv"):
    n, cn, loc, st = l.rstrip("\n").split("\t")
    add("fgeha", n, cn, "FGEHA", st, 1, loc, "", "https://www.fgeha.gov.pk/ongoing-plot-projects/", "Federal Government Employees Housing Authority — projects (checked Dec 2026)", typ="Apartment project" if "apartments" in st else "Housing scheme (government)")
# GDA approved land sub-divisions
for t in tables(P + "gda_lsd.html"):
    for r in t:
        if len(r) >= 7 and re.match(r"^\d+$", r[0]):
            ar = re.search(r"([\d.]+)\s*-?\s*Kanal", r[3], re.I)
            cn = "Wazirabad" if "wazirabad" in r[4].lower() else ("Kamoke" if "kamok" in r[4].lower() else "Gujranwala")
            add("gda-lsd", r[1].title() if r[1].isupper() else r[1], cn, "GDA", "Approved land sub-division (GDA)", 1, r[4], (ar.group(1) + " kanal") if ar else "", "https://gda.punjab.gov.pk/approved-land-sub-division", "GDA — Approved land sub-divisions (checked Dec 2026)", typ="Land sub-division")
# SBCA public-sale projects 2010-2026 (buildings, apartments, housing)
SINDH = ["Hyderabad", "Sukkur", "Larkana", "Nawabshah", "Jamshoro", "Thatta", "Mirpur Khas"]
for y in range(2010, 2027):
    for t in tables(P + f"sbcay_{y}.html"):
        for r in t:
            if len(r) >= 5 and re.match(r"^\d+$", r[0]):
                loc = r[1]; nm = r[-1]; dt = r[4] if len(r) >= 6 else str(y)
                cn = next((c for c in SINDH if c.lower() in loc.lower()), "Karachi")
                if not nm or nm.lower() in ("-", "n/a"): continue
                add("sbca-ps", nm.title() if nm.isupper() else nm, cn, "SBCA", f"Public-sale NOC issued {dt} (SBCA)", 1, loc, "", f"https://sbca.gos.pk/Year-{y}", f"SBCA — Public sale projects, year {y}", typ="Apartment project" if not re.search(r"town|city|villas|bungalow|housing|garden|homes|enclave", nm, re.I) else None, extra={"dev": r[2], "noc": r[3]})

json.dump(out, open(P + "pk_new.json", "w"), ensure_ascii=False)
print("round2 total", len(out))
print(Counter((d["auth"], d["ok"]) for d in out))
print(len(set(d["city"] for d in out)), "cities")
