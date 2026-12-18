import re,html,json,subprocess,sys,time
def get(url):
    for t in range(4):
        r=subprocess.run(["curl","-s","-m","60",url],capture_output=True,text=True,errors="ignore")
        m=re.search(r'data-page="([^"]+)"',r.stdout)
        if m: return json.loads(html.unescape(m.group(1)))
        time.sleep(3)
    return None
out={}
for kind in ["illegal-schemes","approved-schemes","regular-schemes"]:
    d=get(f"https://lda.gop.pk/{kind}"); 
    if not d: print("fail",kind); continue
    key=[k for k,v in d["props"].items() if isinstance(v,dict) and "last_page" in v][0]
    last=d["props"][key]["last_page"]; rows=list(d["props"][key]["data"])
    for p in range(2,last+1):
        dd=get(f"https://lda.gop.pk/{kind}?page={p}")
        if dd: rows+=dd["props"][key]["data"]
        else: print("miss",kind,p)
    out[kind]=rows; print(kind,len(rows),d["props"][key]["total"], list(rows[0].keys()))
json.dump(out,open("lda.json","w"))
