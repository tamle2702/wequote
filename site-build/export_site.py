#!/usr/bin/env python3
"""Export a design-canvas page (.dc.html) to a plain static site for Cloudflare Pages.

Usage: python3 -I site-build/export_site.py website-demo/v9/V9.dc.html site   (or just run site-build/build_v8.py)
Writes site/index.html, site/assets/{template.js,logic.js,runtime.js,preact...}.
The template is parsed here (not by the browser) so <sc-for> inside <select> survives.
"""
import json, os, re, shutil, sys
from html.parser import HTMLParser

SRC, OUT = sys.argv[1], sys.argv[2]
HERE = os.path.dirname(os.path.abspath(__file__))
s = open(SRC, encoding='utf-8').read()

head_title = re.search(r'<title>(.*?)</title>', s, re.S).group(1).strip()
a, b = s.index('<helmet>'), s.index('</helmet>')
helmet = s[a + len('<helmet>'):b].strip()
xa = b + len('</helmet>'); xb = s.index('</x-dc>')
tpl_src = s[xa:xb]
m = re.search(r"<script type=\"text/x-dc\" data-dc-script data-props='(.*?)'>(.*?)</script>", s, re.S)
props_raw, logic = m.group(1), m.group(2)
import html as _h
props = json.loads(_h.unescape(props_raw))
defaults = {k: v.get('default') for k, v in props.items() if not k.startswith('$') and isinstance(v, dict)}

# html.parser lowercases names: restore camelCase seen in the source
CAMEL = {n.lower(): n for n in set(re.findall(r'\s([a-z]+[A-Z][A-Za-z]*)=', tpl_src)) | set(re.findall(r'<([a-z]+[A-Z]\w*)', tpl_src))}
VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'}

class P(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = ['#root', {}, []]; self.stack = [self.root]
    def _el(self, tag, attrs):
        d = {}
        for k, v in attrs:
            if k.startswith('hint-'):
                continue
            d[CAMEL.get(k, k)] = True if v is None else v
        return [CAMEL.get(tag, tag), d, []]
    def handle_starttag(self, tag, attrs):
        el = self._el(tag, attrs); self.stack[-1][2].append(el)
        if tag not in VOID:
            self.stack.append(el)
    def handle_startendtag(self, tag, attrs):
        self.stack[-1][2].append(self._el(tag, attrs))
    def handle_endtag(self, tag):
        t = CAMEL.get(tag, tag)
        if tag in VOID:
            return
        for i in range(len(self.stack) - 1, 0, -1):
            if self.stack[i][0] == t:
                if i != len(self.stack) - 1:
                    print('warning: unclosed', [e[0] for e in self.stack[i + 1:]], 'before </%s>' % t, file=sys.stderr)
                del self.stack[i:]
                return
        print('warning: stray </%s>' % t, file=sys.stderr)
    def handle_data(self, data):
        if data:
            self.stack[-1][2].append(data)

p = P(); p.feed(tpl_src); p.close()
if len(p.stack) != 1:
    sys.exit('template not closed: %s' % [e[0] for e in p.stack])
tree = p.root[2]

os.makedirs(os.path.join(OUT, 'assets'), exist_ok=True)
def w(name, text):
    with open(os.path.join(OUT, name), 'w', encoding='utf-8') as f:
        f.write(text)
w('assets/template.js', '/* generated from %s by site-build/export_site.py: do not edit */\nwindow.WQ_TPL=%s;\nwindow.WQ_PROPS=%s;\n'
  % (os.path.basename(SRC), json.dumps(tree, ensure_ascii=False, separators=(',', ':')), json.dumps(defaults, ensure_ascii=False)))
w('assets/logic.js', '/* generated from %s: the page logic, unchanged */\n%s\nwindow.WQComponent = Component;\n' % (os.path.basename(SRC), logic.strip()))
for f in ('runtime.js', 'wq-bridge.js', 'wq-leads.js', 'wq-v9.js', 'wq-nav.js'):
    shutil.copy(os.path.join(HERE, f), os.path.join(OUT, 'assets', f))
for f in os.listdir(os.path.join(HERE, 'vendor')):
    shutil.copy(os.path.join(HERE, 'vendor', f), os.path.join(OUT, 'assets', f))
shutil.copy(os.path.join(HERE, 'favicon.svg'), os.path.join(OUT, 'favicon.svg'))
for f in ('_headers', 'robots.txt', '404.html'):
    if os.path.exists(os.path.join(HERE, f)):
        shutil.copy(os.path.join(HERE, f), os.path.join(OUT, f))

DESC = 'WeQuote sources and compares subcontractor quotes for commercial builders in Melbourne. We chase the subbies, you get compared quotes on deadline. WeQuote. You build.'
w('index.html', f'''<!doctype html>
<html lang="en-AU">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{head_title}</title>
<meta name="description" content="{DESC}">
<meta property="og:title" content="{head_title}">
<meta property="og:description" content="{DESC}">
<meta property="og:type" content="website">
<meta name="theme-color" content="#E8262C">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
{helmet}
<style>#wq-loading{{min-height:100vh}}#wq-loading>*{{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}}</style>
</head>
<body>
<div id="app"><div id="wq-loading"><h1>WeQuote. You build.</h1><p>{DESC}</p></div></div>
<script>try{{if(!sessionStorage.getItem('wq9')&&location.hash.length<2&&!matchMedia('(prefers-reduced-motion: reduce)').matches)document.getElementById('wq-loading').style.background='#E8262C'}}catch(e){{}}</script>
<noscript><p style="padding:24px;font:16px system-ui,sans-serif">WeQuote needs JavaScript to show prices and the quote form. Email <a href="mailto:hello@wequote.com.au">hello@wequote.com.au</a> and we'll help.</p></noscript>
<script src="assets/preact.min.js"></script>
<script src="assets/hooks.umd.js"></script>
<script src="assets/compat.umd.js"></script>
<script src="assets/wq-bridge.js"></script>
<script src="assets/wq-leads.js"></script>
<script src="assets/runtime.js"></script>
<script src="assets/template.js"></script>
<script src="assets/logic.js"></script>
<script>WQRuntime.mount(window.WQComponent, window.WQ_TPL, window.WQ_PROPS, document.getElementById('app'));</script>
<script src="assets/wq-v9.js"></script>
<script src="assets/wq-nav.js"></script>
</body>
</html>
''')
print('exported', OUT, 'nodes:', sum(1 for _ in re.finditer(r'\["', json.dumps(tree))), 'defaults:', defaults)
