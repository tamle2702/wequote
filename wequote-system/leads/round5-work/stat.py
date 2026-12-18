import json,re,glob,collections
H=json.load(open('/tmp/wq5/held.json')); hd=set(H['dom']); hp=set(H['ph'])
JUNK=re.compile(r'yellowpages|localsearch|hipages|airtasker|oneflare|houzz|archipro|seek|gumtree|wikipedia|reddit|themeansar|linkedin|facebook|clutch|productreview|purelocal|top4|harrisonbarratt|skilledtradies|kingroyal')
rows={}
for f in sorted(glob.glob('/tmp/wq5/out*.jsonl'))+['/tmp/wq5/r.jsonl']:
    for l in open(f):
        r=json.loads(l)
        if r.get('err') or not(r.get('ph') or r.get('em')): 
            rows.setdefault(r['dom'],r); continue
        rows[r['dom']]=r
ok=collections.Counter();why=collections.Counter()
good=[]
for d,r in rows.items():
    if JUNK.search(d): why['junk']+=1; continue
    if d in hd or any(re.sub(r'\D','',p)[-9:] in hp for p in r.get('ph') or []): why['held']+=1; continue
    if r.get('err') or not(r.get('ph') or r.get('em')): why['nocontact']+=1; continue
    phs=r.get('ph') or []
    vicph=any(p.startswith('(03)') or p.startswith('04') or p.startswith('1') for p in phs)
    if (r.get('syd',0)>r.get('mel',0)+2 and r.get('vic',0)==0) or (phs and all(p[:4] in('(02)','(07)','(08)') for p in phs)): why['interstate']+=1; continue
    ok[r['tr']]+=1; good.append(r)
json.dump(good,open('/tmp/wq5/good.json','w'))
print(dict(why)); print(sorted(ok.items(),key=lambda x:-x[1]))
tot={t:H['cnt'].get(t,0)+ok.get(t,0) for t in set(H['cnt'])|set(ok)}
print('TOTAL',sorted(tot.items(),key=lambda x:-x[1]))
