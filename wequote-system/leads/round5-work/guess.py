import re,sys,json,subprocess,concurrent.futures as cf
UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36'
GEN={'pty','ltd','limited','p','l','vic','victoria','aust','australia','the','co','company','group','services','service','and','construction','constructions','building','builders'}
def variants(n):
    n=n.lower().replace("'",'').replace('.','')
    n=re.sub(r'\(.*?\)','',n)
    a=re.sub(r'[^a-z0-9& ]',' ',n).split()
    outs=[]
    def j(ts): return ''.join(ts)
    t_and=[('and' if x=='&' else x) for x in a]; t_no=[x for x in a if x!='&']
    for ts in (t_no,t_and):
        outs.append(j(ts))
        core=[x for x in ts if x not in ('pty','ltd','vic','aust','australia')]
        outs.append(j(core))
        # drop trailing generic words
        k=list(core)
        while len(k)>1 and k[-1] in GEN: k=k[:-1]; outs.append(j(k))
        if '&' in a or 'and' in a:
            i=(a.index('&') if '&' in a else a.index('and'))
            if i>0: outs.append(j([x for x in a[:i]]))
    seen=[];[seen.append(o) for o in outs if o and o not in seen and len(o)>=5]
    doms=[]
    for o in seen: doms+= [o+'.com.au',o+'.com',o+'.net.au']
    return doms
def fetch(d):
    try:
        p=subprocess.run(['curl','-sL','--compressed','-A',UA,'-m','10','https://'+d],capture_output=True,timeout=14)
        return p.stdout.decode('utf8','ignore')
    except Exception: return ''
def check(row):
    t,n,abn=row
    toks=[x for x in re.sub(r'[^a-z0-9 ]',' ',re.sub(r'\(.*?\)','',n.lower().replace("'",''))).split() if x not in GEN and len(x)>=3]
    for d in variants(n):
        h=fetch(d)
        if len(h)<500: continue
        hl=re.sub(r'\s+',' ',h.lower())
        if re.search(r'domain (is )?for sale|parked|buy this domain|godaddy|sedo|hugedomains|afternic',hl[:5000]): continue
        ab=abn and (abn in re.sub(r'\D','',hl))
        ok=all(x in hl for x in toks) and toks
        title=(re.search(r'<title[^>]*>(.*?)</title>',hl) or [None,''])[1]
        intitle=sum(x in title for x in toks)
        if ab or (ok and intitle>=max(1,len(toks)-1)):
            return {'tr':t,'name':n,'abn':abn,'dom':d,'abn_on_site':bool(ab),'title':title[:120]}
    return None
rows=[l.strip().split('|') for l in open(sys.argv[1]) if l.strip()]
res=[]
with cf.ThreadPoolExecutor(32) as ex:
    for r in ex.map(check,rows):
        if r: res.append(r); print(json.dumps(r),flush=True)
json.dump(res,open(sys.argv[2],'w'))
