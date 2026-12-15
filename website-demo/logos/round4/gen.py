R='#E8262C';INK='#1A1A1A';BL='#FFD9D7'
def bub(x,y,w,h,r,tx,tw=22,th=22,fill=R,extra=''):
    # rounded rect with tail at bottom starting at tx
    return (f'<path {extra} fill="{fill}" d="M{x+r},{y} H{x+w-r} Q{x+w},{y} {x+w},{y+r} V{y+h-r} Q{x+w},{y+h} {x+w-r},{y+h} '
            f'H{tx+tw} L{tx},{y+h+th} V{y+h} H{x+r} Q{x},{y+h} {x},{y+h-r} V{y+r} Q{x},{y} {x+r},{y} Z"/>')
def word(x,y,size,c1=INK,c2=R,anchor='start'):
    return f'<text x="{x}" y="{y}" font-family="PJ" font-weight="800" font-size="{size}" letter-spacing="-1" text-anchor="{anchor}"><tspan fill="{c1}">We</tspan><tspan fill="{c2}">Quote</tspan></text>'
tick=lambda x,y,s,c='#fff',w=11:f'<path d="M{x},{y} l{0.32*s},{0.3*s} l{0.62*s},{-0.62*s}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
# A: tick bubble + wordmark
def markA(c=R,tc='#fff'): return bub(0,0,110,90,26,22,fill=c)+tick(28,46,64,tc,12)
def A(dark=False):
    return f'<svg viewBox="0 0 560 130">{markA(("#fff" if dark else R),(R if dark else "#fff"))}<g transform="translate(130,0)">{word(0,80,72,("#fff" if dark else INK),("#fff" if dark else R))}</g></svg>'
# B: Q as speech bubble ring
def qring(cx,cy,r,c=R,sw=17):
    return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="{c}" stroke-width="{sw}"/><path d="M{cx+r*0.45},{cy+r*0.72} L{cx+r*1.15},{cy+r*1.2} L{cx+r*0.85},{cy+r*0.45} Z" fill="{c}"/>'
def B(dark=False):
    c=("#fff" if dark else R)
    return (f'<svg viewBox="0 0 560 130"><text x="0" y="86" font-family="PJ" font-weight="800" font-size="80" letter-spacing="-1" fill="{c}">We</text>'
            f'{qring(167,58,31,c,15)}<text x="214" y="86" font-family="PJ" font-weight="800" font-size="80" letter-spacing="-1" fill="{c}">uote</text></svg>')
# C: three quotes -> one (stacked bars)
def markC(dark=False):
    a=("rgba(255,255,255,.35)" if dark else "#F2F2F2");b=("rgba(255,255,255,.65)" if dark else BL);c=("#fff" if dark else R);t=(R if dark else "#fff")
    return (bub(0,0,74,26,13,10,10,9,a)+bub(10,34,92,26,13,20,10,9,b)+bub(20,68,108,40,18,34,16,16,c)+tick(52,89,30,t,8))
def C(dark=False):
    return f'<svg viewBox="0 0 560 130">{markC(dark)}<g transform="translate(150,0)">{word(0,82,72,("#fff" if dark else INK),("#fff" if dark else R))}</g></svg>'
# D: crane bubble
def markD(c=R,lc='#fff'):
    s=f'stroke="{lc}" stroke-width="6" stroke-linecap="round" fill="none"'
    return (bub(0,0,112,96,24,20,fill=c)+f'<path {s} d="M38,82 V20 M24,30 H94 M38,20 L60,30 M38,20 L28,30 M76,30 V48"/><rect x="69" y="48" width="14" height="12" rx="2" fill="{lc}"/><path {s} d="M30,82 H48"/>')
def D(dark=False):
    w=("#fff" if dark else INK);r=("#fff" if dark else R)
    return (f'<svg viewBox="0 0 560 130">{markD(("#fff" if dark else R),(R if dark else "#fff"))}<g transform="translate(132,0)">{word(0,68,66,w,r)}'
            f'<text x="2" y="104" font-family="PJ" font-weight="700" font-size="20" fill="{w}" opacity=".75" letter-spacing=".5">WeQuote. You build.</text></g></svg>')
def S3(dark=False):
    c=("#fff" if dark else R);t=(R if dark else "#fff");m=("rgba(255,255,255,.55)" if dark else BL)
    return (f'<svg viewBox="0 0 560 130"><g transform="translate(60,4)"><path d="M60,0 H330 Q348,0 348,18 V70 Q348,88 330,88 H60 Q42,88 42,70 V18 Q42,0 60,0Z" fill="none" stroke="{c}" stroke-width="5"/>'
            f'<path d="M44,14 H318 Q334,14 334,30 V78 Q334,94 318,94 H44 Q28,94 28,78 V30 Q28,14 44,14Z" fill="{m}"/>'
            +bub(10,26,300,86,18,40,26,22,c)+f'<text x="160" y="90" text-anchor="middle" font-family="PJ" font-weight="800" font-size="62" fill="{t}" letter-spacing="-1">WeQuote</text></g></svg>')
icons={'A':lambda:f'<svg viewBox="0 0 120 120"><rect width="120" height="120" rx="28" fill="{R}"/><g transform="translate(23,22) scale(.67)">{markA("#fff",R)}</g></svg>',
 'B':lambda:f'<svg viewBox="0 0 120 120"><rect width="120" height="120" rx="28" fill="{R}"/>{qring(56,54,28,"#fff",13)}</svg>',
 'C':lambda:f'<svg viewBox="0 0 120 120"><rect width="120" height="120" rx="28" fill="{R}"/><g transform="translate(20,22) scale(.62)">{markC(True)}</g></svg>',
 'D':lambda:f'<svg viewBox="0 0 120 120"><rect width="120" height="120" rx="28" fill="{R}"/><g transform="translate(22,20) scale(.68)">{markD("#fff",R)}</g></svg>'}
OPTS=[('A','Tick bubble','A red chat bubble with a tick: “your quote, sorted”. Simple, works tiny, easy to stitch on a shirt.',A),
 ('B','Q speech bubble','The Q in WeQuote is drawn as a speech bubble. Clean, one colour, very “brand”.',B),
 ('C','Three quotes, one answer','Three chat bubbles stacked: two subbie quotes fade back, the red one with a tick is the answer we give you.',C),
 ('D','Crane bubble','A tower crane inside the bubble: says construction at a glance, with the slogan locked up underneath.',D)]
css=open('/tmp/logo/pj.woff2','rb').read()
import base64
ff=f"@font-face{{font-family:PJ;src:url(data:font/woff2;base64,{base64.b64encode(css).decode()}) format('woff2');font-weight:100 900}}"
for k,name,desc,fn in OPTS:
    html=f'''<!doctype html><html><head><style>{ff}body{{margin:0;font-family:PJ,sans-serif;background:#F4F2EE}}
.b{{width:1200px;height:640px;box-sizing:border-box;padding:36px;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:auto 1fr 200px;gap:18px}}
h1{{grid-column:1/-1;margin:0;font-size:30px;color:#1A1A1A}}h1 span{{color:#E8262C}}p{{margin:6px 0 0;font:500 17px PJ;color:#555}}
.c{{border-radius:22px;display:flex;align-items:center;justify-content:center;padding:26px}}.w{{background:#fff}}.r{{background:#E8262C}}.c svg{{width:100%;max-width:470px}}
.i{{grid-column:1/-1;background:#fff;border-radius:22px;display:flex;gap:40px;align-items:center;padding:0 36px}}.i>svg{{width:120px}}.i div svg{{width:100%;display:block}}.i small{{font:600 15px PJ;color:#777}}</style></head><body><div class="b">
<h1><span>Option {k}</span> · {name}<p>{desc}</p></h1><div class="c w">{fn(False)}</div><div class="c r">{fn(True)}</div>
<div class="i">{icons[k]()}<div style="width:48px">{icons[k]()}</div><div style="width:24px">{icons[k]()}</div><small>App icon / favicon at 120, 48 and 24 px</small><div style="flex:1"></div><div style="width:300px">{fn(False)}</div></div></div></body></html>'''
    open(f'/tmp/logo/opt{k}.html','w').write(html)
print('ok')
