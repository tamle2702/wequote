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
kf('kSite',[(0,'opacity:0'),(2,'opacity:0'),(8,'opacity:.7'),(94,'opacity:.7'),(98,'opacity:0'),(100,'opacity:0')])
els.append(f'<path class="kSite" d="{sb}" stroke="#E8262C" stroke-width="1.6" stroke-dasharray="18 6 4 6" fill="none"/>')
# ---------- stage 1: drawings ----------
gl=''.join(L((x,-160,0),(x,PD+160,0)) for x in PXS)+''.join(L((-160,y,0),(PW+160,y,0)) for y in PYS)
kf('kGrid',[(0,'opacity:0'),(2,'opacity:0'),(9,'opacity:.5'),(90,'opacity:.35'),(96,'opacity:0'),(100,'opacity:0')])
bub=''
for i,x in enumerate(PXS):
    q=P(x,-200,0); bub+=f'<circle cx="{q[0]:.1f}" cy="{q[1]:.1f}" r="13" fill="#0C0D10" stroke="#FFFFFF"/><text x="{q[0]:.1f}" y="{q[1]+4.5:.1f}" class="hmono" font-size="12" text-anchor="middle" fill="#FFFFFF">{"ABCDEF"[i]}</text>'
for i,y in enumerate(PYS):
    q=P(-200,y,0); bub+=f'<circle cx="{q[0]:.1f}" cy="{q[1]:.1f}" r="13" fill="#0C0D10" stroke="#FFFFFF"/><text x="{q[0]:.1f}" y="{q[1]+4.5:.1f}" class="hmono" font-size="12" text-anchor="middle" fill="#FFFFFF">{i+1}</text>'
els.append(f'<g class="kGrid"><path d="{gl}" stroke="#FFFFFF" stroke-width="1" stroke-dasharray="14 6 3 6" fill="none"/>{bub}</g>')
kf('kDraw',[(0,'stroke-dashoffset:1;opacity:1'),(3,'stroke-dashoffset:1'),(18,'stroke-dashoffset:0'),(30,'opacity:1'),(38,'opacity:.4'),(90,'stroke-dashoffset:0;opacity:.4'),(96,'opacity:0'),(100,'opacity:0;stroke-dashoffset:1')])
pod=path([(0,0,0),(PW,0,0),(PW,PD,0),(0,PD,0)])
U=path([(40,40,0),(1040,40,0),(1040,960,0),(800,960,0),(800,300,0),(280,300,0),(280,960,0),(40,960,0)])
cores=''.join(path([(a,b,0),(c,b,0),(c,d,0),(a,d,0)]) for (a,b,c,d) in CORES.values())
parts=(L((40,170,0),(480,170,0))+L((640,170,0),(1040,170,0))+L((160,300,0),(160,960,0))+L((920,300,0),(920,960,0))
       +''.join(L((40,y,0),(160,y,0))+L((920,y,0),(1040,y,0)) for y in (420,780,880))+''.join(L((x,40,0),(x,170,0)) for x in (200,340,760,900)))
stairs=''.join(L((490,110+k,0),(550,110+k,0))+L((570,110+k,0),(630,110+k,0)) for k in range(0,120,10))
# courtyard drawing: paths, planters
yard=path([(330,360,0),(750,360,0),(750,940,0),(330,940,0)])+''.join(path([(x,y,0),(x+80,y,0),(x+80,y+80,0),(x,y+80,0)]) for x,y in [(360,420),(640,420),(360,820),(640,820)])
els.append(f'<g fill="none"><path class="kDraw" pathLength="1" stroke-dasharray="1" d="{pod}" stroke="#FFFFFF" stroke-width="2.2"/>'
           f'<path class="kDraw" pathLength="1" stroke-dasharray="1" d="{U}" stroke="#FFFFFF" stroke-width="2"/>'
           f'<path class="kDraw" pathLength="1" stroke-dasharray="1" d="{cores}" stroke="#E8262C" stroke-width="2.6"/></g>')
kf('kDet',[(0,'opacity:0'),(10,'opacity:0'),(18,'opacity:.75'),(32,'opacity:.75'),(40,'opacity:.2'),(90,'opacity:.2'),(96,'opacity:0'),(100,'opacity:0')])
cols=''.join(f'<polygon points="{poly([(x-9,y-9,0),(x+9,y-9,0),(x+9,y+9,0),(x-9,y+9,0)])}"/>' for x in PXS for y in PYS)
dims=''
for x1,x2 in zip(PXS,PXS[1:]):
    m=P((x1+x2)/2,-110,0); dims+=L((x1,-90,0),(x2,-90,0))+L((x1,-100,0),(x1,-80,0))
    els.append(f'<text class="kDet hmono" x="{m[0]:.1f}" y="{m[1]:.1f}" font-size="11" text-anchor="middle" fill="#FFFFFF">9000</text>')
els.append(f'<g class="kDet"><path d="{parts}{stairs}" stroke="#FFFFFF" stroke-width="1" fill="none"/><path d="{yard}" stroke="#7CF29A" stroke-width="1" fill="none" opacity=".8"/><path d="{dims}" stroke="#FFFFFF" stroke-width="1"/><g fill="#FFFFFF">{cols}</g></g>')
s1,s2=P(-120,640,0),P(PW+120,640,0)
els.append(f'<g class="kDet"><path d="M{s1[0]:.1f} {s1[1]:.1f}L{s2[0]:.1f} {s2[1]:.1f}" stroke="#E8262C" stroke-width="1.5" stroke-dasharray="26 6 4 6"/><circle cx="{s1[0]:.1f}" cy="{s1[1]:.1f}" r="11" fill="#E8262C"/><text x="{s1[0]:.1f}" y="{s1[1]+4:.1f}" font-size="11" text-anchor="middle" fill="#fff" class="hmono">A</text><circle cx="{s2[0]:.1f}" cy="{s2[1]:.1f}" r="11" fill="#E8262C"/><text x="{s2[0]:.1f}" y="{s2[1]+4:.1f}" font-size="11" text-anchor="middle" fill="#fff" class="hmono">A</text></g>')
kf('kScan',[(0,'transform:translateY(-300px);opacity:0'),(3,'opacity:.9;transform:translateY(-300px)'),(22,'transform:translateY(300px);opacity:.9'),(24,'opacity:0'),(100,'opacity:0;transform:translateY(300px)')])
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
    grp(f'kL{nid("p")}',st0,inner)
    g=f'<polygon points="{face_y(0,PW,PD,za+4,zb-12)}" fill="url(#kGP)"/><polygon points="{face_x(0,0,PD,za+4,zb-12)}" fill="url(#kGP)" opacity=".85"/>'
    g+='<path d="'+''.join(L((x,PD,za+6),(x,PD,zb-12)) for x in range(0,PW+1,60))+''.join(L((0,y,za+6),(0,y,zb-12)) for y in range(0,PD+1,60))+'" stroke="#5E6B7A" stroke-width="1.2"/>'
    if i==0:
        g+='<path d="'+''.join(L((xx,PD+46,0),(xx,PD+46,PH-10)) for xx in range(30,PW,72))+'" stroke="#E6E9EE" stroke-width="4"/>'
        g+=f'<polygon points="{poly([(380,PD,PH-8),(700,PD,PH-8),(700,PD+110,PH-8),(380,PD+110,PH-8)])}" fill="#E8262C"/>'
    kf(f'kK{nid("p")}',[(0,'opacity:0'),(tG,'opacity:0'),(tG+1.5,'opacity:1'),(93,'opacity:1'),(97,'opacity:0'),(100,'opacity:0')])
    els.append(f'<g class="kK{gid[0]}">{g}</g>')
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
        grp(f'kL{nid(name)}',st0,inner)
        sc=f'<polygon points="{face_y(x0,x1,y1,za,zb)}" fill="rgba(232,38,44,.55)"/><polygon points="{face_x(x0,y0,y1,za,zb)}" fill="rgba(179,20,26,.62)"/>'
        sc+='<path d="'+''.join(L((x0,y1,zz),(x1,y1,zz))+L((x0,y0,zz),(x0,y1,zz)) for zz in range(int(za),int(zb),9))+'" stroke="#FFB3B5" stroke-width=".7" opacity=".55"/>'
        kf(f'kS{nid(name)}',[(0,'opacity:0'),(st0+.4,'opacity:0'),(st0+1.4,'opacity:1'),(st0+2*step+1,'opacity:1'),(st0+2*step+2,'opacity:0'),(100,'opacity:0')])
        els.append(f'<g class="kS{gid[0]}">{sc}</g>')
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
        kf(f'kK{nid(name)}',[(0,'opacity:0'),(dl,'opacity:0'),(dl+1.5,'opacity:1'),(93,'opacity:1'),(97,'opacity:0'),(100,'opacity:0')])
        els.append(f'<g class="kK{gid[0]}">{g}</g>')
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
           f'<path d="{jib}" stroke="#E8262C" stroke-width="1.4" fill="none"/><path d="{cj}" stroke="#E8262C" stroke-width="1.4" fill="none"/>{cw}'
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
