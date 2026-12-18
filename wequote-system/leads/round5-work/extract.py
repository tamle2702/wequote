# usage: python3 -I extract.py cands.txt out.jsonl
import sys,re,json,html,concurrent.futures as cf,urllib.request,urllib.parse,ssl
UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36'
ctx=ssl.create_default_context()
import subprocess
def get(u,t=15):
    try:
        p=subprocess.run(['curl','-sL','--compressed','-A',UA,'-H','Accept-Language: en-AU','--max-time',str(t),'-w','\n%{url_effective} %{http_code}',u],capture_output=True,timeout=t+5)
        out=p.stdout.decode('utf-8','ignore'); body,_,tail=out.rpartition('\n'); eff,_,code=tail.rpartition(' ')
        if not code.startswith('2') or len(body)<200: return None,''
        return eff,body[:600000]
    except Exception: return None,''
PH=re.compile(r'(?<![\d])(?:\+?61[\s.-]?|\(?0)([2378])\)?[\s.-]?(\d{4})[\s.-]?(\d{4})(?![\d])|(?<![\d])(1[38]00)[\s.-]?(\d{3})[\s.-]?(\d{3})(?![\d])|(?<![\d])(?:\+?61[\s.-]?|0)(4\d{2})[\s.-]?(\d{3})[\s.-]?(\d{3})(?![\d])')
EM=re.compile(r'[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}')
ST=re.compile(r'\b(VIC|Victoria|NSW|New South Wales|QLD|Queensland|SA|WA|TAS|ACT|NT)\b[ ,]*(\d{4})?')
BAD={'0412345678','0400000000','0398765432','1234567890','0390000000','0412 345 678'}
def phones(t):
    out=[]
    for m in PH.finditer(t):
        g=m.groups()
        if g[0]: p=f'(0{g[0]}) {g[1]} {g[2]}'
        elif g[3]: p=f'{g[3]} {g[4]} {g[5]}'
        else: p=f'0{g[6][0:3]} {g[7]} {g[8]}'.replace('0'+g[6][0:3],'0'+g[6]) if False else f'0{g[6]} {g[7]} {g[8]}'
        d=re.sub(r'\D','',p)
        if d in BAD or len(set(d[2:]))<3: continue
        if p not in out: out.append(p)
    return out
def text(h):
    h=re.sub(r'(?is)<(script|style|noscript)[^>]*>.*?</\1>',' ',h)
    return html.unescape(re.sub(r'<[^>]+>',' ',h))
def emails(h,dom):
    es=[]
    for e in EM.findall(html.unescape(h)):
        e=e.strip('.').lower()
        if re.search(r'\.(png|jpg|jpeg|gif|webp|svg|css|js)$|sentry|wixpress|example\.|domain\.com|yourdomain|email\.com|@2x|godaddy|wordpress|schema\.org',e): continue
        if e not in es: es.append(e)
    own=[e for e in es if e.split('@')[1].replace('www.','').endswith(dom.split('.')[0]+'.'+'.'.join(dom.split('.')[1:])) or dom.split('.')[0] in e.split('@')[1]]
    gen=[e for e in es if re.search(r'@(gmail|outlook|hotmail|bigpond|yahoo|icloud|live)\.',e)]
    return own or gen
def title(h):
    m=re.search(r'(?is)<meta[^>]+property=["\']og:site_name["\'][^>]+content=["\']([^"\']+)',h) or re.search(r'(?is)<title[^>]*>(.*?)</title>',h)
    return html.unescape(re.sub(r'\s+',' ',m.group(1))).strip()[:120] if m else ''
def one(line):
    tr,dom=line.split('|')[:2]; dom=dom.strip().lower().replace('www.','')
    url,h=get('https://'+dom)
    if not h: url,h=get('https://www.'+dom)
    if not h: url,h=get('http://'+dom)
    if not h: return dict(tr=tr,dom=dom,err='site failed')
    pages=[h]
    links=re.findall(r'href=["\']([^"\'#]*(?:contact|about)[^"\']*)["\']',h,re.I)
    seen=set()
    for l in links[:6]:
        u=urllib.parse.urljoin(url,l)
        if dom.split('.')[0] not in u or u in seen: continue
        seen.add(u); _,h2=get(u)
        if h2: pages.append(h2)
        if len(pages)>=3: break
    allh=' '.join(pages); t=text(allh)
    tel=[re.sub(r'\D','',x) for x in re.findall(r'href=["\']tel:([^"\']+)',allh,re.I)]
    ph=phones(' '.join(tel)+' '+t)
    sts=[(m.group(1),m.group(2)) for m in ST.finditer(t)]
    vic=sum(1 for s,p in sts if s in('VIC','Victoria') or (p and p[0]=='3'))
    oth=sum(1 for s,p in sts if s not in('VIC','Victoria') and not(p and p[0]=='3') and s not in('SA','WA','ACT','NT'))+sum(1 for s,p in sts if s in('SA','WA','ACT','NT','TAS') and p)
    addr=''
    m=re.search(r'([0-9][^\n]{0,80}?\b(?:VIC|Victoria)\b,?\s*3\d{3})',t)
    if m: addr=re.sub(r'\s+',' ',m.group(1)).strip()[-90:]
    kw=t.lower()
    return dict(tr=tr,dom=dom,name=title(h),ph=ph[:3],em=emails(allh,dom)[:3],addr=addr,vic=vic,oth=oth,
        comm=('commercial' in kw),resi=kw.count('residential')+kw.count('homeowner')+kw.count('your home'),
        mel=kw.count('melbourne'),syd=kw.count('sydney')+kw.count('brisbane')+kw.count('perth')+kw.count('adelaide'))
lines=[l.strip() for l in open(sys.argv[1]) if '|' in l]
with cf.ThreadPoolExecutor(24) as ex, open(sys.argv[2],'a') as f:
    for r in ex.map(one,lines): f.write(json.dumps(r)+'\n'); f.flush()
