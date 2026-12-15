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
h0=P(0,-150,0); h1=P(PW,-150,0)
kf('kHead',[(0,f'transform:translate(0px,0px);opacity:0'),(.5,'opacity:1;transform:translate(0px,0px)'),(5,f'transform:translate({h1[0]-h0[0]:.0f}px,{h1[1]-h0[1]:.0f}px);opacity:1'),(7,f'transform:translate({h1[0]-h0[0]:.0f}px,{h1[1]-h0[1]:.0f}px);opacity:0'),(100,'opacity:0')])
css.append('@property --kch{syntax:"<integer>";inherits:false;initial-value:0}')
kf('kChain',[(0,'--kch:0'),(.5,'--kch:0'),(5,'--kch:45000'),(100,'--kch:45000')],';counter-reset:kch var(--kch)')
css.append('.kChain::after{content:counter(kch) " mm"}.kHead,.kNodeP{transform-box:view-box}')
els.append(f'<g class="kHead"><circle cx="{h0[0]:.1f}" cy="{h0[1]+12:.1f}" r="11" fill="#E8262C"/><foreignObject x="{h0[0]-90:.1f}" y="{h0[1]-64:.1f}" width="180" height="40"><div xmlns="http://www.w3.org/1999/xhtml" class="kChain hmono" style="font: 700 22px JetBrains Mono, monospace; color: #FFFFFF; text-align: center"></div></foreignObject></g>')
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
tbx0,tbx1,tby0,tby1=SX0+24,SX0+640,SY1-170,SY1-24
tb=poly([(tbx0,tby0,0),(tbx1,tby0,0),(tbx1,tby1,0),(tbx0,tby1,0)])
tbl=L((tbx0,tby0+70,0),(tbx1,tby0+70,0))+L((tbx0+380,tby0,0),(tbx0+380,tby1,0))
mx_=f'matrix({ca:.4f} {sa*ct:.4f} {-sa:.4f} {ca*ct:.4f} 0 0)'
def gtext(x,y,s,size,col='#FFFFFF',w=700):
    q=P(x,y,0)
    return f'<g transform="translate({q[0]:.1f} {q[1]:.1f})"><text transform="{mx_}" class="hmono" font-size="{size}" font-weight="{w}" fill="{col}">{s}</text></g>'
tbt=(gtext(tbx0+18,tby0+50,'WEQUOTE · TENDER SET',30)+gtext(tbx0+18,tby0+118,'A-100  GA PLAN · U-PLAN',26,'#FFFFFF',500)
     +gtext(tbx0+398,tby0+50,'REV C',30,'#E8262C')+gtext(tbx0+398,tby0+118,'1:100 @ A1',24,'#FFFFFF',500))
kf('kTB',[(0,'opacity:0'),(16,'opacity:0'),(18,'opacity:1'),(30,'opacity:1'),(38,'opacity:.35'),(90,'opacity:.35'),(96,'opacity:0'),(100,'opacity:0')])
els.append(f'<g class="kTB"><polygon points="{tb}" fill="rgba(232,38,44,.12)" stroke="#FFFFFF" stroke-width="1.4"/><path d="{tbl}" stroke="#FFFFFF" stroke-width="1"/>{tbt}</g>')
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
kf('kScan',[(0,'transform:translateY(-300px);opacity:0'),(17,'opacity:.9;transform:translateY(-300px)'),(27,'transform:translateY(300px);opacity:.9'),(29,'opacity:0'),(100,'opacity:0;transform:translateY(300px)')])
c0=P(PW/2,PD/2,0)
els.append(f'<g class="kScan"><rect x="{c0[0]-800:.1f}" y="{c0[1]-2:.1f}" width="1600" height="3" fill="#E8262C"/><rect x="{c0[0]-800:.1f}" y="{c0[1]-60:.1f}" width="1600" height="58" fill="url(#kScanG)"/></g>')
