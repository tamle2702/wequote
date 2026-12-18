# usage: python3 -I harvest.py TRADE URL  -> prints TRADE|domain for external links
import sys,re,subprocess,urllib.parse
tr,u=sys.argv[1],sys.argv[2]
UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36'
h=subprocess.run(['curl','-sL','--compressed','-A',UA,'--max-time','20',u],capture_output=True).stdout.decode('utf-8','ignore')
me=urllib.parse.urlparse(u).netloc.replace('www.','')
SKIP=re.compile(r'facebook|instagram|linkedin|twitter|youtube|google|yellowpages|localsearch|hipages|airtasker|oneflare|bark\.|houzz|archipro|pinterest|tiktok|wordpress|wix|apple\.com|gov\.au|wikipedia|whatsapp|truelocal|yelp|productreview|seek|gumtree|x\.com|cloudflare|gravatar|w3\.org|schema|bing|amazon|shopify|squarespace|elementor|jquery|fonts|cdn|hotfrog|startlocal|cylex|word|trustpilot|mapquest')
out=set()
for l in re.findall(r'href=["\'](https?://[^"\'\s>]+)',h):
    d=urllib.parse.urlparse(l).netloc.lower().replace('www.','').split(':')[0]
    if not d or me in d or SKIP.search(d) or not re.search(r'\.(com\.au|au|com|net|net\.au|melbourne)$',d): continue
    out.add(d)
for d in sorted(out): print(f'{tr}|{d}')
