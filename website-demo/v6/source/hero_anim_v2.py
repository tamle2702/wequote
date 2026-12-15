# Original animated hero v2: drawings -> construction -> handover, with data layer. SVG + CSS only.
import math, random
random.seed(11)
T=18; D=2.9
a=math.radians(-30); t=math.radians(56)
ca,sa,ct,st=math.cos(a),math.sin(a),math.cos(t),math.sin(t)
def P(x,y,z): return (ca*x-sa*y, (sa*x+ca*y)*ct - z*st)
def pt(x,y,z): q=P(x,y,z); return f'{q[0]:.1f},{q[1]:.1f}'
def poly(pts): return ' '.join(pt(*p) for p in pts)
def L(p1,p2): a1=P(*p1);a2=P(*p2); return f'M{a1[0]:.1f} {a1[1]:.1f}L{a2[0]:.1f} {a2[1]:.1f}'
def path(pts,close=True): return 'M'+'L'.join(pt(*p).replace(',',' ') for p in pts)+('Z' if close else '')
def box_edges(x0,y0,x1,y1,z0,z1):
    c=[(x0,y0),(x1,y0),(x1,y1),(x0,y1)]
    s=''.join(L((x,y,z0),(x,y,z1)) for x,y in c)
    for z in (z0,z1): s+=path([(x,y,z) for x,y in c])
    return s
css=[]
def kf(name, frames, extra=''):
    body=' '.join(f'{p}%{{{v}}}' for p,v in frames)
    css.append(f'@keyframes {name}{{{body}}}.{name}{{animation:{name} {T}s linear {D}s infinite both{extra}}}')
    return name
def win(a,b,fade_end=96):  # visible between a% and b%
    return [(0,'opacity:0'),(a,'opacity:0'),(a+2,'opacity:1'),(b,'opacity:1'),(min(b+3,99),'opacity:0'),(100,'opacity:0')]
# geometry
PW,PD,PN,PH=820,560,3,64          # podium
OX,OY=110,70                      # tower offset
W,Dp,N,H=600,420,14,50            # tower
ZT=PN*PH                          # tower base z
TOP=ZT+N*H
XS=[0,150,300,450,600]; YS=[0,210,420]
PXS=[0,205,410,615,820]; PYS=[0,280,560]
els=[]
# ---------- context (always faint) ----------
ctx=''
for (x0,y0,w,d,h) in [(-760,-120,480,420,260),(1020,-420,420,320,520),(-560,760,620,300,170),(1060,520,360,360,330),(-900,380,300,260,120)]:
    ctx+=box_edges(x0,y0,x0+w,y0+d,0,h)
    for z in range(40,h,40): ctx+=path([(x0,y0+d,z),(x0+w,y0+d,z),(x0+w,y0,z)],False)
road=L((-1100,-260,0),(1600,-260,0))+L((-1100,-200,0),(1600,-200,0))+L((960,-900,0),(960,1300,0))+L((900,-900,0),(900,1300,0))
els.append(f'<g opacity=".16" stroke="#FFFFFF" stroke-width="1" fill="none"><path d="{ctx}"/><path d="{road}" stroke-dasharray="20 14"/></g>')
# site boundary
sb=path([(-60,-60,0),(880,-60,0),(880,640,0),(-60,640,0)])
kf('kSite',[(0,'opacity:0'),(2,'opacity:0'),(8,'opacity:.7'),(94,'opacity:.7'),(98,'opacity:0'),(100,'opacity:0')])
els.append(f'<path class="kSite" d="{sb}" stroke="#E8262C" stroke-width="1.6" stroke-dasharray="18 6 4 6" fill="none"/>')
# ---------- stage 1: drawings ----------
gl=''.join(L((x,-160,0),(x,PD+160,0)) for x in PXS)+''.join(L((-160,y,0),(PW+160,y,0)) for y in PYS)
kf('kGrid',[(0,'opacity:0'),(2,'opacity:0'),(9,'opacity:.5'),(90,'opacity:.35'),(96,'opacity:0'),(100,'opacity:0')])
bub=''
for i,x in enumerate(PXS):
    q=P(x,-200,0); bub+=f'<circle cx="{q[0]:.1f}" cy="{q[1]:.1f}" r="13" fill="#0C0D10" stroke="#FFFFFF"/><text x="{q[0]:.1f}" y="{q[1]+4.5:.1f}" class="hmono" font-size="12" text-anchor="middle" fill="#FFFFFF">{"ABCDE"[i]}</text>'
for i,y in enumerate(PYS):
    q=P(-200,y,0); bub+=f'<circle cx="{q[0]:.1f}" cy="{q[1]:.1f}" r="13" fill="#0C0D10" stroke="#FFFFFF"/><text x="{q[0]:.1f}" y="{q[1]+4.5:.1f}" class="hmono" font-size="12" text-anchor="middle" fill="#FFFFFF">{i+1}</text>'
els.append(f'<g class="kGrid"><path d="{gl}" stroke="#FFFFFF" stroke-width="1" stroke-dasharray="14 6 3 6" fill="none"/>{bub}</g>')
kf('kDraw',[(0,'stroke-dashoffset:1;opacity:1'),(3,'stroke-dashoffset:1'),(18,'stroke-dashoffset:0'),(30,'opacity:1'),(38,'opacity:.4'),(90,'stroke-dashoffset:0;opacity:.4'),(96,'opacity:0'),(100,'opacity:0;stroke-dashoffset:1')])
pod=path([(0,0,0),(PW,0,0),(PW,PD,0),(0,PD,0)])
tw=path([(OX,OY,0),(OX+W,OY,0),(OX+W,OY+Dp,0),(OX,OY+Dp,0)])
core=path([(OX+220,OY+140,0),(OX+380,OY+140,0),(OX+380,OY+280,0),(OX+220,OY+280,0)])
# internal partitions (drawing detail)
parts=L((OX,OY+140,0),(OX+220,OY+140,0))+L((OX+380,OY+280,0),(OX+W,OY+280,0))+L((OX+150,OY,0),(OX+150,OY+140,0))+L((OX+450,OY+280,0),(OX+450,OY+Dp,0))
stairs=''.join(L((OX+230,OY+150+k,0),(OX+290,OY+150+k,0)) for k in range(0,120,10))+''.join(L((OX+310,OY+150+k,0),(OX+370,OY+150+k,0)) for k in range(0,120,10))
els.append(f'<g fill="none"><path class="kDraw" pathLength="1" stroke-dasharray="1" d="{pod}" stroke="#FFFFFF" stroke-width="2.2"/>'
           f'<path class="kDraw" pathLength="1" stroke-dasharray="1" d="{tw}" stroke="#FFFFFF" stroke-width="1.6"/>'
           f'<path class="kDraw" pathLength="1" stroke-dasharray="1" d="{core}" stroke="#E8262C" stroke-width="2.6"/></g>')
kf('kDet',[(0,'opacity:0'),(10,'opacity:0'),(18,'opacity:.75'),(32,'opacity:.75'),(40,'opacity:.2'),(90,'opacity:.2'),(96,'opacity:0'),(100,'opacity:0')])
cols=''.join(f'<polygon points="{poly([(x-9,y-9,0),(x+9,y-9,0),(x+9,y+9,0),(x-9,y+9,0)])}"/>' for x in PXS for y in PYS)
dims=''
for x1,x2 in zip(PXS,PXS[1:]):
    m=P((x1+x2)/2,-110,0); dims+=L((x1,-90,0),(x2,-90,0))+L((x1,-100,0),(x1,-80,0)); 
    els.append(f'<text class="kDet hmono" x="{m[0]:.1f}" y="{m[1]:.1f}" font-size="11" text-anchor="middle" fill="#FFFFFF">8400</text>')
els.append(f'<g class="kDet"><path d="{parts}{stairs}{dims}" stroke="#FFFFFF" stroke-width="1" fill="none"/><g fill="#FFFFFF">{cols}</g></g>')
# section line A-A
s1,s2=P(-120,OY+210,0),P(PW+120,OY+210,0)
els.append(f'<g class="kDet"><path d="M{s1[0]:.1f} {s1[1]:.1f}L{s2[0]:.1f} {s2[1]:.1f}" stroke="#E8262C" stroke-width="1.5" stroke-dasharray="26 6 4 6"/><circle cx="{s1[0]:.1f}" cy="{s1[1]:.1f}" r="11" fill="#E8262C"/><text x="{s1[0]:.1f}" y="{s1[1]+4:.1f}" font-size="11" text-anchor="middle" fill="#fff" class="hmono">A</text><circle cx="{s2[0]:.1f}" cy="{s2[1]:.1f}" r="11" fill="#E8262C"/><text x="{s2[0]:.1f}" y="{s2[1]+4:.1f}" font-size="11" text-anchor="middle" fill="#fff" class="hmono">A</text></g>')
# scan beam over plan during drawings
kf('kScan',[(0,'transform:translateY(-260px);opacity:0'),(3,'opacity:.9;transform:translateY(-260px)'),(22,'transform:translateY(260px);opacity:.9'),(24,'opacity:0'),(100,'opacity:0;transform:translateY(260px)')])
c0=P(PW/2,PD/2,0)
els.append(f'<g class="kScan"><rect x="{c0[0]-620:.1f}" y="{c0[1]-2:.1f}" width="1240" height="3" fill="#E8262C"/><rect x="{c0[0]-620:.1f}" y="{c0[1]-60:.1f}" width="1240" height="58" fill="url(#kScanG)"/></g>')
# ---------- stage 2: construction ----------
def level_group(name, start, inner):
    kf(name,[(0,'opacity:0;transform:translateY(-36px)'),(start,'opacity:0;transform:translateY(-36px)'),(start+1.8,'opacity:1;transform:none'),(92,'opacity:1;transform:none'),(97,'opacity:0'),(100,'opacity:0;transform:translateY(-36px)')])
    els.append(f'<g class="{name}">{inner}</g>')
t0=30; step=1.7
for i in range(PN):
    z0,z1=i*PH,(i+1)*PH
    cl=''.join(L((x,y,z0),(x,y,z1)) for x in PXS for y in PYS)
    slab=poly([(0,0,z1),(PW,0,z1),(PW,PD,z1),(0,PD,z1)])
    edge=poly([(0,PD,z1-10),(PW,PD,z1-10),(PW,PD,z1),(0,PD,z1)])+' '
    level_group(f'kP{i}', t0+i*step, f'<path d="{cl}" stroke="#C9CED6" stroke-width="2.2"/><polygon points="{slab}" fill="rgba(200,205,214,.10)" stroke="#E6E9EE" stroke-width="1.4"/><polygon points="{poly([(0,PD,z1-10),(PW,PD,z1-10),(PW,PD,z1),(0,PD,z1)])}" fill="#8E96A3"/><polygon points="{poly([(0,0,z1-10),(0,PD,z1-10),(0,PD,z1),(0,0,z1)])}" fill="#6F7783"/>')
for i in range(N):
    z0,z1=ZT+i*H,ZT+(i+1)*H
    cl=''.join(L((OX+x,OY+y,z0),(OX+x,OY+y,z1)) for x in XS for y in YS)
    slab=poly([(OX,OY,z1),(OX+W,OY,z1),(OX+W,OY+Dp,z1),(OX,OY+Dp,z1)])
    cA=poly([(OX+220,OY+280,z0),(OX+380,OY+280,z0),(OX+380,OY+280,z1),(OX+220,OY+280,z1)])
    cB=poly([(OX+220,OY+140,z0),(OX+220,OY+280,z0),(OX+220,OY+280,z1),(OX+220,OY+140,z1)])
    level_group(f'kT{i}', t0+(PN+i)*step, f'<path d="{cl}" stroke="#FFFFFF" stroke-width="1.6" opacity=".8"/><polygon points="{cA}" fill="rgba(232,38,44,.6)" stroke="#E8262C"/><polygon points="{cB}" fill="rgba(232,38,44,.4)" stroke="#E8262C"/><polygon points="{slab}" fill="rgba(255,255,255,.05)" stroke="#FFFFFF" stroke-width="1.3"/><polygon points="{poly([(OX,OY+Dp,z1-7),(OX+W,OY+Dp,z1-7),(OX+W,OY+Dp,z1),(OX,OY+Dp,z1)])}" fill="#AEB5C0"/><polygon points="{poly([(OX,OY,z1-7),(OX,OY+Dp,z1-7),(OX,OY+Dp,z1),(OX,OY,z1)])}" fill="#8A929E"/>')
tEnd=t0+(PN+N)*step  # structure topped out
# perimeter safety screen: 2 levels tall, climbs with the frame
scr=''
for zz in range(0,2*H,10): scr+=L((OX,OY+Dp,ZT+zz),(OX+W,OY+Dp,ZT+zz))+L((OX,OY,ZT+zz),(OX,OY+Dp,ZT+zz))
sfA=poly([(OX,OY+Dp,ZT),(OX+W,OY+Dp,ZT),(OX+W,OY+Dp,ZT+2*H),(OX,OY+Dp,ZT+2*H)])
sfB=poly([(OX,OY,ZT),(OX,OY+Dp,ZT),(OX,OY+Dp,ZT+2*H),(OX,OY,ZT+2*H)])
frames=[(0,'opacity:0;transform:translateY(0)'),(t0+PN*step,'opacity:0;transform:translateY(0)'),(t0+(PN+1)*step,'opacity:1;transform:translateY(0)')]
for i in range(1,N-1):
    tt=t0+(PN+i+1)*step; dy=-(i*H)*st
    frames.append((round(tt,2),f'opacity:1;transform:translateY({dy:.1f}px)'))
frames+= [(tEnd+3,f'opacity:0;transform:translateY({-(N-2)*H*st:.1f}px)'),(100,'opacity:0;transform:translateY(0)')]
kf('kScreen',frames)
lab=P(OX+W*0.55,OY+Dp,ZT+H)
els.append(f'<g class="kScreen"><polygon points="{sfA}" fill="rgba(232,38,44,.55)"/><polygon points="{sfB}" fill="rgba(179,20,26,.6)"/><path d="{scr}" stroke="#FFB3B5" stroke-width=".8" opacity=".6"/><text x="{lab[0]:.1f}" y="{lab[1]:.1f}" class="hmono" font-size="13" font-weight="700" fill="#fff" text-anchor="middle">WEQUOTE</text></g>')
# services risers growing inside core
kf('kRiser',[(0,'stroke-dashoffset:1;opacity:0'),(t0,'stroke-dashoffset:1;opacity:1'),(tEnd,'stroke-dashoffset:0;opacity:1'),(92,'stroke-dashoffset:0;opacity:.9'),(97,'opacity:0'),(100,'opacity:0;stroke-dashoffset:1')])
for k,(dx,col) in enumerate([(240,'#4FA3FF'),(255,'#FFB547'),(270,'#7CF29A')]):
    q=L((OX+dx,OY+300,0),(OX+dx,OY+300,TOP))
    els.append(f'<path class="kRiser" pathLength="1" stroke-dasharray="1" d="{q}" stroke="{col}" stroke-width="2.2"/>')
# construction hoist on podium-front face of tower
hx,hy=OX+W-80,OY+Dp+40
mast=L((hx,hy,0),(hx,hy,TOP-H))+L((hx+24,hy,0),(hx+24,hy,TOP-H))+''.join(L((hx,hy,z),(hx+24,hy,z+24)) for z in range(0,TOP-H,24))
kf('kHoist',win(t0+4,tEnd+6))
car0=P(hx-8,hy+6,30)
kf('kCar',[(0,'transform:translateY(0)'),(t0+6,'transform:translateY(0)'),(t0+14,f'transform:translateY({-420*st:.0f}px)'),(t0+20,f'transform:translateY({-120*st:.0f}px)'),(t0+27,f'transform:translateY({-(TOP-2*H)*st:.0f}px)'),(tEnd+4,'transform:translateY(0)'),(100,'transform:translateY(0)')])
els.append(f'<g class="kHoist"><path d="{mast}" stroke="#FFB547" stroke-width="1.3" fill="none"/><rect class="kCar" x="{car0[0]-12:.1f}" y="{car0[1]-30:.1f}" width="26" height="30" fill="#FFB547"/></g>')
# tower crane
mx,my=OX+W+230,OY+Dp/2; ctop=TOP+170
lat=''.join(L((mx,my,z),(mx+34,my,z+34))+L((mx+34,my,z),(mx,my,z+34)) for z in range(0,ctop,34))
lat+=L((mx,my,0),(mx,my,ctop))+L((mx+34,my,0),(mx+34,my,ctop))
lat+=L((mx-820,my,ctop),(mx+280,my,ctop))+L((mx-820,my,ctop+28),(mx+280,my,ctop+28))+L((mx+17,my,ctop+110),(mx-820,my,ctop))+L((mx+17,my,ctop+110),(mx+280,my,ctop))
lat+=''.join(L((mx-820+k,my,ctop),(mx-797+k,my,ctop+28))+L((mx-797+k,my,ctop+28),(mx-774+k,my,ctop)) for k in range(0,1080,46))
cw=P(mx+240,my,ctop-10)
kf('kCrane',win(t0-3,tEnd+4))
j1=P(mx-700,my,ctop); j2=P(mx-260,my,ctop); dx,dy=j2[0]-j1[0],j2[1]-j1[1]
h0=P(mx-700,my,ctop); h1=P(mx-700,my,TOP+30)
kf('kTrol',[(0,'transform:translate(0,0)'),(t0,'transform:translate(0,0)'),(t0+9,f'transform:translate({dx:.0f}px,{dy:.0f}px)'),(t0+18,'transform:translate(0,0)'),(t0+27,f'transform:translate({dx*.6:.0f}px,{dy*.6:.0f}px)'),(tEnd+4,'transform:translate(0,0)'),(100,'transform:translate(0,0)')])
pay=f'<g transform="translate({h1[0]:.1f} {h1[1]:.1f})"><rect x="-30" y="0" width="60" height="10" fill="#C9CED6"/><path d="M-30 0L0 -34L30 0" stroke="#fff" fill="none" stroke-width="1"/></g>'
els.append(f'<g class="kCrane"><path d="{lat}" stroke="#E8262C" stroke-width="1.7" fill="none"/><rect x="{cw[0]-30:.1f}" y="{cw[1]-10:.1f}" width="60" height="30" fill="#E8262C"/><g class="kTrol"><path d="M{h0[0]:.1f} {h0[1]:.1f}L{h1[0]:.1f} {h1[1]-34:.1f}" stroke="#fff" stroke-width="1.2"/>{pay}</g></g>')
# ---------- stage 3: handover ----------
tG=tEnd+4
for i in range(N):
    z0,z1=ZT+i*H,ZT+(i+1)*H
    g=''
    for x0 in range(0,W,50):
        g+=f'<polygon points="{poly([(OX+x0+2,OY+Dp,z0+10),(OX+x0+48,OY+Dp,z0+10),(OX+x0+48,OY+Dp,z1-2),(OX+x0+2,OY+Dp,z1-2)])}" fill="url(#kGA)"/>'
    for y0 in range(0,Dp,50):
        g+=f'<polygon points="{poly([(OX,OY+y0+2,z0+10),(OX,OY+y0+48,z0+10),(OX,OY+y0+48,z1-2),(OX,OY+y0+2,z1-2)])}" fill="url(#kGB)"/>'
    # spandrel band
    g+=f'<polygon points="{poly([(OX,OY+Dp,z0),(OX+W,OY+Dp,z0),(OX+W,OY+Dp,z0+10),(OX,OY+Dp,z0+10)])}" fill="#2B3038"/><polygon points="{poly([(OX,OY,z0),(OX,OY+Dp,z0),(OX,OY+Dp,z0+10),(OX,OY,z0+10)])}" fill="#22262D"/>'
    kf(f'kG{i}',[(0,'opacity:0'),(tG+i*1.05,'opacity:0'),(tG+i*1.05+1.6,'opacity:1'),(93,'opacity:1'),(97,'opacity:0'),(100,'opacity:0')])
    els.append(f'<g class="kG{i}">{g}</g>')
# vertical fins
fins=''.join(L((OX+x,OY+Dp+6,ZT),(OX+x,OY+Dp+6,TOP)) for x in range(0,W+1,100))+''.join(L((OX-6,OY+y,ZT),(OX-6,OY+y,TOP)) for y in range(0,Dp+1,105))
kf('kFins',win(tG+N*1.05,93))
els.append(f'<path class="kFins" d="{fins}" stroke="#FFFFFF" stroke-width="2.2"/>')
# podium glazing + canopy
pg=''
for i in range(PN):
    z0,z1=i*PH,(i+1)*PH
    pg+=f'<polygon points="{poly([(0,PD,z0+4),(PW,PD,z0+4),(PW,PD,z1-12),(0,PD,z1-12)])}" fill="url(#kGP)"/><polygon points="{poly([(0,0,z0+4),(0,PD,z0+4),(0,PD,z1-12),(0,0,z1-12)])}" fill="url(#kGP)" opacity=".8"/>'
can=poly([(260,PD,PH-6),(560,PD,PH-6),(560,PD+70,PH-6),(260,PD+70,PH-6)])
kf('kPod',win(tG-2,93))
els.append(f'<g class="kPod">{pg}<polygon points="{can}" fill="#E8262C"/></g>')
# lit windows
lit=''
for _ in range(46):
    i=random.randrange(N); z0,z1=ZT+i*H+14,ZT+(i+1)*H-6
    if random.random()<.6:
        x0=random.randrange(0,W,50); pts=[(OX+x0+6,OY+Dp,z0),(OX+x0+44,OY+Dp,z0),(OX+x0+44,OY+Dp,z1),(OX+x0+6,OY+Dp,z1)]
    else:
        y0=random.randrange(0,Dp,50); pts=[(OX,OY+y0+6,z0),(OX,OY+y0+44,z0),(OX,OY+y0+44,z1),(OX,OY+y0+6,z1)]
    lit+=f'<polygon points="{poly(pts)}"/>'
kf('kLit',win(tG+12,92))
els.append(f'<g class="kLit" fill="#FFE2B0" opacity=".95">{lit}</g>')
# roof: slab, crown, plant, sign
r=TOP
roof=poly([(OX,OY,r+24),(OX+W,OY,r+24),(OX+W,OY+Dp,r+24),(OX,OY+Dp,r+24)])
crA=poly([(OX,OY+Dp,r),(OX+W,OY+Dp,r),(OX+W,OY+Dp,r+24),(OX,OY+Dp,r+24)]); crB=poly([(OX,OY,r),(OX,OY+Dp,r),(OX,OY+Dp,r+24),(OX,OY,r+24)])
plant=''
for (x0,y0,w,d,h) in [(OX+60,OY+60,160,110,40),(OX+260,OY+90,90,90,60),(OX+400,OY+220,140,120,34)]:
    plant+=f'<polygon points="{poly([(x0,y0,r+24+h),(x0+w,y0,r+24+h),(x0+w,y0+d,r+24+h),(x0,y0+d,r+24+h)])}" fill="#3A404A" stroke="#9AA3AF" stroke-width=".8"/><polygon points="{poly([(x0,y0+d,r+24),(x0+w,y0+d,r+24),(x0+w,y0+d,r+24+h),(x0,y0+d,r+24+h)])}" fill="#2A2F37"/><polygon points="{poly([(x0,y0,r+24),(x0,y0+d,r+24),(x0,y0+d,r+24+h),(x0,y0,r+24+h)])}" fill="#22262D"/>'
kf('kRoof',win(tG+N*1.05-1,93))
els.append(f'<g class="kRoof"><polygon points="{roof}" fill="#1D2127" stroke="#E8262C" stroke-width="1.2"/>{plant}<polygon points="{crA}" fill="#E8262C"/><polygon points="{crB}" fill="#B3141A"/></g>')
# sweep
fa=poly([(OX,OY+Dp,ZT),(OX+W,OY+Dp,ZT),(OX+W,OY+Dp,TOP),(OX,OY+Dp,TOP)]); fb=poly([(OX,OY,ZT),(OX,OY+Dp,ZT),(OX,OY+Dp,TOP),(OX,OY,TOP)])
kf('kSweep',[(0,'transform:translateX(-1500px)'),(82,'transform:translateX(-1500px)'),(91,'transform:translateX(1500px)'),(100,'transform:translateX(1500px)')])
els.append(f'<clipPath id="kClip"><polygon points="{fa}"/><polygon points="{fb}"/></clipPath><g clip-path="url(#kClip)"><rect class="kSweep" x="-200" y="-2600" width="180" height="5200" fill="url(#kSw)" transform="rotate(22)"/></g>')
# ---------- callouts (leader + label), per stage ----------
def callout(name, anchor, dx, dy, title, sub, a, b, col='#E8262C'):
    q=P(*anchor); x2,y2=q[0]+dx*1.6,q[1]+dy*1.6
    kf(name,win(a,b))
    anc='end' if dx<0 else 'start'; tx=x2+(-8 if dx<0 else 8)
    els.append(f'<g class="{name}"><circle cx="{q[0]:.1f}" cy="{q[1]:.1f}" r="5" fill="{col}"/><circle cx="{q[0]:.1f}" cy="{q[1]:.1f}" r="11" fill="none" stroke="{col}" class="kPulse"/><path d="M{q[0]:.1f} {q[1]:.1f}L{x2:.1f} {y2:.1f}" stroke="{col}" stroke-width="1.2"/>'
               f'<text x="{tx:.1f}" y="{y2:.1f}" dy="-0.35em" class="hmono" font-size="13" font-weight="700" fill="#FFFFFF" text-anchor="{anc}">{title}</text><text x="{tx:.1f}" y="{y2:.1f}" dy="1.25em" class="hmono" font-size="11" fill="rgba(255,255,255,.62)" text-anchor="{anc}">{sub}</text></g>')
callout('kC1',(OX+300,OY+210,0),-110,-200,'GA PLAN · TYPICAL FLOOR','SCALE 1:100 · REV C · TENDER ISSUE',8,28)
callout('kC2',(PW,PD,0),90,70,'SITE 2,140 m²','GFA 19,860 m² · 17 LEVELS',12,28,'#FFFFFF')
callout('kC3',(OX+W,OY+Dp,ZT+5*H),120,-20,'L08 POUR · 32 MPa','PT SLAB 200 · CYCLE 6 DAYS',34,58)
callout('kC4',(OX+255,OY+300,ZT+8*H),-120,-110,'SERVICES RISERS','HYD · MECH · ELEC',40,60,'#4FA3FF')
callout('kC5',(OX+W*0.5,OY+Dp,ZT+10*H),200,-60,'CURTAIN WALL · 3 QUOTES','LEVELLED · REAL LOWEST $1.84M',tG+3,92)
callout('kC6',(OX+W*0.2,OY+Dp,ZT+3*H),-120,150,'PRACTICAL COMPLETION','HANDOVER · DEFECTS 0 OPEN',tG+10,92,'#7CF29A')
kf('kPulseA',[(0,'transform:scale(.6);opacity:1'),(100,'transform:scale(1.8);opacity:0')])
css.append('.kPulse{transform-box:fill-box;transform-origin:center;animation:kPulseA 1.6s ease-out infinite}')
# bounds
pts=[P(x,y,z) for x in (-80,PW+80) for y in (-80,PD+80) for z in (0,)]+[P(x,my,z) for x in (mx-830,mx+290) for z in (ctop+120,)]+[P(OX,OY,TOP+60)]
xs=[q[0] for q in pts]; ys=[q[1] for q in pts]
vb=f'{min(xs)-20:.0f} {min(ys)-20:.0f} {max(xs)-min(xs)+40:.0f} {max(ys)-min(ys)+40:.0f}'
defs='''<defs><linearGradient id="kGA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E8F1FA" stop-opacity=".92"/><stop offset="1" stop-color="#86A2BF" stop-opacity=".75"/></linearGradient>
<linearGradient id="kGB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#AFC4DA" stop-opacity=".85"/><stop offset="1" stop-color="#4F6782" stop-opacity=".78"/></linearGradient>
<linearGradient id="kGP" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3C4C5E" stop-opacity=".9"/><stop offset="1" stop-color="#1F2833" stop-opacity=".9"/></linearGradient>
<linearGradient id="kScanG" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#E8262C" stop-opacity=".35"/><stop offset="1" stop-color="#E8262C" stop-opacity="0"/></linearGradient>
<linearGradient id="kSw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>'''
import re as _re
_vw=max(xs)-min(xs)+40; _vh=max(ys)-min(ys)+40
SC=min(840/_vw, 700/_vh)
_body=_re.sub(r'font-size="([0-9.]+)"', lambda m: f'font-size="{float(m.group(1))/SC:.0f}"', "".join(els))
_body=_re.sub(r'r="(5|11|13)"', lambda m: f'r="{float(m.group(1))/SC*0.8:.0f}"', _body)
svg=f'<svg class="hsvg" viewBox="{vb}" aria-hidden="true" preserveAspectRatio="xMidYMid meet">{defs}{_body}</svg>'
# ---------- data layer (HTML) ----------
css.append('@property --kl{syntax:"<integer>";inherits:false;initial-value:0}@property --kq{syntax:"<integer>";inherits:false;initial-value:0}@property --kd{syntax:"<integer>";inherits:false;initial-value:10}')
kf('kLv',[(0,'--kl:0'),(t0,'--kl:0'),(tEnd,'--kl:17'),(96,'--kl:17'),(100,'--kl:0')],';counter-reset:kl var(--kl)')
kf('kQt',[(0,'--kq:0'),(20,'--kq:0'),(tEnd+6,'--kq:12'),(96,'--kq:12'),(100,'--kq:0')],';counter-reset:kq var(--kq)')
kf('kDy',[(0,'--kd:10'),(8,'--kd:10'),(tEnd+8,'--kd:0'),(96,'--kd:0'),(100,'--kd:10')],';counter-reset:kd var(--kd)')
css.append('.kLv::after{content:counter(kl,decimal-leading-zero)}.kQt::after{content:counter(kq,decimal-leading-zero)}.kDy::after{content:counter(kd,decimal-leading-zero)}')
rows=[('Painting',22,44),('Plasterboard & ceilings',26,50),('Floor coverings',30,58),('Builders clean',34,64)]
rws=''
for k,(name,a1,a2) in enumerate(rows):
    kf(f'kR{k}a',win(0,a1-3)); kf(f'kR{k}b',win(a1-2,a2-3)); kf(f'kR{k}c',win(a2-2,95))
    kf(f'kR{k}w',[(0,'transform:scaleX(.06)'),(a1-3,'transform:scaleX(.12)'),(a2-3,'transform:scaleX(.6)'),(a2,'transform:scaleX(1)'),(96,'transform:scaleX(1)'),(100,'transform:scaleX(.06)')])
    rws+=(f'<div style="display: grid; grid-template-columns: 1fr 86px; gap: 6px; align-items: center; padding: 7px 0; border-top: 1px solid rgba(255,255,255,.08)">'
          f'<div><div style="font-size: 13px; font-weight: 600">{name}</div><div style="height: 3px; background: rgba(255,255,255,.1); margin-top: 6px; border-radius: 2px; overflow: hidden"><div class="kR{k}w" style="height: 3px; background: #E8262C; transform-origin: 0 50%"></div></div></div>'
          f'<div style="position: relative; height: 18px; font: 700 10.5px \'JetBrains Mono\', monospace; letter-spacing: .06em; text-align: right">'
          f'<span class="kR{k}a" style="position: absolute; right: 0; color: rgba(255,255,255,.55)">INVITED</span><span class="kR{k}b" style="position: absolute; right: 0; color: #FFB547">CHASING</span><span class="kR{k}c" style="position: absolute; right: 0; color: #7CF29A">LEVELLED ✓</span></div></div>')
PANEL=f'''<div style="position: absolute; right: 28px; bottom: 80px; width: 286px; background: rgba(16,18,22,.78); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); border: 1px solid rgba(255,255,255,.12); border-radius: 18px; padding: 16px 18px; color: #FFFFFF; box-shadow: 0 20px 50px rgba(0,0,0,.45)">
<div style="display: flex; justify-content: space-between; align-items: center; font: 700 11px 'JetBrains Mono', monospace; letter-spacing: .08em; color: rgba(255,255,255,.6); margin-bottom: 6px"><span>TENDER · WQ-2026-0042</span><span style="display: inline-flex; align-items: center; gap: 6px; color: #E8262C"><span class="kLive" style="width: 7px; height: 7px; border-radius: 50%; background: #E8262C"></span>LIVE</span></div>
{rws}
<div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 10px; padding-top: 10px; border-top: 1px solid rgba(255,255,255,.08); font-family: 'JetBrains Mono', monospace">
<div><div style="font-size: 10px; color: rgba(255,255,255,.5)">QUOTES IN</div><div class="kQt" style="font-size: 22px; font-weight: 700"></div></div>
<div><div style="font-size: 10px; color: rgba(255,255,255,.5)">LEVELS</div><div class="kLv" style="font-size: 22px; font-weight: 700"></div></div>
<div><div style="font-size: 10px; color: rgba(255,255,255,.5)">WD TO CLOSE</div><div class="kDy" style="font-size: 22px; font-weight: 700; color: #E8262C"></div></div>
</div>
<div style="font-size: 10px; color: rgba(255,255,255,.4); margin-top: 8px; font-family: 'JetBrains Mono', monospace">ILLUSTRATIVE EXAMPLE</div>
</div>'''
css.append('@keyframes kBlink{50%{opacity:.2}}.kLive{animation:kBlink 1.2s steps(1) infinite}')
# HUD corner marks + coordinates
HUD='''<div style="position: absolute; right: 28px; top: 26px; font: 500 11px 'JetBrains Mono', monospace; color: rgba(255,255,255,.45); text-align: right; line-height: 1.7">37.8136° S · 144.9631° E<br>GRID MGA55 · AHD<br><span style="color: #E8262C">●</span> MODEL SYNCED</div>
<div style="position: absolute; left: 50%; top: 26px; width: 26px; height: 26px; border-left: 1.5px solid rgba(255,255,255,.3); border-top: 1.5px solid rgba(255,255,255,.3)"></div>'''
kf('kst1',[(0,'opacity:1'),(28,'opacity:1'),(30,'opacity:.35'),(98,'opacity:.35'),(100,'opacity:1')])
kf('kst2',[(0,'opacity:.35'),(28,'opacity:.35'),(30,'opacity:1'),(round(tEnd+3),'opacity:1'),(round(tEnd+5),'opacity:.35'),(100,'opacity:.35')])
kf('kst3',[(0,'opacity:.35'),(round(tEnd+3),'opacity:.35'),(round(tEnd+5),'opacity:1'),(95,'opacity:1'),(97,'opacity:.35'),(100,'opacity:.35')])
kf('kprog',[(0,'transform:scaleX(0)'),(100,'transform:scaleX(1)')])
CSS='\n'.join(css)+'''
.hmono{font-family:'JetBrains Mono',monospace}
.hsvg{width:100%;height:100%;overflow:visible}
.kTrol,.kScan,.kSweep{transform-box:view-box}
@media (prefers-reduced-motion:reduce){[class^="kP"],[class^="kT"],[class^="kG"],.kFins,.kPod,.kRoof,.kGrid,.kSite{animation:none!important;opacity:1!important;transform:none!important}[class^="kC"],.kCrane,.kHoist,.kScreen,.kScan,.kDet,.kLit,.kSweep{animation:none!important;opacity:0!important}}
'''
HERO=f'''<section style="position: relative; background: radial-gradient(ellipse 80% 70% at 68% 45%, #1B1E24 0%, #0B0C0F 72%); color: #FFFFFF; overflow: hidden; min-height: 760px">
<div style="position: absolute; inset: 0; background-image: linear-gradient(rgba(255,255,255,.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.035) 1px, transparent 1px), linear-gradient(rgba(255,255,255,.02) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.02) 1px, transparent 1px); background-size: 96px 96px, 96px 96px, 24px 24px, 24px 24px"></div>
<div style="position: absolute; right: 3%; top: 3%; width: 56%; height: 92%">{svg}</div>
<div style="position: absolute; inset: 0; background: linear-gradient(90deg, rgba(11,12,15,.95) 0%, rgba(11,12,15,.78) 32%, rgba(11,12,15,0) 54%)"></div>
{HUD}
<div style="position: relative; max-width: 1200px; margin: 0 auto; padding: 92px 28px 0">
<div style="display: inline-flex; align-items: center; gap: 8px; background: rgba(232,38,44,.16); color: #FF8A8D; border: 1px solid rgba(232,38,44,.45); border-radius: 999px; padding: 8px 14px; font-weight: 700; font-size: 14px; margin-bottom: 24px"><span style="width: 8px; height: 8px; border-radius: 50%; background: #E8262C"></span>For Melbourne commercial builders and estimators</div>
<h1 class="h" style="font-size: 76px; line-height: .93; margin: 0 0 24px; max-width: 560px">{{{{ slogan }}}}</h1>
<p style="font-size: 20px; line-height: 1.55; color: rgba(255,255,255,.78); margin: 0 0 34px; max-width: 500px">We source, chase and level subcontractor quotes for your tenders. 3 or more comparable quotes per trade, on your deadline, without a single follow-up call.</p>
<div style="display: flex; flex-wrap: wrap; gap: 12px; align-items: center">
<button class="btn" onClick="{{{{ goQuote }}}}" style="background: #E8262C; color: #FFFFFF; font-size: 18px; padding: 18px 30px; box-shadow: 0 12px 30px rgba(232,38,44,.45)">Get a price in a minute →</button>
<a href="#pricing" style="text-decoration: none; color: #FFFFFF; font-weight: 700; padding: 16px 22px; border-radius: 999px; border: 2px solid rgba(255,255,255,.7)">See prices</a>
</div>
<div style="display: flex; flex-wrap: wrap; gap: 18px; margin-top: 30px; font-size: 14px; font-weight: 600; color: rgba(255,255,255,.7); max-width: 560px">
<span>✓ From $195 per trade</span><span>✓ 3+ quotes or $150</span><span>✓ Nothing sent in your name without your OK</span>
</div>
</div>
{PANEL}
<div style="position: absolute; left: 0; right: 0; bottom: 30px">
<div style="max-width: 1200px; margin: 0 auto; padding: 0 28px; display: flex; align-items: center; gap: 28px; font: 700 13px 'JetBrains Mono', monospace; letter-spacing: .08em">
<span class="kst1">01 DRAWINGS</span><span class="kst2">02 CONSTRUCTION</span><span class="kst3">03 HANDOVER</span>
<div style="flex: 1; max-width: 360px; height: 2px; background: rgba(255,255,255,.18); overflow: hidden"><div class="kprog" style="height: 2px; background: #E8262C; transform-origin: 0 50%"></div></div>
</div>
</div>
</section>'''
