# Original animated hero v2: drawings -> construction -> handover, with data layer. SVG + CSS only.
import math, random
random.seed(11)
T=20; D=4.2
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
# geometry: U-shaped commercial building on a podium, crane in the courtyard
PW,PD,PN,PH=1080,1000,2,64        # podium (whole site)
ZP=PN*PH
LH=46                             # typical floor-to-floor
# wings: name, x0,y0,x1,y1, levels above podium, kind
WINGS=[('B',40,40,1040,300,12,'glass'),     # back wing, tallest
       ('R',800,300,1040,960,9,'louvre'),   # right wing (inner face visible)
       ('L',40,300,280,960,6,'diagrid')]    # left wing, nearest, roof garden
CORES={'B':(480,100,640,240),'R':(860,560,980,700),'L':(100,560,220,700)}
PXS=[0,216,432,648,864,1080]; PYS=[0,250,500,750,1000]
CRX,CRY=520,620                   # crane mast in the courtyard
els=[]
# ---------- context (always faint) ----------
ctx=''
for (x0,y0,w,d,h) in [(-760,-120,480,420,260),(1020,-460,420,320,520),(-700,1160,620,300,170),(1280,520,360,360,330),(-900,380,300,260,120)]:
    ctx+=box_edges(x0,y0,x0+w,y0+d,0,h)
    for z in range(40,h,40): ctx+=path([(x0,y0+d,z),(x0+w,y0+d,z),(x0+w,y0,z)],False)
road=L((-1100,-260,0),(1700,-260,0))+L((-1100,-200,0),(1700,-200,0))+L((1180,-900,0),(1180,1500,0))+L((1240,-900,0),(1240,1500,0))
els.append(f'<g opacity=".16" stroke="#FFFFFF" stroke-width="1" fill="none"><path d="{ctx}"/><path d="{road}" stroke-dasharray="20 14"/></g>')
sb=path([(-60,-60,0),(PW+60,-60,0),(PW+60,PD+60,0),(-60,PD+60,0)])
kf('kSite',[(0,'opacity:0'),(14,'opacity:0'),(19,'opacity:.7'),(94,'opacity:.7'),(98,'opacity:0'),(100,'opacity:0')])
els.append(f'<path class="kSite" d="{sb}" stroke="#E8262C" stroke-width="1.6" stroke-dasharray="18 6 4 6" fill="none"/>')
# ---------- stage 1: survey grid -> drawing sheet -> GA plan ----------
SX0,SY0,SX1,SY1=-230,-300,1310,1230          # drawing sheet on the ground plane
def drawon(name,a,b,keep=.55):
    kf(name,[(0,'stroke-dashoffset:1;opacity:0'),(a,'stroke-dashoffset:1;opacity:1'),(b,'stroke-dashoffset:0;opacity:1'),(30,'opacity:1;stroke-dashoffset:0'),(38,f'opacity:{keep};stroke-dashoffset:0'),(90,f'opacity:{keep};stroke-dashoffset:0'),(96,'opacity:0;stroke-dashoffset:0'),(100,'opacity:0;stroke-dashoffset:1')])
# 1) measuring tape: dimension string sweeps from one side to the other
tape=L((0,-120,0),(PW,-120,0))
drawon('kTape',0.5,5,.4)
els.append(f'<path class="kTape" pathLength="1" stroke-dasharray="1" d="{tape}" stroke="#E8262C" stroke-width="2.4" fill="none"/>')
ticks=''.join(L((x,-140,0),(x,-100,0)) for x in range(0,PW+1,54))
kf('kTick',[(0,'opacity:0'),(1,'opacity:0'),(5,'opacity:.8'),(30,'opacity:.8'),(38,'opacity:.3'),(90,'opacity:.3'),(96,'opacity:0'),(100,'opacity:0')])
els.append(f'<path class="kTick" d="{ticks}" stroke="#FF8A8D" stroke-width="1" fill="none"/>')
# running chainage readout that travels with the tape head
hq=P(PW,-150,0)
kf('kHead',[(0,'opacity:0'),(.5,'opacity:1'),(6,'opacity:1'),(9,'opacity:0'),(100,'opacity:0')])
css.append('@property --kch{syntax:"<integer>";inherits:false;initial-value:0}')
kf('kChain',[(0,'--kch:0'),(.5,'--kch:0'),(5,'--kch:45000'),(100,'--kch:45000')],';counter-reset:kch var(--kch)')
css.append('.kChain::after{content:counter(kch) " mm"}')
els.append(f'<g class="kHead"><foreignObject x="{hq[0]-20:.1f}" y="{hq[1]-150:.1f}" width="520" height="110"><div xmlns="http://www.w3.org/1999/xhtml" style="font-family: JetBrains Mono, monospace; color: #FFFFFF"><div style="font-size: 22px; color: #FF8A8D; letter-spacing: .1em">SET-OUT · GRID A–F</div><div class="kChain" style="font-size: 44px; font-weight: 700"></div></div></foreignObject></g>')
# 2) grid lines shoot across one by one, then the cross lines
for i,x in enumerate(PXS):
    a=2+i*1.0; drawon(f'kGx{i}',a,a+3,.4)
    els.append(f'<path class="kGx{i}" pathLength="1" stroke-dasharray="1" d="{L((x,SY0+60,0),(x,SY1-60,0))}" stroke="#FFFFFF" stroke-width="1.3" fill="none"/>')
for i,y in enumerate(PYS):
    a=6+i*1.0; drawon(f'kGy{i}',a,a+3,.4)
    els.append(f'<path class="kGy{i}" pathLength="1" stroke-dasharray="1" d="{L((SX0+60,y,0),(SX1-60,y,0))}" stroke="#FFFFFF" stroke-width="1.3" fill="none"/>')
# grid bubbles pop at line ends
bub=''
for i,x in enumerate(PXS):
    q=P(x,-200,0); kf(f'kBx{i}',win(3+i*1.0,90)); bub+=f'<g class="kBx{i}"><circle cx="{q[0]:.1f}" cy="{q[1]:.1f}" r="13" fill="#0C0D10" stroke="#FFFFFF"/><text x="{q[0]:.1f}" y="{q[1]+4.5:.1f}" class="hmono" font-size="12" text-anchor="middle" fill="#FFFFFF">{"ABCDEF"[i]}</text></g>'
for i,y in enumerate(PYS):
    q=P(SX1-40,y,0); kf(f'kBy{i}',win(7+i*1.0,90)); bub+=f'<g class="kBy{i}"><circle cx="{q[0]:.1f}" cy="{q[1]:.1f}" r="13" fill="#0C0D10" stroke="#FFFFFF"/><text x="{q[0]:.1f}" y="{q[1]+4.5:.1f}" class="hmono" font-size="12" text-anchor="middle" fill="#FFFFFF">{i+1}</text></g>'
els.append(bub)
# 3) intersections light up and connect (node network)
nodes=''
for j,y in enumerate(PYS):
    for i,x in enumerate(PXS):
        q=P(x,y,0); d=11+((i+j)%6)*0.35
        nodes+=f'<circle class="kN{(i+j)%6}" cx="{q[0]:.1f}" cy="{q[1]:.1f}" r="5" fill="#E8262C"/>'
for k in range(6):
    a=11+k*0.35
    kf(f'kN{k}',[(0,'opacity:0'),(a,'opacity:0'),(a+.4,'opacity:1'),(a+1.2,'opacity:.9'),(30,'opacity:.9'),(36,'opacity:0'),(100,'opacity:0')])
# diagonal "connect" links between nodes (bracing network)
links=''
for j in range(len(PYS)-1):
    for i in range(len(PXS)-1):
        links+=L((PXS[i],PYS[j],0),(PXS[i+1],PYS[j+1],0)) if (i+j)%2==0 else L((PXS[i+1],PYS[j],0),(PXS[i],PYS[j+1],0))
drawon('kLink',12,16,.0)
els.append(f'<path class="kLink" pathLength="1" stroke-dasharray="1" d="{links}" stroke="#E8262C" stroke-width="1" opacity=".7" fill="none"/>{nodes}')
# 4) the grid becomes a drawing sheet: border, inner frame, title block on the ground plane
sheet=path([(SX0,SY0,0),(SX1,SY0,0),(SX1,SY1,0),(SX0,SY1,0)])
inner=path([(SX0+24,SY0+24,0),(SX1-24,SY0+24,0),(SX1-24,SY1-24,0),(SX0+24,SY1-24,0)])
drawon('kSheet',13,18,.35)
els.append(f'<path class="kSheet" pathLength="1" stroke-dasharray="1" d="{sheet}{inner}" stroke="#FFFFFF" stroke-width="1.6" fill="none"/>')
# 5) GA plan of the U-shaped building draws on top of the sheet
pod=path([(0,0,0),(PW,0,0),(PW,PD,0),(0,PD,0)])
U=path([(40,40,0),(1040,40,0),(1040,960,0),(800,960,0),(800,300,0),(280,300,0),(280,960,0),(40,960,0)])
cores=''.join(path([(a,b,0),(c,b,0),(c,d,0),(a,d,0)]) for (a,b,c,d) in CORES.values())
parts=(L((40,170,0),(480,170,0))+L((640,170,0),(1040,170,0))+L((160,300,0),(160,960,0))+L((920,300,0),(920,960,0))
       +''.join(L((40,y,0),(160,y,0))+L((920,y,0),(1040,y,0)) for y in (420,780,880))+''.join(L((x,40,0),(x,170,0)) for x in (200,340,760,900)))
stairs=''.join(L((490,110+k,0),(550,110+k,0))+L((570,110+k,0),(630,110+k,0)) for k in range(0,120,10))
yard=path([(330,360,0),(750,360,0),(750,940,0),(330,940,0)])+''.join(path([(x,y,0),(x+80,y,0),(x+80,y+80,0),(x,y+80,0)]) for x,y in [(360,420),(640,420),(360,820),(640,820)])
kf('kDraw',[(0,'stroke-dashoffset:1;opacity:1'),(16,'stroke-dashoffset:1'),(25,'stroke-dashoffset:0'),(30,'opacity:1'),(38,'opacity:.4'),(90,'stroke-dashoffset:0;opacity:.4'),(96,'opacity:0'),(100,'opacity:0;stroke-dashoffset:1')])
els.append(f'<g fill="none"><path class="kDraw" pathLength="1" stroke-dasharray="1" d="{pod}" stroke="#FFFFFF" stroke-width="2.2"/>'
           f'<path class="kDraw" pathLength="1" stroke-dasharray="1" d="{U}" stroke="#FFFFFF" stroke-width="2.4"/>'
           f'<path class="kDraw" pathLength="1" stroke-dasharray="1" d="{cores}" stroke="#E8262C" stroke-width="2.6"/></g>')
kf('kDet',[(0,'opacity:0'),(19,'opacity:0'),(24,'opacity:.75'),(32,'opacity:.75'),(40,'opacity:.2'),(90,'opacity:.2'),(96,'opacity:0'),(100,'opacity:0')])
cols=''.join(f'<polygon points="{poly([(x-9,y-9,0),(x+9,y-9,0),(x+9,y+9,0),(x-9,y+9,0)])}"/>' for x in PXS for y in PYS)
dims=''
for x1,x2 in zip(PXS,PXS[1:]):
    m=P((x1+x2)/2,-160,0); dims+=L((x1,-120,0),(x2,-120,0))
    els.append(f'<text class="kTick hmono" x="{m[0]:.1f}" y="{m[1]:.1f}" font-size="11" text-anchor="middle" fill="#FFFFFF">9000</text>')
els.append(f'<g class="kDet"><path d="{parts}{stairs}" stroke="#FFFFFF" stroke-width="1" fill="none"/><path d="{yard}" stroke="#7CF29A" stroke-width="1" fill="none" opacity=".8"/><g fill="#FFFFFF">{cols}</g></g>')
s1,s2=P(-120,640,0),P(PW+120,640,0)
els.append(f'<g class="kDet"><path d="M{s1[0]:.1f} {s1[1]:.1f}L{s2[0]:.1f} {s2[1]:.1f}" stroke="#E8262C" stroke-width="1.5" stroke-dasharray="26 6 4 6"/><circle cx="{s2[0]:.1f}" cy="{s2[1]:.1f}" r="11" fill="#E8262C"/><text x="{s2[0]:.1f}" y="{s2[1]+4:.1f}" font-size="11" text-anchor="middle" fill="#fff" class="hmono">A</text></g>')
kf('kScan',[(0,'transform:translateY(-300px);opacity:0'),(16.5,'transform:translateY(-300px);opacity:0'),(17,'opacity:.9;transform:translateY(-300px)'),(27,'transform:translateY(300px);opacity:.9'),(29,'opacity:0'),(100,'opacity:0;transform:translateY(300px)')])
c0=P(PW/2,PD/2,0)
els.append(f'<g class="kScan"><rect x="{c0[0]-800:.1f}" y="{c0[1]-2:.1f}" width="1600" height="3" fill="#E8262C"/><rect x="{c0[0]-800:.1f}" y="{c0[1]-60:.1f}" width="1600" height="58" fill="url(#kScanG)"/></g>')
# ---------- stage 2+3: construction + handover ----------
NLV=PN+max(w[5] for w in WINGS)
t0=30; step=1.8
tEnd=t0+NLV*step
tG=tEnd+3
def grp(name,start,inner,hold=92):
    kf(name,[(0,'opacity:0;transform:translateY(-34px)'),(start,'opacity:0;transform:translateY(-34px)'),(start+1.6,'opacity:1;transform:none'),(hold,'opacity:1;transform:none'),(97,'opacity:0'),(100,'opacity:0;transform:translateY(-34px)')])
    els.append(f'<g class="{name}">{inner}</g>')
def face_y(x0,x1,y,za,zb): return poly([(x0,y,za),(x1,y,za),(x1,y,zb),(x0,y,zb)])
def face_x(x,y0,y1,za,zb): return poly([(x,y0,za),(x,y1,za),(x,y1,zb),(x,y0,zb)])
def sp(a,b,n): return [a+(b-a)*j/n for j in range(n+1)]
gid=[0]
def nid(p): gid[0]+=1; return f'{p}{gid[0]}'
sweep_faces=[]; lit_faces=[]
# podium levels
for i in range(PN):
    za,zb=i*PH,(i+1)*PH; st0=t0+i*step
    cl=''.join(L((x,y,za),(x,y,zb)) for x in PXS for y in PYS)
    slab=poly([(0,0,zb),(PW,0,zb),(PW,PD,zb),(0,PD,zb)])
    inner=(f'<path d="{cl}" stroke="#C9CED6" stroke-width="2.4" opacity=".85"/><polygon points="{slab}" fill="rgba(255,255,255,.05)" stroke="#FFFFFF" stroke-width="1.2"/>'
           f'<polygon points="{face_y(0,PW,PD,zb-8,zb)}" fill="#AEB5C0"/><polygon points="{face_x(0,0,PD,zb-8,zb)}" fill="#8A929E"/>')
    nm=nid("p"); grp(f'kL{nm}',st0,inner)
    g=f'<polygon points="{face_y(0,PW,PD,za+4,zb-12)}" fill="url(#kGP)"/><polygon points="{face_x(0,0,PD,za+4,zb-12)}" fill="url(#kGP)" opacity=".85"/>'
    g+='<path d="'+''.join(L((x,PD,za+6),(x,PD,zb-12)) for x in range(0,PW+1,60))+''.join(L((0,y,za+6),(0,y,zb-12)) for y in range(0,PD+1,60))+'" stroke="#5E6B7A" stroke-width="1.2"/>'
    if i==0:
        g+='<path d="'+''.join(L((xx,PD+46,0),(xx,PD+46,PH-10)) for xx in range(30,PW,72))+'" stroke="#E6E9EE" stroke-width="4"/>'
        g+=f'<polygon points="{poly([(380,PD,PH-8),(700,PD,PH-8),(700,PD+110,PH-8),(380,PD+110,PH-8)])}" fill="#E8262C"/>'
    nm=nid("p"); kf(f'kK{nm}',[(0,'opacity:0'),(tG,'opacity:0'),(tG+1.5,'opacity:1'),(93,'opacity:1'),(97,'opacity:0'),(100,'opacity:0')])
    els.append(f'<g class="kK{nm}">{g}</g>')
# courtyard deck (handover): lawn, paths, trees on the podium roof
deck=poly([(280,300,ZP+1),(800,300,ZP+1),(800,PD,ZP+1),(280,PD,ZP+1)])
trees=''
random.seed(5)
for (tx,ty) in [(330,360),(420,350),(740,370),(330,520),(745,520),(330,700),(750,690),(340,880),(460,930),(620,930),(750,880),(560,360)]:
    q=P(tx,ty,ZP+18); trees+=f'<circle cx="{q[0]:.1f}" cy="{q[1]:.1f}" r="22" fill="#2F8F52" opacity=".9"/><circle cx="{q[0]+9:.1f}" cy="{q[1]-8:.1f}" r="13" fill="#7CF29A" opacity=".55"/>'
walk=L((540,300,ZP+2),(540,PD,ZP+2))+L((280,640,ZP+2),(800,640,ZP+2))
ring=path([(470,570,ZP+2),(610,570,ZP+2),(610,710,ZP+2),(470,710,ZP+2)])
kf('kDeck',win(tG+4,93))
els.append(f'<g class="kDeck"><polygon points="{deck}" fill="rgba(124,242,154,.16)" stroke="rgba(124,242,154,.5)"/><path d="{walk}{ring}" stroke="#E6E9EE" stroke-width="8" opacity=".55" fill="none"/>{trees}</g>')
# wings
crane_slot=None
def wing(name,x0,y0,x1,y1,n,kind):
    cx0,cy0,cx1,cy1=CORES[name]
    xs=sp(x0,x1,max(2,round((x1-x0)/125))); ys=sp(y0,y1,max(2,round((y1-y0)/130)))
    for i in range(n):
        za,zb=ZP+i*LH,ZP+(i+1)*LH; k=PN+i; st0=t0+k*step
        cl=''.join(L((x,y,za),(x,y,zb)) for x in xs for y in (y0,y1))+''.join(L((x,y,za),(x,y,zb)) for x in (x0,x1) for y in ys[1:-1])
        slab=poly([(x0,y0,zb),(x1,y0,zb),(x1,y1,zb),(x0,y1,zb)])
        inner=(f'<path d="{cl}" stroke="#FFFFFF" stroke-width="1.5" opacity=".85"/>'
               f'<polygon points="{face_y(cx0,cx1,cy1,za,zb)}" fill="rgba(232,38,44,.62)" stroke="#E8262C"/><polygon points="{face_x(cx0,cy0,cy1,za,zb)}" fill="rgba(232,38,44,.42)" stroke="#E8262C"/>'
               f'<polygon points="{slab}" fill="rgba(255,255,255,.05)" stroke="#FFFFFF" stroke-width="1.2"/>'
               f'<polygon points="{face_y(x0,x1,y1,zb-7,zb)}" fill="#AEB5C0"/><polygon points="{face_x(x0,y0,y1,zb-7,zb)}" fill="#8A929E"/>')
        nm=nid(name); grp(f'kL{nm}',st0,inner)
        sc=f'<polygon points="{face_y(x0,x1,y1,za,zb)}" fill="rgba(232,38,44,.55)"/><polygon points="{face_x(x0,y0,y1,za,zb)}" fill="rgba(179,20,26,.62)"/>'
        sc+='<path d="'+''.join(L((x0,y1,zz),(x1,y1,zz))+L((x0,y0,zz),(x0,y1,zz)) for zz in range(int(za),int(zb),9))+'" stroke="#FFB3B5" stroke-width=".7" opacity=".55"/>'
        nm=nid(name); kf(f'kS{nm}',[(0,'opacity:0'),(st0+.4,'opacity:0'),(st0+1.4,'opacity:1'),(st0+2*step+1,'opacity:1'),(st0+2*step+2,'opacity:0'),(100,'opacity:0')])
        els.append(f'<g class="kS{nm}">{sc}</g>')
    # handover skin
    fa,fb={'glass':('url(#kGA)','url(#kGB)'),'louvre':('url(#kGC)','url(#kGD)'),'diagrid':('url(#kGA)','url(#kGB)')}[kind]
    mod=40
    for i in range(n):
        za,zb=ZP+i*LH,ZP+(i+1)*LH; dl=tG+(PN+i)*0.7; g=''
        for xx in sp(x0,x1,round((x1-x0)/mod))[:-1]: g+=f'<polygon points="{face_y(xx+2,xx+mod-2,y1,za+8,zb-2)}" fill="{fa}"/>'
        for yy in sp(y0,y1,round((y1-y0)/mod))[:-1]: g+=f'<polygon points="{face_x(x0,yy+2,yy+mod-2,za+8,zb-2)}" fill="{fb}"/>'
        g+=f'<polygon points="{face_y(x0,x1,y1,za,za+8)}" fill="#2B3038"/><polygon points="{face_x(x0,y0,y1,za,za+8)}" fill="#22262D"/>'
        if kind=='louvre':
            g+='<path d="'+''.join(L((x0,y1+5,zz),(x1,y1+5,zz))+L((x0-5,y0,zz),(x0-5,y1,zz)) for zz in range(int(za)+14,int(zb),8))+'" stroke="#D9DEE5" stroke-width="1.2" opacity=".85"/>'
            # balcony slab edge on inner face
            g+=f'<polygon points="{poly([(x0-26,y0+40,za+2),(x0,y0+40,za+2),(x0,y1-40,za+2),(x0-26,y1-40,za+2)])}" fill="#E6E9EE" opacity=".9"/>'
        nm=nid(name); kf(f'kK{nm}',[(0,'opacity:0'),(dl,'opacity:0'),(dl+1.5,'opacity:1'),(93,'opacity:1'),(97,'opacity:0'),(100,'opacity:0')])
        els.append(f'<g class="kK{nm}">{g}</g>')
    zt=ZP+n*LH
    sweep_faces.append(f'<polygon points="{face_y(x0,x1,y1,ZP,zt)}"/><polygon points="{face_x(x0,y0,y1,ZP,zt)}"/>')
    lit_faces.append((x0,y0,x1,y1,n))
    extra=''
    if kind=='glass':   # vertical fins + crown blades + plant
        extra+='<path d="'+''.join(L((xx,y1+8,ZP),(xx,y1+8,zt+30)) for xx in sp(x0,x1,25))+''.join(L((x0-8,yy,ZP),(x0-8,yy,zt+30)) for yy in sp(y0,y1,7))+'" stroke="#FFFFFF" stroke-width="2.4"/>'
        extra+=f'<polygon points="{poly([(x0,y0,zt),(x1,y0,zt),(x1,y1,zt),(x0,y1,zt)])}" fill="#1D2127" stroke="#E8262C" stroke-width="1.2"/>'
        extra+=f'<polygon points="{face_y(x0,x1,y1,zt-14,zt)}" fill="#E8262C"/><polygon points="{face_x(x0,y0,y1,zt-14,zt)}" fill="#B3141A"/>'
        extra+=box_faces(620,90,900,220,zt,zt+40,'#3A414B','#2C323A','#4A525E')
        extra+=f'<path d="{"".join(L((640+j*30,100,zt+40),(640+j*30,210,zt+40)) for j in range(9))}" stroke="#7B8593" stroke-width="1"/>'
    if kind=='louvre':
        extra+=f'<polygon points="{poly([(x0,y0,zt),(x1,y0,zt),(x1,y1,zt),(x0,y1,zt)])}" fill="#1D2127" stroke="#FFFFFF" stroke-width="1"/>'
        extra+=f'<polygon points="{face_y(x0,x1,y1,zt-10,zt+16)}" fill="#F3F4F6"/><polygon points="{face_x(x0,y0,y1,zt-10,zt+16)}" fill="#C9CED6"/>'
        # pv array
        extra+=''.join(f'<polygon points="{poly([(x0+20+j*70,y0+30,zt+18),(x0+80+j*70,y0+30,zt+18),(x0+80+j*70,y1-30,zt+18),(x0+20+j*70,y1-30,zt+18)])}" fill="#26476B" stroke="#4F7FB0" stroke-width=".8"/>' for j in range(3))
    if kind=='diagrid':
        dg=''
        for zz in range(ZP,zt-LH,LH*2):
            for xx in sp(x0,x1,2)[:-1]:
                w2=(x1-x0)/2; dg+=L((xx,y1+6,zz),(xx+w2,y1+6,zz+LH*2))+L((xx+w2,y1+6,zz),(xx,y1+6,zz+LH*2))
            for yy in sp(y0,y1,5)[:-1]:
                d2=(y1-y0)/5; dg+=L((x0-6,yy,zz),(x0-6,yy+d2,zz+LH*2))+L((x0-6,yy+d2,zz),(x0-6,yy,zz+LH*2))
        kf('kDg',[(0,'opacity:0;stroke-dashoffset:1'),(tG+2,'opacity:1;stroke-dashoffset:1'),(tG+8,'stroke-dashoffset:0;opacity:1'),(93,'opacity:1;stroke-dashoffset:0'),(97,'opacity:0'),(100,'opacity:0;stroke-dashoffset:1')])
        els.append(f'<path class="kDg" pathLength="1" stroke-dasharray="1" d="{dg}" stroke="#FFFFFF" stroke-width="3.4" stroke-linecap="round"/>')
        # roof garden + pergola
        extra+=f'<polygon points="{poly([(x0,y0,zt),(x1,y0,zt),(x1,y1,zt),(x0,y1,zt)])}" fill="#1D2127" stroke="#FFFFFF" stroke-width="1"/>'
        extra+=f'<polygon points="{face_y(x0,x1,y1,zt,zt+14)}" fill="#E8262C"/><polygon points="{face_x(x0,y0,y1,zt,zt+14)}" fill="#B3141A"/>'
        for (tx,ty) in [(90,380),(200,420),(110,560),(220,700),(100,840),(210,900)]:
            q=P(tx,ty,zt+24); extra+=f'<circle cx="{q[0]:.1f}" cy="{q[1]:.1f}" r="18" fill="#2F8F52"/><circle cx="{q[0]+7:.1f}" cy="{q[1]-6:.1f}" r="10" fill="#7CF29A" opacity=".6"/>'
        extra+='<path d="'+''.join(L((x0+30,yy,zt+40),(x1-30,yy,zt+40)) for yy in range(int(y0)+40,int(y1)-30,36))+'" stroke="#E6E9EE" stroke-width="1.4" opacity=".7"/>'
    kf(f'kR{name}',win(tG+(PN+n)*0.7,93))
    els.append(f'<g class="kR{name}">{extra}</g>')
def box_faces(x0,y0,x1,y1,za,zb,cf,cl,ct):
    return (f'<polygon points="{face_y(x0,x1,y1,za,zb)}" fill="{cf}"/><polygon points="{face_x(x0,y0,y1,za,zb)}" fill="{cl}"/>'
            f'<polygon points="{poly([(x0,y0,zb),(x1,y0,zb),(x1,y1,zb),(x0,y1,zb)])}" fill="{ct}"/>')
wing(*WINGS[0]); wing(*WINGS[1])
TOP=ZP+WINGS[0][5]*LH
# ---------- tower crane in courtyard (hammerhead, detailed) ----------
mx,my=CRX,CRY; MS=34; zb0=ZP; ctop=TOP+170
mast=''
for (ax,ay) in [(mx,my),(mx+MS,my),(mx+MS,my+MS),(mx,my+MS)]: mast+=L((ax,ay,zb0),(ax,ay,ctop))
for z in range(zb0,ctop,MS):
    mast+=L((mx,my+MS,z),(mx+MS,my+MS,z))+L((mx,my,z),(mx,my+MS,z))
    mast+=L((mx,my+MS,z),(mx+MS,my+MS,z+MS))+L((mx,my,z+MS),(mx,my+MS,z))+L((mx+MS,my,z),(mx+MS,my+MS,z+MS))
base=''.join(L((mx+MS/2+dx*90,my+MS/2+dy*90,zb0),(mx+MS/2-dx*90,my+MS/2-dy*90,zb0)) for dx,dy in [(1,0),(0,1)])
bpad=poly([(mx-50,my-50,zb0),(mx+MS+50,my-50,zb0),(mx+MS+50,my+MS+50,zb0),(mx-50,my+MS+50,zb0)])
ties=''
for zt in (ZP+200, ZP+420):
    ties+=L((mx,my,zt),(mx-40,300,zt))+L((mx+MS,my,zt),(mx+MS+40,300,zt))
ring=poly([(mx-10,my-10,ctop),(mx+MS+10,my-10,ctop),(mx+MS+10,my+MS+10,ctop),(mx-10,my+MS+10,ctop)])
slew=f'<polygon points="{face_y(mx-10,mx+MS+10,my+MS+10,ctop,ctop+22)}" fill="#E8262C"/><polygon points="{face_x(mx-10,my-10,my+MS+10,ctop,ctop+22)}" fill="#B3141A"/><polygon points="{poly([(mx-10,my-10,ctop+22),(mx+MS+10,my-10,ctop+22),(mx+MS+10,my+MS+10,ctop+22),(mx-10,my+MS+10,ctop+22)])}" fill="#FF5A5F"/>'
cab=f'<polygon points="{face_y(mx-34,mx-4,my+MS+12,ctop+4,ctop+40)}" fill="#F3F4F6"/><polygon points="{face_x(mx-34,my+4,my+MS+12,ctop+4,ctop+40)}" fill="#C9CED6"/><polygon points="{face_y(mx-31,mx-7,my+MS+13,ctop+18,ctop+36)}" fill="#4FA3FF" opacity=".75"/>'
J0,J1=mx-780,mx+MS; zj=ctop+22
yb1,yb2,yt=my,my+MS,my+MS/2
jib=L((J0,yb1,zj),(J1,yb1,zj))+L((J0,yb2,zj),(J1,yb2,zj))+L((J0+20,yt,zj+30),(J1,yt,zj+30))
for x in range(int(J0),int(J1),38):
    jib+=L((x,yb2,zj),(x+19,yt,zj+30))+L((x+19,yt,zj+30),(x+38,yb2,zj))+L((x,yb1,zj),(x+19,yt,zj+30))+L((x,yb1,zj),(x,yb2,zj))
C0,C1=mx+MS,mx+MS+280
cj=L((C0,yb1,zj),(C1,yb1,zj))+L((C0,yb2,zj),(C1,yb2,zj))+L((C1,yb1,zj),(C1,yb2,zj))
for x in range(int(C0),int(C1),28): cj+=L((x,yb1,zj),(x+28,yb2,zj))
cw=''
for k2 in range(4):
    xx=C1-96+k2*23
    cw+=f'<polygon points="{face_y(xx,xx+21,yb2+3,zj-50,zj)}" fill="#9AA3AF"/><polygon points="{face_x(xx,yb1-3,yb2+3,zj-50,zj)}" fill="#6F7783"/>'
apex=(mx+MS/2,my+MS/2,zj+160)
af=L((mx,my,zj),apex)+L((mx+MS,my+MS,zj),apex)+L((mx,my+MS,zj),apex)+L((mx+MS,my,zj),apex)
pend=L(apex,(J0+260,yt,zj+30))+L(apex,(J0+580,yt,zj+30))+L(apex,(C1,yt,zj))
tx0=J0+90; tx1=mx-220
tr0=P(tx0,yt,zj); tr1=P(tx1,yt,zj); ddx,ddy=tr1[0]-tr0[0],tr1[1]-tr0[1]
hk=P(tx0,yt,ctop-300)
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
           f'<path d="{jib}" stroke="#FF3B40" stroke-width="2.2" fill="none"/><path d="{cj}" stroke="#E8262C" stroke-width="1.4" fill="none"/>{cw}'
           f'<path d="{af}" stroke="#E8262C" stroke-width="2.2"/><path d="{pend}" stroke="#F3F4F6" stroke-width="1" opacity=".8"/>'
           f'<circle class="kBeacon" cx="{lamp[0]:.1f}" cy="{lamp[1]:.1f}" r="6" fill="#FF3B3B"/>'
           f'<g class="kTrol">{trol}</g></g>')
css.append('@keyframes kBeac{0%,60%{opacity:1}61%,100%{opacity:.15}}.kBeacon{animation:kBeac 1.1s infinite}')
# hoist on the right wing's courtyard face
hx,hy=772,820; HT=ZP+WINGS[1][5]*LH+40
hm=L((hx,hy,0),(hx,hy,HT))+L((hx,hy+24,0),(hx,hy+24,HT))+''.join(L((hx,hy,zz),(hx,hy+24,zz+24)) for zz in range(0,HT,24))
kf('kHoist',win(t0+4,tEnd+6))
car0=P(hx-10,hy+12,30)
kf('kCar',[(0,'transform:translateY(0)'),(t0+6,'transform:translateY(0)'),(t0+14,f'transform:translateY({-320*st:.0f}px)'),(t0+20,f'transform:translateY({-120*st:.0f}px)'),(t0+27,f'transform:translateY({-(HT-80)*st:.0f}px)'),(tEnd+4,'transform:translateY(0)'),(100,'transform:translateY(0)')])
els.append(f'<g class="kHoist"><path d="{hm}" stroke="#FFB547" stroke-width="1.3" fill="none"/><rect class="kCar" x="{car0[0]-13:.1f}" y="{car0[1]-30:.1f}" width="26" height="30" fill="#FFB547"/></g>')
wing(*WINGS[2])
# lit windows
lit=''
random.seed(17)
for _ in range(90):
    x0,y0,x1,y1,n=random.choice(lit_faces); i=random.randrange(n); za,zb=ZP+i*LH,ZP+(i+1)*LH
    if random.random()<.55:
        xx=x0+random.randrange(0,int((x1-x0)/40))*40; pts=[(xx+6,y1,za+12),(xx+34,y1,za+12),(xx+34,y1,zb-5),(xx+6,y1,zb-5)]
    else:
        yy=y0+random.randrange(0,int((y1-y0)/40))*40; pts=[(x0,yy+6,za+12),(x0,yy+34,za+12),(x0,yy+34,zb-5),(x0,yy+6,zb-5)]
    lit+=f'<polygon points="{poly(pts)}"/>'
kf('kLit',win(tG+14,92))
els.append(f'<g class="kLit" fill="#FFE2B0" opacity=".95">{lit}</g>')
# light sweep over the glass
kf('kSweep',[(0,'transform:translateX(-1800px)'),(82,'transform:translateX(-1800px)'),(91,'transform:translateX(1800px)'),(100,'transform:translateX(1800px)')])
els.append(f'<clipPath id="kClip">{"".join(sweep_faces)}</clipPath><g clip-path="url(#kClip)"><rect class="kSweep" x="-200" y="-3000" width="220" height="6000" fill="url(#kSw)" transform="rotate(22)"/></g>')

# ---------- callouts (leader + label), per stage ----------
def callout(name, anchor, dx, dy, title, sub, a, b, col='#E8262C'):
    q=P(*anchor); x2,y2=q[0]+dx*1.6,q[1]+dy*1.6
    kf(name,win(a,b))
    anc='end' if dx<0 else 'start'; tx=x2+(-8 if dx<0 else 8)
    els.append(f'<g class="{name}"><circle cx="{q[0]:.1f}" cy="{q[1]:.1f}" r="5" fill="{col}"/><circle cx="{q[0]:.1f}" cy="{q[1]:.1f}" r="11" fill="none" stroke="{col}" class="kPulse"/><path d="M{q[0]:.1f} {q[1]:.1f}L{x2:.1f} {y2:.1f}" stroke="{col}" stroke-width="1.2"/>'
               f'<text x="{tx:.1f}" y="{y2:.1f}" dy="-0.35em" class="hmono" font-size="13" font-weight="700" fill="#FFFFFF" text-anchor="{anc}">{title}</text><text x="{tx:.1f}" y="{y2:.1f}" dy="1.25em" class="hmono" font-size="11" fill="rgba(255,255,255,.62)" text-anchor="{anc}">{sub}</text></g>')
callout('kC1',(540,170,0),-60,-380,'GA PLAN · U-PLAN TYPICAL FLOOR','SCALE 1:100 · REV C · TENDER ISSUE',19,29)
callout('kC2',(PW,PD,0),120,60,'SITE 4,300 m²','GFA 31,800 m² · 3 WINGS · 14 LEVELS',20,29,'#FFFFFF')
callout('kC3',(800,420,ZP+350),-40,-190,'RIGHT WING · L03–L11','PT SLAB 200 · 32 MPa · CYCLE 6 DAYS',34,58)
callout('kC4',(CRX+17,CRY+34,ZP+380),150,-120,'TOWER CRANE · COURTYARD','HAMMERHEAD · 60 m JIB · 12 t',40,60,'#FFB547')
callout('kC7',(540,940,ZP),-40,110,'COURTYARD GARDEN · L02','LANDSCAPED PODIUM DECK',tG+6,92,'#7CF29A')
callout('kC5',(700,300,ZP+440),-150,-130,'CURTAIN WALL · 3 QUOTES','COMPARED · REAL LOWEST $1.84M',tG+6,92)
kf('kPulseA',[(0,'transform:scale(.6);opacity:1'),(100,'transform:scale(1.8);opacity:0')])
css.append('.kPulse{transform-box:fill-box;transform-origin:center;animation:kPulseA 1.6s ease-out infinite}')
# bounds
pts=[P(x,y,0) for x in (-60,PW+60) for y in (-60,PD+60)]+[P(J0,yt,zj),P(C1,yt,zj),P(*apex),P(1040,40,TOP+60),P(40,40,TOP+60)]
xs=[q[0] for q in pts]; ys=[q[1] for q in pts]
vb=f'{min(xs)-20:.0f} {min(ys)-20:.0f} {max(xs)-min(xs)+40:.0f} {max(ys)-min(ys)+40:.0f}'
defs='''<defs><linearGradient id="kGA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D6E6F5" stop-opacity=".97"/><stop offset="1" stop-color="#5F82A6" stop-opacity=".95"/></linearGradient>
<linearGradient id="kGB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9DB6D0" stop-opacity=".97"/><stop offset="1" stop-color="#3C5674" stop-opacity=".95"/></linearGradient>
<linearGradient id="kGC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C7D3DF" stop-opacity=".9"/><stop offset="1" stop-color="#5C6F84" stop-opacity=".82"/></linearGradient>
<linearGradient id="kGD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8FA3B8" stop-opacity=".88"/><stop offset="1" stop-color="#394A5C" stop-opacity=".85"/></linearGradient>
<linearGradient id="kGP" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3C4C5E" stop-opacity=".9"/><stop offset="1" stop-color="#1F2833" stop-opacity=".9"/></linearGradient>
<linearGradient id="kScanG" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#E8262C" stop-opacity=".35"/><stop offset="1" stop-color="#E8262C" stop-opacity="0"/></linearGradient>
<linearGradient id="kSw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>'''
import re as _re
_vw=max(xs)-min(xs)+40; _vh=max(ys)-min(ys)+40
SC=min(940/_vw, 760/_vh)
_body=_re.sub(r'font-size="([0-9.]+)"', lambda m: f'font-size="{float(m.group(1))/SC:.0f}"', "".join(els))
_body=_re.sub(r'r="(5|11|13)"', lambda m: f'r="{float(m.group(1))/SC*0.8:.0f}"', _body)
svg=f'<svg class="hsvg" viewBox="{vb}" aria-hidden="true" preserveAspectRatio="xMidYMid meet">{defs}{_body}</svg>'
# ---------- data layer (HTML) ----------
css.append('@property --kl{syntax:"<integer>";inherits:false;initial-value:0}@property --kq{syntax:"<integer>";inherits:false;initial-value:0}@property --kd{syntax:"<integer>";inherits:false;initial-value:10}')
kf('kLv',[(0,'--kl:0'),(t0,'--kl:0'),(tEnd,f'--kl:{NLV}'),(96,f'--kl:{NLV}'),(100,'--kl:0')],';counter-reset:kl var(--kl)')
kf('kQt',[(0,'--kq:0'),(20,'--kq:0'),(tEnd+6,'--kq:12'),(96,'--kq:12'),(100,'--kq:0')],';counter-reset:kq var(--kq)')
kf('kDy',[(0,'--kd:10'),(8,'--kd:10'),(tEnd+8,'--kd:0'),(96,'--kd:0'),(100,'--kd:10')],';counter-reset:kd var(--kd)')
kf('kFu',[(0,'--kf:0'),(18,'--kf:0'),(tEnd+6,'--kf:38'),(96,'--kf:38'),(100,'--kf:0')],';counter-reset:kf var(--kf)')
for _k,(_a,_b) in enumerate([(20,36),(36,52),(52,68),(68,95)]): kf(f'kLg{_k}',[(0,'opacity:0'),(_a,'opacity:0;transform:translateY(6px)'),(_a+1.5,'opacity:1;transform:none'),(_b-1,'opacity:1'),(_b,'opacity:0'),(100,'opacity:0')])
css.append('@property --kf{syntax:"<integer>";inherits:false;initial-value:0}.kFu::after{content:counter(kf,decimal-leading-zero)}')
css.append('.kLv::after{content:counter(kl,decimal-leading-zero)}.kQt::after{content:counter(kq,decimal-leading-zero)}.kDy::after{content:counter(kd,decimal-leading-zero)}')
rows=[('Concrete rectification',24,66),('Painting',22,44),('Plasterboard & ceilings',26,50),('Floor coverings',30,58)]
rws=''
for k,(name,a1,a2) in enumerate(rows):
    kf(f'kR{k}a',win(0,a1-3)); kf(f'kR{k}b',win(a1-2,a2-3)); kf(f'kR{k}c',win(a2-2,95))
    kf(f'kR{k}w',[(0,'transform:scaleX(.06)'),(a1-3,'transform:scaleX(.12)'),(a2-3,'transform:scaleX(.6)'),(a2,'transform:scaleX(1)'),(96,'transform:scaleX(1)'),(100,'transform:scaleX(.06)')])
    rws+=(f'<div style="display: grid; grid-template-columns: 1fr 86px; gap: 6px; align-items: center; padding: 7px 0; border-top: 1px solid rgba(255,255,255,.08)">'
          f'<div><div style="font-size: 13px; font-weight: 600">{name}</div><div style="height: 3px; background: rgba(255,255,255,.1); margin-top: 6px; border-radius: 2px; overflow: hidden"><div class="kR{k}w" style="height: 3px; background: #E8262C; transform-origin: 0 50%"></div></div></div>'
          f'<div style="position: relative; height: 18px; font: 700 10.5px \'JetBrains Mono\', monospace; letter-spacing: .06em; text-align: right">'
          f'<span class="kR{k}a" style="position: absolute; right: 0; color: rgba(255,255,255,.55)">INVITED</span><span class="kR{k}b" style="position: absolute; right: 0; color: #FFB547">CHASING</span><span class="kR{k}c" style="position: absolute; right: 0; color: #7CF29A">COMPARED ✓</span></div></div>')
PANEL=f'''<div style="position: absolute; right: 22px; bottom: 70px; width: 286px; background: rgba(16,18,22,.78); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); border: 1px solid rgba(255,255,255,.12); border-radius: 18px; padding: 16px 18px; color: #FFFFFF; box-shadow: 0 20px 50px rgba(0,0,0,.45)">
<div style="display: flex; justify-content: space-between; align-items: center; font: 700 11px 'JetBrains Mono', monospace; letter-spacing: .08em; color: rgba(255,255,255,.6); margin-bottom: 6px"><span>WE'RE CHASING · WQ-0042</span><span style="display: inline-flex; align-items: center; gap: 6px; color: #E8262C"><span class="kLive" style="width: 7px; height: 7px; border-radius: 50%; background: #E8262C"></span>LIVE</span></div>
{rws}
<div style="position: relative; height: 34px; margin-top: 8px; padding-top: 8px; border-top: 1px solid rgba(255,255,255,.08); font: 500 11.5px 'JetBrains Mono', monospace"><div class="kLg0" style="position: absolute; left: 0; right: 0; top: 10px; white-space: nowrap"><span style="color: #FFB547">09:12</span> <span style="color: rgba(255,255,255,.85)">Reminder email → Painter B</span></div><div class="kLg1" style="position: absolute; left: 0; right: 0; top: 10px; white-space: nowrap"><span style="color: #FFB547">10:40</span> <span style="color: rgba(255,255,255,.85)">Site visit booked → Rectifier A</span></div><div class="kLg2" style="position: absolute; left: 0; right: 0; top: 10px; white-space: nowrap"><span style="color: #FFB547">13:05</span> <span style="color: rgba(255,255,255,.85)">Quote in → Flooring C</span></div><div class="kLg3" style="position: absolute; left: 0; right: 0; top: 10px; white-space: nowrap"><span style="color: #FFB547">15:30</span> <span style="color: rgba(255,255,255,.85)">Scope gap fixed → Painter A</span></div></div>
<div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 10px; padding-top: 10px; border-top: 1px solid rgba(255,255,255,.08); font-family: 'JetBrains Mono', monospace">
<div><div style="font-size: 10px; color: rgba(255,255,255,.5)">QUOTES IN</div><div class="kQt" style="font-size: 22px; font-weight: 700"></div></div>
<div><div style="font-size: 10px; color: rgba(255,255,255,.5)">CHASES BY US</div><div class="kFu" style="font-size: 22px; font-weight: 700; color: #E8262C"></div></div>
<div><div style="font-size: 10px; color: rgba(255,255,255,.5)">YOUR TIME</div><div style="font-size: 22px; font-weight: 700; color: #7CF29A">0 h</div></div>
</div>
<div style="font-size: 10px; color: rgba(255,255,255,.4); margin-top: 8px; font-family: 'JetBrains Mono', monospace">ILLUSTRATIVE EXAMPLE · YOU: 0 CALLS</div>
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
@media (prefers-reduced-motion:reduce){[class^="kL"],[class^="kK"],.kDg,.kDeck,.kRB,.kRR,.kRL,.kGrid,.kSite,.kSheet,.kTBx{animation:none!important;opacity:1!important;transform:none!important}[class^="kC"],.kHead,.kLink,.kCrane,.kHoist,[class^="kS"],.kScan,.kDet,.kLit,.kSweep{animation:none!important;opacity:0!important}}
'''
HERO=f'''<section style="position: relative; background: radial-gradient(ellipse 80% 70% at 68% 45%, #1B1E24 0%, #0B0C0F 72%); color: #FFFFFF; overflow: hidden; min-height: 760px">
<div style="position: absolute; inset: 0; background-image: linear-gradient(rgba(255,255,255,.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.035) 1px, transparent 1px), linear-gradient(rgba(255,255,255,.02) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.02) 1px, transparent 1px); background-size: 96px 96px, 96px 96px, 24px 24px, 24px 24px"></div>
<div style="position: absolute; left: 46%; right: -2%; top: 1%; height: 97%">{svg}</div>
<div style="position: absolute; inset: 0; background: linear-gradient(90deg, rgba(11,12,15,.96) 0%, rgba(11,12,15,.9) 36%, rgba(11,12,15,0) 47%)"></div>
{HUD}
<div style="position: relative; max-width: 1200px; margin: 0 auto; padding: 92px 28px 0">
<div style="display: inline-flex; align-items: center; gap: 8px; background: rgba(232,38,44,.16); color: #FF8A8D; border: 1px solid rgba(232,38,44,.45); border-radius: 999px; padding: 8px 14px; font-weight: 700; font-size: 14px; margin-bottom: 24px"><span style="width: 8px; height: 8px; border-radius: 50%; background: #E8262C"></span>For Melbourne commercial builders and estimators</div>
<h1 class="h" style="font-size: 76px; line-height: .93; margin: 0 0 24px; max-width: 500px">{{{{ slogan }}}}</h1>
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
<span class="kst1">01 SURVEY + DRAWINGS</span><span class="kst2">02 CONSTRUCTION</span><span class="kst3">03 HANDOVER</span>
<div style="flex: 1; max-width: 360px; height: 2px; background: rgba(255,255,255,.18); overflow: hidden"><div class="kprog" style="height: 2px; background: #E8262C; transform-origin: 0 50%"></div></div>
</div>
</div>
</section>'''
