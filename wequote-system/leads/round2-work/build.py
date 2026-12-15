import re,openpyxl,csv,json
W='/tmp/wq/'
norm=lambda s:re.sub(r'\b(pty|ltd|the|group|commercial|interiors?|aust(ralia)?|vic|co)\b|[^a-z0-9 ]','',(s or '').lower().replace('&',' and ')).split()
dom=lambda s:re.sub(r'^(https?://)?(www\.)?','',(s or '').lower()).split('/')[0].strip()
digits=lambda s:re.sub(r'\D','',s or '')[-9:]
wb=openpyxl.load_workbook('/mnt/project-files/wequote-system/WeQuote_Operations_A-C.xlsx',read_only=True)
ex={'dom':set(),'ph':set(),'name':set()}
for t,(n,w,e,p) in {'A_Builders':(1,7,10,11),'B_Subcontractors':(1,None,7,8)}.items():
  for r in wb[t].iter_rows(min_row=5,values_only=True):
    if not r[0] or not r[1]: continue
    ex['name'].add(' '.join(norm(r[n])))
    if w is not None and r[w]: ex['dom'].add(dom(r[w]))
    if r[e] and '@' in str(r[e]): ex['dom'].add(str(r[e]).split('@')[1].lower())
    if r[p]: ex['ph'].add(digits(str(r[p])))
ex['ph'].discard('')
# BPC
bpc={}
for x in open(W+'raw1.txt').read().strip().split('|'):
  n,reg,abn=x.split('~'); bpc[n]=(reg,abn)
def findbpc(name):
  k=' '.join(norm(name))
  for n,v in bpc.items():
    if ' '.join(norm(n))==k: return n,v
  for n,v in bpc.items():
    a=norm(n);b=norm(name)
    if a and b and a[0]==b[0] and (len(a)==1 or len(b)==1 or a[1]==b[1]): return n,v
  return None,('','')
m={}
for l in open(W+'match.tsv'):
  p=l.rstrip('\n').split('\t')
  if len(p)>=2 and p[1]: m[p[1].strip()]=(p[0].strip(),p[2].strip() if len(p)>2 else '')
def first(s): return (s or '').split(',')[0].split(';')[0].strip()
B=[];XB=[];unb=[]
for l in open(W+'contacts.txt'):
  p=[x.strip() for x in l.rstrip('\n').split('|')]
  d=dom(p[0])
  if 'DROP' in l: XB.append((d,p[1] if len(p)>1 else '')); continue
  if d not in m: unb.append(d); continue
  name,note=m[d]; bn,(reg,abn)=findbpc(name)
  ph,em,ad=(p+['','',''])[1:4]
  dup=[]
  if d in ex['dom']: dup.append('domain')
  if digits(first(ph)) and digits(first(ph)) in ex['ph']: dup.append('phone')
  if ' '.join(norm(bn or name)) in ex['name']: dup.append('name')
  B.append(dict(name=bn or name,reg=reg,abn=abn,web=d,ph=first(ph),em=first(em),ad=ad,note=note,dup=dup,bpcmatch=bool(bn)))
S=[];XS=[]
for l in open(W+'subs.txt'):
  p=[x.strip() for x in l.rstrip('\n').split('|')]
  if l.startswith('DROP') or 'DROP' in p[1]: XS.append((dom(p[0].replace('DROP','')),p[-1] or p[1])); continue
  d=dom(p[0]); tr,ph,em,ad=(p+['']*5)[1:5]
  em=first(em).lstrip('%20').replace('%C3%82','')
  dup=[]
  if d in ex['dom'] or (em and em.split('@')[-1] in ex['dom'] and 'gmail' not in em): dup.append('domain')
  if digits(first(ph)) and digits(first(ph)) in ex['ph']: dup.append('phone')
  S.append(dict(web=d,tr=tr,ph=first(ph),em=em,ad=ad,dup=dup))
json.dump(dict(B=B,S=S,XB=XB,XS=XS,unb=unb),open('/tmp/wqs/data.json','w'),indent=0)
print(len(B),len(S),len(XB),len(XS),'unmatched',unb)
print('B dups',[(b['web'],b['dup']) for b in B if b['dup']])
print('B no bpc',[b['web'] for b in B if not b['bpcmatch']])
print('S dups',[(s['web'],s['dup']) for s in S if s['dup']])
import collections;print(collections.Counter(s['web'] for s in S).most_common(3),collections.Counter(s['tr'] for s in S))
