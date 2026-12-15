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
ZT=PN*PH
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
# ---------- stage 2+3: architectural tower ----------
# volumes: (x0,y0,w,d,levels,h,kind)
VOLS=[(0,0,PW,PD,PN,PH,'podium'),
      (110,70,600,420,6,50,'diagrid'),
      (150,110,520,340,1,60,'sky'),
      (40,110,620,420,5,50,'louvre'),
      (170,40,500,380,4,50,'fins'),
      (170,40,500,380,2,46,'crown')]
CX0,CY0,CX1,CY1=290,200,450,340   # core (inside every tower volume)
seq=[]; z=0
for vi,(x0,y0,w,d,n,h,kind) in enumerate(VOLS):
    for i in range(n): seq.append((vi,x0,y0,w,d,z,z+h,kind,i)); z+=h
TOP=z; NL=len(seq)
t0=30; step=1.25
tEnd=t0+NL*step
def grp(name,start,inner,hold=92):
    kf(name,[(0,'opacity:0;transform:translateY(-34px)'),(start,'opacity:0;transform:translateY(-34px)'),(start+1.6,'opacity:1;transform:none'),(hold,'opacity:1;transform:none'),(97,'opacity:0'),(100,'opacity:0;transform:translateY(-34px)')])
    els.append(f'<g class="{name}">{inner}</g>')
def face_y(x0,x1,y,za,zb): return poly([(x0,y,za),(x1,y,za),(x1,y,zb),(x0,y,zb)])
def face_x(x,y0,y1,za,zb): return poly([(x,y0,za),(x,y1,za),(x,y1,zb),(x,y0,zb)])
for k,(vi,x0,y0,w,d,za,zb,kind,i) in enumerate(seq):
    st0=t0+k*step
    xs=[x0+j*w/4 for j in range(5)] if kind!='podium' else PXS
    ys=[y0,y0+d/2,y0+d] if kind!='podium' else PYS
    if kind=='sky': xs=[x0,x0+w/2,x0+w]; ys=[y0,y0+d]
    cl=''.join(L((x,y,za),(x,y,zb)) for x in xs for y in ys)
    slab=poly([(x0,y0,zb),(x0+w,y0,zb),(x0+w,y0+d,zb),(x0,y0+d,zb)])
    inner=f'<path d="{cl}" stroke="{"#C9CED6" if kind=="podium" else "#FFFFFF"}" stroke-width="{2.4 if kind in ("podium","sky") else 1.5}" opacity=".85"/>'
    if kind!='podium':
        inner+=f'<polygon points="{face_y(CX0,CX1,CY1,za,zb)}" fill="rgba(232,38,44,.62)" stroke="#E8262C"/><polygon points="{face_x(CX0,CY0,CY1,za,zb)}" fill="rgba(232,38,44,.42)" stroke="#E8262C"/>'
    if kind!='crown':
        inner+=f'<polygon points="{slab}" fill="rgba(255,255,255,.05)" stroke="#FFFFFF" stroke-width="1.2"/>'
        inner+=f'<polygon points="{face_y(x0,x0+w,y0+d,zb-8,zb)}" fill="#AEB5C0"/><polygon points="{face_x(x0,y0,y0+d,zb-8,zb)}" fill="#8A929E"/>'
    grp(f'kL{k}',st0,inner)
    # climbing safety screen on the 2 newest levels (tower only)
    if kind not in ('podium','crown','sky'):
        sc=f'<polygon points="{face_y(x0,x0+w,y0+d,za,zb)}" fill="rgba(232,38,44,.55)"/><polygon points="{face_x(x0,y0,y0+d,za,zb)}" fill="rgba(179,20,26,.62)"/>'
        sc+='<path d="'+''.join(L((x0,y0+d,zz),(x0+w,y0+d,zz))+L((x0,y0,zz),(x0,y0+d,zz)) for zz in range(int(za),int(zb),9))+'" stroke="#FFB3B5" stroke-width=".7" opacity=".55"/>'
        kf(f'kS{k}',[(0,'opacity:0'),(st0+.4,'opacity:0'),(st0+1.4,'opacity:1'),(st0+2*step+1,'opacity:1'),(st0+2*step+2,'opacity:0'),(100,'opacity:0')])
        els.append(f'<g class="kS{k}">{sc}</g>')
# screen brand label (follows mid tower)
# ---------- handover skin ----------
tG=tEnd+3
skins={'diagrid':('url(#kGA)','url(#kGB)'),'louvre':('url(#kGC)','url(#kGD)'),'fins':('url(#kGA)','url(#kGB)')}
for k,(vi,x0,y0,w,d,za,zb,kind,i) in enumerate(seq):
    g=''; dl=tG+k*0.75
    if kind in skins:
        fa,fb=skins[kind]; mod=50
        for xx in range(0,int(w),mod): g+=f'<polygon points="{face_y(x0+xx+2,x0+xx+mod-2,y0+d,za+9,zb-2)}" fill="{fa}"/>'
        for yy in range(0,int(d),mod): g+=f'<polygon points="{face_x(x0,y0+yy+2,y0+yy+mod-2,za+9,zb-2)}" fill="{fb}"/>'
        g+=f'<polygon points="{face_y(x0,x0+w,y0+d,za,za+9)}" fill="#2B3038"/><polygon points="{face_x(x0,y0,y0+d,za,za+9)}" fill="#22262D"/>'
        if kind=='louvre':
            lv=''.join(L((x0,y0+d+4,zz),(x0+w,y0+d+4,zz))+L((x0-4,y0,zz),(x0-4,y0+d,zz)) for zz in range(int(za)+14,int(zb),9))
            g+=f'<path d="{lv}" stroke="#D9DEE5" stroke-width="1.3" opacity=".85"/>'
    elif kind=='podium':
        g+=f'<polygon points="{face_y(x0,x0+w,y0+d,za+4,zb-12)}" fill="url(#kGP)"/><polygon points="{face_x(x0,y0,y0+d,za+4,zb-12)}" fill="url(#kGP)" opacity=".85"/>'
        if i==0:  # colonnade
            g+='<path d="'+''.join(L((xx,y0+d+40,0),(xx,y0+d+40,PH-10)) for xx in range(40,int(w),70))+'" stroke="#E6E9EE" stroke-width="4"/>'
    elif kind=='sky':
        trees=''
        for (tx,ty) in [(190,420),(260,440),(330,425),(560,430),(620,410),(170,300),(175,200),(640,330)]:
            q=P(tx,ty,za+18); trees+=f'<circle cx="{q[0]:.1f}" cy="{q[1]:.1f}" r="16" fill="#3FA864" opacity=".85"/><circle cx="{q[0]+7:.1f}" cy="{q[1]-6:.1f}" r="10" fill="#7CF29A" opacity=".55"/>'
        g+=f'<polygon points="{poly([(x0,y0,za+2),(x0+w,y0,za+2),(x0+w,y0+d,za+2),(x0,y0+d,za+2)])}" fill="rgba(124,242,154,.12)"/>{trees}'
        g+=f'<path d="{L((x0,y0+d,zb-18),(x0+w,y0+d,zb-18))}{L((x0,y0,zb-18),(x0,y0+d,zb-18))}" stroke="#FFFFFF" stroke-width="1.5"/>'
    elif kind=='crown':
        bl=''.join(f'<polygon points="{poly([(x0+xx,y0+d,za),(x0+xx+10,y0+d,za),(x0+xx+10,y0+d,zb+ (30 if xx%100==0 else 0)),(x0+xx,y0+d,zb+(30 if xx%100==0 else 0))])}" fill="#F3F4F6"/>' for xx in range(0,int(w)+1,50))
        bl+=''.join(f'<polygon points="{poly([(x0,y0+yy,za),(x0,y0+yy+10,za),(x0,y0+yy+10,zb),(x0,y0+yy,zb)])}" fill="#C9CED6"/>' for yy in range(0,int(d)+1,50))
        g+=bl
    if g:
        kf(f'kK{k}',[(0,'opacity:0'),(dl,'opacity:0'),(dl+1.5,'opacity:1'),(93,'opacity:1'),(97,'opacity:0'),(100,'opacity:0')])
        els.append(f'<g class="kK{k}">{g}</g>')
# diagrid exoskeleton over diagrid volume (both faces)
dv=VOLS[1]; x0,y0,w,d=dv[0],dv[1],dv[2],dv[3]; za=PN*PH; zb=za+dv[4]*dv[5]
dg=''
for xx in range(0,int(w),150):
    for zz in (za, za+150):
        dg+=L((x0+xx,y0+d+5,zz),(x0+xx+150,y0+d+5,zz+150))+L((x0+xx+150,y0+d+5,zz),(x0+xx,y0+d+5,zz+150))
for yy in range(0,int(d),140):
    for zz in (za, za+150):
        dg+=L((x0-5,y0+yy,zz),(x0-5,y0+yy+140,zz+150))+L((x0-5,y0+yy+140,zz),(x0-5,y0+yy,zz+150))
kf('kDg',[(0,'opacity:0;stroke-dashoffset:1'),(tG+2,'opacity:1;stroke-dashoffset:1'),(tG+8,'stroke-dashoffset:0;opacity:1'),(93,'opacity:1;stroke-dashoffset:0'),(97,'opacity:0'),(100,'opacity:0;stroke-dashoffset:1')])
els.append(f'<path class="kDg" pathLength="1" stroke-dasharray="1" d="{dg}" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round"/>')
# fins on upper volume
fv=VOLS[4]; zF0=TOP-VOLS[5][4]*VOLS[5][5]-fv[4]*fv[5]; zF1=TOP-VOLS[5][4]*VOLS[5][5]
fins=''.join(L((fv[0]+xx,fv[1]+fv[3]+8,zF0),(fv[0]+xx,fv[1]+fv[3]+8,zF1)) for xx in range(0,fv[2]+1,50))+''.join(L((fv[0]-8,fv[1]+yy,zF0),(fv[0]-8,fv[1]+yy,zF1)) for yy in range(0,fv[3]+1,50))
kf('kFin',win(tG+NL*0.75-3,93))
els.append(f'<path class="kFin" d="{fins}" stroke="#FFFFFF" stroke-width="2.6"/>')
# lit windows across glazed volumes
lit=''
gl=[s for s in seq if s[7] in skins]
for _ in range(60):
    vi,x0,y0,w,d,za,zb,kind,i=random.choice(gl)
    if random.random()<.6:
        xx=random.randrange(0,int(w),50); pts=[(x0+xx+7,y0+d,za+13),(x0+xx+43,y0+d,za+13),(x0+xx+43,y0+d,zb-5),(x0+xx+7,y0+d,zb-5)]
    else:
        yy=random.randrange(0,int(d),50); pts=[(x0,y0+yy+7,za+13),(x0,y0+yy+43,za+13),(x0,y0+yy+43,zb-5),(x0,y0+yy+7,zb-5)]
    lit+=f'<polygon points="{poly(pts)}"/>'
kf('kLit',win(tG+14,92))
els.append(f'<g class="kLit" fill="#FFE2B0" opacity=".95">{lit}</g>')
# roof + red crown band + canopy
cv=VOLS[5]; r=TOP
kf('kRoof',win(tG+NL*0.75-1,93))
roof=poly([(cv[0],cv[1],r),(cv[0]+cv[2],cv[1],r),(cv[0]+cv[2],cv[1]+cv[3],r),(cv[0],cv[1]+cv[3],r)])
band=f'<polygon points="{face_y(cv[0],cv[0]+cv[2],cv[1]+cv[3],r-14,r)}" fill="#E8262C"/><polygon points="{face_x(cv[0],cv[1],cv[1]+cv[3],r-14,r)}" fill="#B3141A"/>'
can=poly([(250,PD,PH-6),(570,PD,PH-6),(570,PD+90,PH-6),(250,PD+90,PH-6)])
els.append(f'<g class="kRoof"><polygon points="{roof}" fill="#1D2127" stroke="#E8262C" stroke-width="1.2"/>{band}<polygon points="{can}" fill="#E8262C"/></g>')
# risers
kf('kRiser',[(0,'stroke-dashoffset:1;opacity:0'),(t0,'stroke-dashoffset:1;opacity:1'),(tEnd,'stroke-dashoffset:0;opacity:1'),(92,'stroke-dashoffset:0;opacity:.9'),(97,'opacity:0'),(100,'opacity:0;stroke-dashoffset:1')])
for dx,col in [(310,'#4FA3FF'),(325,'#FFB547'),(340,'#7CF29A')]:
    els.append(f'<path class="kRiser" pathLength="1" stroke-dasharray="1" d="{L((dx,CY1+12,0),(dx,CY1+12,TOP))}" stroke="{col}" stroke-width="2.4"/>')
# sweep over tower faces
kf('kSweep',[(0,'transform:translateX(-1600px)'),(82,'transform:translateX(-1600px)'),(91,'transform:translateX(1600px)'),(100,'transform:translateX(1600px)')])
clips=''.join(f'<polygon points="{face_y(v[0],v[0]+v[2],v[1]+v[3],a,b)}"/><polygon points="{face_x(v[0],v[1],v[1]+v[3],a,b)}"/>' for v,a,b in [(VOLS[1],PN*PH,PN*PH+300),(VOLS[3],PN*PH+360,PN*PH+610),(VOLS[4],PN*PH+610,PN*PH+810)])
els.append(f'<clipPath id="kClip">{clips}</clipPath><g clip-path="url(#kClip)"><rect class="kSweep" x="-200" y="-3000" width="200" height="6000" fill="url(#kSw)" transform="rotate(22)"/></g>')
# ---------- tower crane (hammerhead, detailed) ----------
mx,my=VOLS[3][0]+VOLS[3][2]+150,250; MS=34; ctop=TOP+150
mast=''
for (ax,ay) in [(mx,my),(mx+MS,my),(mx+MS,my+MS),(mx,my+MS)]: mast+=L((ax,ay,0),(ax,ay,ctop))
for z in range(0,ctop,MS):
    mast+=L((mx,my+MS,z),(mx+MS,my+MS,z))+L((mx,my,z),(mx,my+MS,z))
    mast+=L((mx,my+MS,z),(mx+MS,my+MS,z+MS))+L((mx,my,z+MS),(mx,my+MS,z))
    mast+=L((mx+MS,my,z),(mx+MS,my+MS,z+MS))
# base
base=''.join(L((mx+MS/2+dx*90,my+MS/2+dy*90,0),(mx+MS/2-dx*90,my+MS/2-dy*90,0)) for dx,dy in [(1,0),(0,1)])
bpad=poly([(mx-50,my-50,0),(mx+MS+50,my-50,0),(mx+MS+50,my+MS+50,0),(mx-50,my+MS+50,0)])
# ties to building
ties=''
for zt in (PN*PH+250, PN*PH+560):
    ties+=L((mx,my,zt),(VOLS[3][0]+VOLS[3][2],my-30,zt))+L((mx,my+MS,zt),(VOLS[3][0]+VOLS[3][2],my+MS+30,zt))
# slewing unit + cab
ring=poly([(mx-10,my-10,ctop),(mx+MS+10,my-10,ctop),(mx+MS+10,my+MS+10,ctop),(mx-10,my+MS+10,ctop)])
slew=f'<polygon points="{face_y(mx-10,mx+MS+10,my+MS+10,ctop,ctop+22)}" fill="#E8262C"/><polygon points="{face_x(mx-10,my-10,my+MS+10,ctop,ctop+22)}" fill="#B3141A"/><polygon points="{poly([(mx-10,my-10,ctop+22),(mx+MS+10,my-10,ctop+22),(mx+MS+10,my+MS+10,ctop+22),(mx-10,my+MS+10,ctop+22)])}" fill="#FF5A5F"/>'
cab=f'<polygon points="{face_y(mx-34,mx-4,my+MS+12,ctop+4,ctop+40)}" fill="#F3F4F6"/><polygon points="{face_x(mx-34,my+4,my+MS+12,ctop+4,ctop+40)}" fill="#C9CED6"/><polygon points="{face_y(mx-31,mx-7,my+MS+13,ctop+18,ctop+36)}" fill="#4FA3FF" opacity=".75"/>'
# jib: triangular lattice (2 bottom chords, 1 top chord)
J0,J1=mx-760,mx+MS; zj=ctop+22
yb1,yb2,yt=my,my+MS,my+MS/2
jib=L((J0,yb1,zj),(J1,yb1,zj))+L((J0,yb2,zj),(J1,yb2,zj))+L((J0+20,yt,zj+30),(J1,yt,zj+30))
for x in range(int(J0),int(J1),38):
    jib+=L((x,yb2,zj),(x+19,yt,zj+30))+L((x+19,yt,zj+30),(x+38,yb2,zj))+L((x,yb1,zj),(x+19,yt,zj+30))+L((x,yb1,zj),(x,yb2,zj))
# counter-jib + counterweights
C0,C1=mx+MS,mx+MS+260
cj=L((C0,yb1,zj),(C1,yb1,zj))+L((C0,yb2,zj),(C1,yb2,zj))+L((C1,yb1,zj),(C1,yb2,zj))
for x in range(int(C0),int(C1),26): cj+=L((x,yb1,zj),(x+26,yb2,zj))
cw=''
for k2 in range(4):
    xx=C1-90+k2*22
    cw+=f'<polygon points="{face_y(xx,xx+20,yb2+2,zj-46,zj)}" fill="#9AA3AF"/><polygon points="{face_x(xx,yb1-2,yb2+2,zj-46,zj)}" fill="#6F7783"/>'
# A-frame apex + pendants
apex=(mx+MS/2,my+MS/2,zj+150)
af=L((mx,my,zj),apex)+L((mx+MS,my+MS,zj),apex)+L((mx,my+MS,zj),apex)+L((mx+MS,my,zj),apex)
pend=L(apex,(J0+260,yt,zj+30))+L(apex,(J0+560,yt,zj+30))+L(apex,(C1,yt,zj))
# trolley + hook block (animated together)
tx0=J0+80; tx1=mx-200
tr0=P(tx0,yt,zj); tr1=P(tx1,yt,zj); ddx,ddy=tr1[0]-tr0[0],tr1[1]-tr0[1]
hk=P(tx0,yt,TOP+60)
trol=(f'<polygon points="{poly([(tx0-14,yb1,zj-2),(tx0+14,yb1,zj-2),(tx0+14,yb2,zj-2),(tx0-14,yb2,zj-2)])}" fill="#F3F4F6"/>'
      f'<path d="M{tr0[0]-3:.1f} {tr0[1]:.1f}L{hk[0]-3:.1f} {hk[1]:.1f}M{tr0[0]+3:.1f} {tr0[1]:.1f}L{hk[0]+3:.1f} {hk[1]:.1f}" stroke="#E6E9EE" stroke-width="1"/>'
      f'<g transform="translate({hk[0]:.1f} {hk[1]:.1f})"><rect x="-11" y="0" width="22" height="20" rx="3" fill="#FFB547"/><circle cx="0" cy="10" r="5" fill="#1D2127"/><path d="M0 20V30A8 8 0 1 1 -8 38" stroke="#E6E9EE" stroke-width="3" fill="none"/>'
      f'<path d="M0 46L-40 72M0 46L40 72" stroke="#E6E9EE" stroke-width="1"/><polygon points="-48,72 48,72 56,84 -40,84" fill="#C9CED6"/><polygon points="-40,84 56,84 56,90 -40,90" fill="#8A929E"/></g>')
kf('kCrane',win(t0-3,tEnd+4))
kf('kTrol',[(0,'transform:translate(0,0)'),(t0,'transform:translate(0,0)'),(t0+8,f'transform:translate({ddx:.0f}px,{ddy:.0f}px)'),(t0+16,'transform:translate(0,0)'),(t0+24,f'transform:translate({ddx*.55:.0f}px,{ddy*.55:.0f}px)'),(tEnd+4,'transform:translate(0,0)'),(100,'transform:translate(0,0)')])
lamp=P(*apex)
els.append(f'<g class="kCrane"><polygon points="{bpad}" fill="rgba(201,206,214,.18)" stroke="#9AA3AF"/><path d="{base}" stroke="#9AA3AF" stroke-width="4"/>'
           f'<path d="{mast}" stroke="#E8262C" stroke-width="1.5" fill="none"/><path d="{ties}" stroke="#E8262C" stroke-width="2"/>'
           f'<polygon points="{ring}" fill="#2A2F37"/>{slew}{cab}'
           f'<path d="{jib}" stroke="#E8262C" stroke-width="1.4" fill="none"/><path d="{cj}" stroke="#E8262C" stroke-width="1.4" fill="none"/>{cw}'
           f'<path d="{af}" stroke="#E8262C" stroke-width="2.2"/><path d="{pend}" stroke="#F3F4F6" stroke-width="1" opacity=".8"/>'
           f'<circle class="kBeacon" cx="{lamp[0]:.1f}" cy="{lamp[1]:.1f}" r="6" fill="#FF3B3B"/>'
           f'<g class="kTrol">{trol}</g></g>')
css.append('@keyframes kBeac{0%,60%{opacity:1}61%,100%{opacity:.15}}.kBeacon{animation:kBeac 1.1s infinite}')
# hoist on louvre volume face
hx,hy=VOLS[1][0]+VOLS[1][2]-70,VOLS[1][1]+VOLS[1][3]+44
hm=L((hx,hy,0),(hx,hy,TOP-80))+L((hx+24,hy,0),(hx+24,hy,TOP-80))+''.join(L((hx,hy,zz),(hx+24,hy,zz+24)) for zz in range(0,TOP-80,24))
kf('kHoist',win(t0+4,tEnd+6))
car0=P(hx-8,hy+6,30)
kf('kCar',[(0,'transform:translateY(0)'),(t0+6,'transform:translateY(0)'),(t0+14,f'transform:translateY({-420*st:.0f}px)'),(t0+20,f'transform:translateY({-150*st:.0f}px)'),(t0+27,f'transform:translateY({-(TOP-160)*st:.0f}px)'),(tEnd+4,'transform:translateY(0)'),(100,'transform:translateY(0)')])
els.append(f'<g class="kHoist"><path d="{hm}" stroke="#FFB547" stroke-width="1.3" fill="none"/><rect class="kCar" x="{car0[0]-12:.1f}" y="{car0[1]-30:.1f}" width="26" height="30" fill="#FFB547"/></g>')

# ---------- callouts (leader + label), per stage ----------
def callout(name, anchor, dx, dy, title, sub, a, b, col='#E8262C'):
    q=P(*anchor); x2,y2=q[0]+dx*1.6,q[1]+dy*1.6
    kf(name,win(a,b))
    anc='end' if dx<0 else 'start'; tx=x2+(-8 if dx<0 else 8)
    els.append(f'<g class="{name}"><circle cx="{q[0]:.1f}" cy="{q[1]:.1f}" r="5" fill="{col}"/><circle cx="{q[0]:.1f}" cy="{q[1]:.1f}" r="11" fill="none" stroke="{col}" class="kPulse"/><path d="M{q[0]:.1f} {q[1]:.1f}L{x2:.1f} {y2:.1f}" stroke="{col}" stroke-width="1.2"/>'
               f'<text x="{tx:.1f}" y="{y2:.1f}" dy="-0.35em" class="hmono" font-size="13" font-weight="700" fill="#FFFFFF" text-anchor="{anc}">{title}</text><text x="{tx:.1f}" y="{y2:.1f}" dy="1.25em" class="hmono" font-size="11" fill="rgba(255,255,255,.62)" text-anchor="{anc}">{sub}</text></g>')
callout('kC1',(OX+300,OY+210,0),60,-430,'GA PLAN · TYPICAL FLOOR','SCALE 1:100 · REV C · TENDER ISSUE',8,28)
callout('kC2',(PW,PD,0),-300,70,'SITE 2,140 m²','GFA 24,600 m² · 21 LEVELS',12,28,'#FFFFFF')
callout('kC3',(710,490,PN*PH+150),110,-340,'DIAGRID L04–L09','PT SLAB 200 · 32 MPa · CYCLE 6 DAYS',34,58)
callout('kC4',(325,CY1+12,PN*PH+500),420,-330,'SERVICES RISERS','HYD · MECH · ELEC',40,60,'#4FA3FF')
callout('kC7',(410,520,PN*PH+330),-380,150,'SKY GARDEN L10','CANTILEVER 4.2 m OVER',tG+2,92,'#7CF29A')
callout('kC5',(420,420,PN*PH+700),190,-80,'CURTAIN WALL · 3 QUOTES','LEVELLED · REAL LOWEST $1.84M',tG+6,92)
callout('kC6',(200,PD,PH),-120,140,'PRACTICAL COMPLETION','HANDOVER · DEFECTS 0 OPEN',tG+12,92,'#FFFFFF')
kf('kPulseA',[(0,'transform:scale(.6);opacity:1'),(100,'transform:scale(1.8);opacity:0')])
css.append('.kPulse{transform-box:fill-box;transform-origin:center;animation:kPulseA 1.6s ease-out infinite}')
# bounds
pts=[P(x,y,z) for x in (-80,PW+80) for y in (-80,PD+100) for z in (0,)]+[P(x,my,z) for x in (mx-780,mx+320) for z in (ctop+190,)]+[P(170,40,TOP+60),P(mx+300,my,0)]
xs=[q[0] for q in pts]; ys=[q[1] for q in pts]
vb=f'{min(xs)-20:.0f} {min(ys)-20:.0f} {max(xs)-min(xs)+40:.0f} {max(ys)-min(ys)+40:.0f}'
defs='''<defs><linearGradient id="kGA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E8F1FA" stop-opacity=".92"/><stop offset="1" stop-color="#86A2BF" stop-opacity=".75"/></linearGradient>
<linearGradient id="kGB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#AFC4DA" stop-opacity=".85"/><stop offset="1" stop-color="#4F6782" stop-opacity=".78"/></linearGradient>
<linearGradient id="kGC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C7D3DF" stop-opacity=".9"/><stop offset="1" stop-color="#5C6F84" stop-opacity=".82"/></linearGradient>
<linearGradient id="kGD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8FA3B8" stop-opacity=".88"/><stop offset="1" stop-color="#394A5C" stop-opacity=".85"/></linearGradient>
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
kf('kLv',[(0,'--kl:0'),(t0,'--kl:0'),(tEnd,'--kl:21'),(96,'--kl:21'),(100,'--kl:0')],';counter-reset:kl var(--kl)')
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
.kTrol,.kScan,.kSweep,.kCar{transform-box:view-box}
@media (prefers-reduced-motion:reduce){[class^="kL"],[class^="kK"],.kFin,.kDg,.kRoof,.kGrid,.kSite{animation:none!important;opacity:1!important;transform:none!important}[class^="kC"],.kCrane,.kHoist,[class^="kS"],.kScan,.kDet,.kLit,.kSweep{animation:none!important;opacity:0!important}}
'''
HERO=f'''<section style="position: relative; background: radial-gradient(ellipse 80% 70% at 68% 45%, #1B1E24 0%, #0B0C0F 72%); color: #FFFFFF; overflow: hidden; min-height: 760px">
<div style="position: absolute; inset: 0; background-image: linear-gradient(rgba(255,255,255,.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.035) 1px, transparent 1px), linear-gradient(rgba(255,255,255,.02) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.02) 1px, transparent 1px); background-size: 96px 96px, 96px 96px, 24px 24px, 24px 24px"></div>
<div style="position: absolute; right: 21%; top: 4%; width: 41%; height: 93%">{svg}</div>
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
