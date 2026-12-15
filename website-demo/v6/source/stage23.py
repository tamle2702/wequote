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
