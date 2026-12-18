import re,sys,html
def tables(path):
    h=open(path,errors='ignore').read(); h=re.sub(r'<script.*?</script>|<style.*?</style>','',h,flags=re.S)
    out=[]
    for t in re.findall(r'<table.*?</table>',h,re.S):
        rows=[]
        for r in re.findall(r'<tr[^>]*>(.*?)</tr>',t,re.S):
            c=[html.unescape(re.sub(r'<[^>]+>|\s+',' ',x)).strip() for x in re.findall(r'<t[dh][^>]*>(.*?)</t[dh]>',r,re.S)]
            if any(c): rows.append(c)
        out.append(rows)
    return out
if __name__=="__main__":
    for f in sys.argv[1:]:
        T=tables(f); print("==",f,[len(t) for t in T])
        for t in T[:3]:
            for r in t[:3]: print("  ",r[:8])
            if t: print("  ..",t[-1][:8])
