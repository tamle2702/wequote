# Original animated hero: drawing -> construction -> handover. Pure SVG + CSS keyframes.
import math, random
random.seed(7)
T=16; D=2.9  # cycle seconds, start delay (after intro)
a=math.radians(-30); t=math.radians(56)
ca,sa,ct,st=math.cos(a),math.sin(a),math.cos(t),math.sin(t)
def P(x,y,z): return (ca*x-sa*y, (sa*x+ca*y)*ct - z*st)
def pt(x,y,z): q=P(x,y,z); return f'{q[0]:.1f},{q[1]:.1f}'
def poly(pts): return ' '.join(pt(*p) for p in pts)
def line(p1,p2): a1=P(*p1);a2=P(*p2); return f'M{a1[0]:.1f} {a1[1]:.1f}L{a2[0]:.1f} {a2[1]:.1f}'
W,Dp,N,H=600,420,14,52
XS=[0,200,400,600]; YS=[0,210,420]
css=[]; els=[]
def kf(name, frames, extra=''):
    body=' '.join(f'{p}%{{{v}}}' for p,v in frames)
    css.append(f'@keyframes {name}{{{body}}}.{name}{{animation:{name} {T}s linear {D}s infinite both{extra}}}')
    return name
# ---------- stage 1: drawing ----------
s1=[]
gl=''.join(line((x,-120,0),(x,Dp+120,0)) for x in XS)+''.join(line((-120,y,0),(W+120,y,0)) for y in YS)
kf('hgrid',[(0,'opacity:0'),(2,'opacity:0'),(10,'opacity:.55'),(88,'opacity:.55'),(96,'opacity:0'),(100,'opacity:0')])
s1.append(f'<path class="hgrid" d="{gl}" stroke="#FFFFFF" stroke-width="1" stroke-dasharray="14 6 3 6" fill="none"/>')
foot=[(0,0,0),(W,0,0),(W,Dp,0),(0,Dp,0),(0,0,0)]
fp='M'+'L'.join(pt(*p).replace(',',' ') for p in foot)
core=[(220,140,0),(380,140,0),(380,280,0),(220,280,0),(220,140,0)]
cp='M'+'L'.join(pt(*p).replace(',',' ') for p in core)
kf('hdraw',[(0,'stroke-dashoffset:1;opacity:1'),(4,'stroke-dashoffset:1'),(20,'stroke-dashoffset:0'),(30,'opacity:1'),(40,'opacity:.45'),(88,'stroke-dashoffset:0;opacity:.45'),(96,'opacity:0'),(100,'opacity:0;stroke-dashoffset:1')])
s1.append(f'<path class="hdraw" pathLength="1" stroke-dasharray="1" d="{fp}" stroke="#FFFFFF" stroke-width="2.5" fill="none"/>')
s1.append(f'<path class="hdraw" pathLength="1" stroke-dasharray="1" d="{cp}" stroke="#E8262C" stroke-width="3" fill="none"/>')
cols=''.join(f'<polygon points="{poly([(x-10,y-10,0),(x+10,y-10,0),(x+10,y+10,0),(x-10,y+10,0)])}"/>' for x in XS for y in YS)
kf('hcols0',[(0,'opacity:0'),(10,'opacity:0'),(18,'opacity:.9'),(88,'opacity:.6'),(96,'opacity:0'),(100,'opacity:0')])
s1.append(f'<g class="hcols0" fill="#FFFFFF">{cols}</g>')
# dims + labels
dims=''
for x1,x2 in zip(XS,XS[1:]):
    a1=P(x1,-60,0);a2=P(x2,-60,0);m=P((x1+x2)/2,-90,0)
    dims+=f'<path d="M{a1[0]:.1f} {a1[1]:.1f}L{a2[0]:.1f} {a2[1]:.1f}" stroke="#FFFFFF" stroke-width="1"/><text x="{m[0]:.1f}" y="{m[1]:.1f}" class="hmono" font-size="13" text-anchor="middle">8400</text>'
lb=P(W/2,Dp+70,0)
dims+=f'<text x="{lb[0]:.1f}" y="{lb[1]:.1f}" class="hmono" font-size="15" text-anchor="middle">GA PLAN · TYPICAL FLOOR · 1:100</text>'
kf('hdims',[(0,'opacity:0'),(12,'opacity:0'),(20,'opacity:.8'),(32,'opacity:.8'),(40,'opacity:0'),(100,'opacity:0')])
s1.append(f'<g class="hdims" fill="#FFFFFF">{dims}</g>')
# ---------- stage 2: construction ----------
s2=[]
for i in range(N):
    z0,z1=i*H,(i+1)*H
    start=32+i*1.95
    # columns for this level
    cl=''.join(line((x,y,z0),(x,y,z1)) for x in XS for y in YS)
    slab=poly([(0,0,z1),(W,0,z1),(W,Dp,z1),(0,Dp,z1)])
    coreA=poly([(220,280,z0),(380,280,z0),(380,280,z1),(220,280,z1)])
    coreB=poly([(380,140,z0),(380,280,z0),(380,280,z1),(380,140,z1)])
    name=f'hl{i}'
    kf(name,[(0,'opacity:0;transform:translateY(-40px)'),(start,'opacity:0;transform:translateY(-40px)'),(start+2.2,'opacity:1;transform:none'),(90,'opacity:1;transform:none'),(97,'opacity:0'),(100,'opacity:0;transform:translateY(-40px)')])
    s2.append(f'<g class="{name}"><path d="{cl}" stroke="#FFFFFF" stroke-width="2" opacity=".75"/>'
              f'<polygon points="{coreA}" fill="rgba(232,38,44,.55)" stroke="#E8262C"/><polygon points="{coreB}" fill="rgba(232,38,44,.35)" stroke="#E8262C"/>'
              f'<polygon points="{slab}" fill="rgba(255,255,255,.06)" stroke="#FFFFFF" stroke-width="1.6"/></g>')
# crane
mx,my=W+200,Dp/2; top=N*H+180
lat=''
for z in range(0,top,40):
    lat+=line((mx,my,z),(mx+36,my,z+40))+line((mx+36,my,z),(mx,my,z+40))
lat+=line((mx,my,0),(mx,my,top))+line((mx+36,my,0),(mx+36,my,top))
lat+=line((mx-760,my,top),(mx+260,my,top))+line((mx-760,my,top+30),(mx+260,my,top+30))+line((mx+18,my,top+110),(mx-760,my,top))+line((mx+18,my,top+110),(mx+260,my,top))
for k in range(0,1000,50): lat+=line((mx-760+k,my,top),(mx-735+k,my,top+30))+line((mx-735+k,my,top+30),(mx-710+k,my,top))
cw=P(mx+220,my,top-10); 
kf('hcrane',[(0,'opacity:0'),(27,'opacity:0'),(31,'opacity:1'),(66,'opacity:1'),(72,'opacity:0'),(100,'opacity:0')])
# trolley + hook: move along jib (screen-space translate along jib direction)
j1=P(mx-640,my,top); j2=P(mx-240,my,top); dx,dy=j2[0]-j1[0],j2[1]-j1[1]
h0=P(mx-640,my,top); h1=P(mx-640,my,N*H+50)
kf('htrol',[(0,'transform:translate(0,0)'),(32,'transform:translate(0,0)'),(45,f'transform:translate({dx:.0f}px,{dy:.0f}px)'),(58,'transform:translate(0,0)'),(100,'transform:translate(0,0)')])
s2.append(f'<g class="hcrane"><path d="{lat}" stroke="#E8262C" stroke-width="1.8" fill="none"/>'
          f'<rect x="{cw[0]-28:.1f}" y="{cw[1]-10:.1f}" width="56" height="30" fill="#E8262C"/>'
          f'<g class="htrol"><path d="M{h0[0]:.1f} {h0[1]:.1f}L{h1[0]:.1f} {h1[1]:.1f}" stroke="#FFFFFF" stroke-width="1.4"/><rect x="{h1[0]-14:.1f}" y="{h1[1]:.1f}" width="28" height="18" fill="#FFFFFF"/></g></g>')
# ---------- stage 3: handover (glazing, lights, sweep) ----------
s3=[]
glass=[]
for i in range(N):
    z0,z1=i*H+4,(i+1)*H-4
    g=''
    for x0 in range(0,W,100):
        g+=f'<polygon points="{poly([(x0+4,Dp,z0),(x0+96,Dp,z0),(x0+96,Dp,z1),(x0+4,Dp,z1)])}" fill="url(#hglA)"/>'
    for y0 in range(0,Dp,100):
        g+=f'<polygon points="{poly([(0,y0+4,z0),(0,y0+96,z0),(0,y0+96,z1),(0,y0+4,z1)])}" fill="url(#hglB)"/>'
    start=63+i*1.3
    name=f'hg{i}'
    kf(name,[(0,'opacity:0'),(start,'opacity:0'),(start+2,'opacity:1'),(90,'opacity:1'),(97,'opacity:0'),(100,'opacity:0')])
    s3.append(f'<g class="{name}">{g}</g>')
# lit windows
lit=''
for _ in range(30):
    i=random.randrange(N); z0,z1=i*H+10,(i+1)*H-10
    if random.random()<.6:
        x0=random.randrange(0,W,100); pts=[(x0+14,Dp,z0),(x0+86,Dp,z0),(x0+86,Dp,z1),(x0+14,Dp,z1)]
    else:
        y0=random.randrange(0,Dp,100); pts=[(0,y0+14,z0),(0,y0+86,z0),(0,y0+86,z1),(0,y0+14,z1)]
    lit+=f'<polygon points="{poly(pts)}"/>'
kf('hlit',[(0,'opacity:0'),(74,'opacity:0'),(79,'opacity:1'),(90,'opacity:1'),(96,'opacity:0'),(100,'opacity:0')])
s3.append(f'<g class="hlit" fill="#FFE9C7">{lit}</g>')
# roof crown + sign
r=N*H
crown=poly([(0,Dp,r),(W,Dp,r),(W,Dp,r+26),(0,Dp,r+26)])
crownB=poly([(0,0,r),(0,Dp,r),(0,Dp,r+26),(0,0,r+26)])
roof=poly([(0,0,r+26),(W,0,r+26),(W,Dp,r+26),(0,Dp,r+26)])
sg=P(W*0.62,Dp,r+13)
kf('hcrown',[(0,'opacity:0'),(76,'opacity:0'),(80,'opacity:1'),(90,'opacity:1'),(96,'opacity:0'),(100,'opacity:0')])
s3.append(f'<g class="hcrown"><polygon points="{roof}" fill="#23272E" stroke="#E8262C" stroke-width="1.5"/><polygon points="{crown}" fill="#E8262C"/><polygon points="{crownB}" fill="#B3141A"/></g>')
# light sweep across front face
fa=poly([(0,Dp,0),(W,Dp,0),(W,Dp,r),(0,Dp,r)]); fb=poly([(0,0,0),(0,Dp,0),(0,Dp,r),(0,0,r)])
kf('hsweep',[(0,'transform:translateX(-1400px)'),(80,'transform:translateX(-1400px)'),(89,'transform:translateX(1400px)'),(100,'transform:translateX(1400px)')])
s3.append(f'<clipPath id="hclip"><polygon points="{fa}"/><polygon points="{fb}"/></clipPath><g clip-path="url(#hclip)"><rect class="hsweep" x="-300" y="-2000" width="160" height="4000" fill="url(#hsw)" transform="rotate(20)"/></g>')
# bounds
pts=[P(x,y,z) for x in (-200,W+200,mx+300,mx-780) for y in (-200,Dp+200) for z in (0,top+140)]
xs=[q[0] for q in pts]; ys=[q[1] for q in pts]
vb=f'{min(xs)-20:.0f} {min(ys)-20:.0f} {max(xs)-min(xs)+40:.0f} {max(ys)-min(ys)+40:.0f}'
defs='''<defs><linearGradient id="hglA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E4EEF8" stop-opacity=".9"/><stop offset="1" stop-color="#8FA9C4" stop-opacity=".7"/></linearGradient>
<linearGradient id="hglB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B4C8DC" stop-opacity=".8"/><stop offset="1" stop-color="#58708A" stop-opacity=".7"/></linearGradient>
<linearGradient id="hsw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>'''
svg=f'<svg class="hsvg" viewBox="{vb}" aria-hidden="true">{defs}{"".join(s1)}{"".join(s2)}{"".join(s3)}</svg>'
# stage captions + progress
kf('hst1',[(0,'opacity:1'),(30,'opacity:1'),(32,'opacity:.35'),(98,'opacity:.35'),(100,'opacity:1')])
kf('hst2',[(0,'opacity:.35'),(30,'opacity:.35'),(32,'opacity:1'),(62,'opacity:1'),(64,'opacity:.35'),(100,'opacity:.35')])
kf('hst3',[(0,'opacity:.35'),(62,'opacity:.35'),(64,'opacity:1'),(94,'opacity:1'),(97,'opacity:.35'),(100,'opacity:.35')])
kf('hprog',[(0,'transform:scaleX(0)'),(100,'transform:scaleX(1)')])
CSS='\n'.join(css)+'''
.hmono{font-family:'JetBrains Mono',monospace}
.hsvg{width:100%;height:100%;overflow:visible}
.htrol{transform-box:view-box}
@media (prefers-reduced-motion:reduce){[class^="hl"],[class^="hg"],.hcrown,.hgrid,.hdraw,.hcols0{animation:none!important;opacity:1!important;transform:none!important;stroke-dashoffset:0!important}.hcrane,.hdims,.hlit,.hsweep{animation:none!important;opacity:0!important}}
'''
HERO=f'''<section style="position: relative; background: radial-gradient(ellipse 80% 70% at 70% 45%, #1B1E24 0%, #0C0D10 70%); color: #FFFFFF; overflow: hidden; min-height: 740px">
<div style="position: absolute; inset: 0; background-image: linear-gradient(rgba(255,255,255,.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.04) 1px, transparent 1px); background-size: 48px 48px"></div>
<div style="position: absolute; right: -4%; top: 4%; width: 68%; height: 92%">{svg}</div>
<div style="position: absolute; inset: 0; background: linear-gradient(90deg, rgba(12,13,16,.94) 0%, rgba(12,13,16,.75) 34%, rgba(12,13,16,0) 58%)"></div>
<div style="position: relative; max-width: 1200px; margin: 0 auto; padding: 90px 28px 0">
<div style="display: inline-flex; align-items: center; gap: 8px; background: rgba(232,38,44,.16); color: #FF8A8D; border: 1px solid rgba(232,38,44,.45); border-radius: 999px; padding: 8px 14px; font-weight: 700; font-size: 14px; margin-bottom: 24px"><span style="width: 8px; height: 8px; border-radius: 50%; background: #E8262C"></span>For Melbourne commercial builders and estimators</div>
<h1 class="h" style="font-size: 84px; line-height: .93; margin: 0 0 24px; max-width: 640px">{{{{ slogan }}}}</h1>
<p style="font-size: 20px; line-height: 1.55; color: rgba(255,255,255,.78); margin: 0 0 34px; max-width: 520px">We source, chase and level subcontractor quotes for your tenders. 3 or more comparable quotes per trade, on your deadline, without a single follow-up call.</p>
<div style="display: flex; flex-wrap: wrap; gap: 12px; align-items: center">
<button class="btn" onClick="{{{{ goQuote }}}}" style="background: #E8262C; color: #FFFFFF; font-size: 18px; padding: 18px 30px; box-shadow: 0 12px 30px rgba(232,38,44,.45)">Get a price in a minute →</button>
<a href="#pricing" style="text-decoration: none; color: #FFFFFF; font-weight: 700; padding: 16px 22px; border-radius: 999px; border: 2px solid rgba(255,255,255,.7)">See prices</a>
</div>
<div style="display: flex; flex-wrap: wrap; gap: 18px; margin-top: 30px; font-size: 14px; font-weight: 600; color: rgba(255,255,255,.7)">
<span>✓ From $195 per trade</span><span>✓ 3+ quotes or $150</span><span>✓ Nothing sent in your name without your OK</span>
</div>
</div>
<div style="position: absolute; left: 0; right: 0; bottom: 34px">
<div style="max-width: 1200px; margin: 0 auto; padding: 0 28px; display: flex; align-items: center; gap: 28px; font: 700 13px 'JetBrains Mono', monospace; letter-spacing: .08em">
<span class="hst1">01 DRAWINGS</span><span class="hst2">02 CONSTRUCTION</span><span class="hst3">03 HANDOVER</span>
<div style="flex: 1; height: 2px; background: rgba(255,255,255,.18); overflow: hidden"><div class="hprog" style="height: 2px; background: #E8262C; transform-origin: 0 50%"></div></div>
</div>
</div>
</section>'''
