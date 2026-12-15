# Original commercial floor-plate drawing for the V5 background (drawn from scratch).
R='#E8262C'; INK='#1A1A1A'
XS=[100,370,640,910,1180,1450]          # 6 grid lines, 8.4 m bays
YS=[120,390,660,880]                     # 4 grid lines
def plate(cls, op, full):
    o=[]
    x0,x1,y0,y1=60,1490,80,920
    # slab edge + curtain wall mullions
    o.append(f'<rect x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}" fill="none" stroke="{INK}" stroke-width="2.5"/>')
    o.append(f'<rect x="{x0+10}" y="{y0+10}" width="{x1-x0-20}" height="{y1-y0-20}" fill="none" stroke="{R}" stroke-width="1.5"/>')
    m=''.join(f'M{x} {y0}V{y0+10}M{x} {y1-10}V{y1}' for x in range(x0,x1+1,48))+''.join(f'M{x0} {y}H{x0+10}M{x1-10} {y}H{x1}' for y in range(y0,y1+1,48))
    o.append(f'<path d="{m}" stroke="{R}" stroke-width="1.5"/>')
    # columns (filled squares)
    cols=''.join(f'<rect x="{x-11}" y="{y-11}" width="22" height="22" fill="{INK}"/>' for x in XS for y in YS if x0<x<x1 and y0<y<y1)
    o.append(cols)
    # core: lifts, stairs, risers
    cx,cy,cw,ch=640,390,270,270
    o.append(f'<rect x="{cx}" y="{cy}" width="{cw}" height="{ch}" fill="rgba(232,38,44,.08)" stroke="{R}" stroke-width="6"/>')
    for i in range(3):
        lx=cx+14+i*58; o.append(f'<rect x="{lx}" y="{cy+14}" width="50" height="60" fill="none" stroke="{INK}" stroke-width="1.5"/><path d="M{lx} {cy+14}L{lx+50} {cy+74}M{lx+50} {cy+14}L{lx} {cy+74}" stroke="{INK}" stroke-width="1"/>')
    st=''.join(f'M{cx+14} {y}H{cx+110}' for y in range(cy+110,cy+256,12))
    o.append(f'<path d="{st}" stroke="{INK}" stroke-width="1"/><rect x="{cx+14}" y="{cy+104}" width="96" height="152" fill="none" stroke="{INK}" stroke-width="1.5"/>')
    st2=''.join(f'M{cx+160} {y}H{cx+256}' for y in range(cy+110,cy+256,12))
    o.append(f'<path d="{st2}" stroke="{INK}" stroke-width="1"/><rect x="{cx+160}" y="{cy+104}" width="96" height="152" fill="none" stroke="{INK}" stroke-width="1.5"/>')
    o.append(f'<rect x="{cx+190}" y="{cy+14}" width="66" height="60" fill="url(#hx{cls})" stroke="{INK}" stroke-width="1.5"/>')
    o.append(f'<defs><pattern id="hx{cls}" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V10" stroke="{R}" stroke-width="1.5"/></pattern></defs>')
    if full:
        # grid lines + bubbles
        for i,x in enumerate(XS):
            o.append(f'<path d="M{x} 20V980" stroke="{INK}" stroke-width="1" stroke-dasharray="18 6 3 6" opacity=".4"/><circle cx="{x}" cy="2" r="18" fill="#FBF7F4" stroke="{INK}" stroke-width="1.5"/><text x="{x}" y="9" text-anchor="middle" class="bpt" font-size="18" font-weight="700">{"ABCDEF"[i]}</text>')
        for i,y in enumerate(YS):
            o.append(f'<path d="M0 {y}H1560" stroke="{INK}" stroke-width="1" stroke-dasharray="18 6 3 6" opacity=".4"/><circle cx="-20" cy="{y}" r="18" fill="#FBF7F4" stroke="{INK}" stroke-width="1.5"/><text x="-20" y="{y+7}" text-anchor="middle" class="bpt" font-size="18" font-weight="700">{i+1}</text>')
        for a,b in zip(XS,XS[1:]):
            o.append(f'<path d="M{a} 50H{b}M{a-6} 56L{a+6} 44M{b-6} 56L{b+6} 44" stroke="{INK}" stroke-width="1.2" opacity=".6"/><text x="{(a+b)/2}" y="42" text-anchor="middle" class="bpt" font-size="15">8400</text>')
        o.append(f'<path d="M100 960H1450" stroke="{INK}" stroke-width="1.2" opacity=".6"/><text x="775" y="985" text-anchor="middle" class="bpt" font-size="16">42 000 OVERALL</text>')
        for x,y,t,a in [(250,250,'TENANCY 01','NLA 412 m²'),(1180,250,'TENANCY 02','NLA 526 m²'),(250,780,'TENANCY 03','NLA 388 m²'),(1180,780,'TENANCY 04','NLA 455 m²'),(775,700,'CORE','LIFTS ×3 · FIRE STAIRS ×2')]:
            o.append(f'<text x="{x}" y="{y}" text-anchor="middle" class="bpt" font-size="20" font-weight="700">{t}</text><text x="{x}" y="{y+24}" text-anchor="middle" class="bpt" font-size="14">{a}</text>')
        o.append(f'<text x="1270" y="900" class="bpt" font-size="13">CURTAIN WALL 1500 MOD.</text><text x="90" y="110" class="bpt" font-size="13">PT SLAB 200 · COL 600×600</text>')
        # title block
        o.append(f'<g transform="translate(1180 990)"><rect width="310" height="90" fill="#FBF7F4" stroke="{INK}" stroke-width="2"/><path d="M0 30H310M200 30V90" stroke="{INK}" stroke-width="1"/><text x="12" y="21" class="bpt" font-size="13" font-weight="700">TYPICAL OFFICE FLOOR · L05–L12</text><text x="12" y="56" class="bpt" font-size="12">SCALE 1:100 @ A1</text><text x="12" y="78" class="bpt" font-size="12">TENDER ISSUE</text><text x="212" y="56" class="bpt" font-size="12">DWG A-205</text><text x="212" y="78" class="bpt2" font-size="13" fill="{R}">REV C</text></g>')
    return "".join(o)

def bg_layer():
    calcs=[('8%','14%','NLA 1,781 m² × 8 levels = 14,248 m²','f1'),('62%','9%','Clg grid 1,781 × 1.05 = 1,870 m²','f2'),
           ('4%','58%','Σ 3 quotes → 1 answer','f2'),
           ('6%','92%','7 WD → Express +$100','f1'),('46%','30%','8.4 m bays · COL 600×600','f1')]
    chips=''.join(f'<div class="calc {c}" style="left:{x};top:{y}">{t}</div>' for x,y,t,c in calcs)
    import math
    a=math.radians(-28); t=math.radians(58)
    ca,sa,ct,st=math.cos(a),math.sin(a),math.cos(t),math.sin(t)
    def P(x,y,z): return (ca*x-sa*y, (sa*x+ca*y)*ct - z*st)
    def M(z): return f'matrix({ca:.4f} {sa*ct:.4f} {-sa:.4f} {ca*ct:.4f} 0 {-z*st:.2f})'
    LV=[i*100 for i in range(8)]
    out=[]
    out.append(f'<g transform="{M(0)}" opacity=".6">{plate("b0",1,True)}</g>')
    # vertical structure: columns + core shaft edges + slab corners
    H=LV[-1]
    verts=[(x,y) for x in XS for y in YS if 60<x<1490 and 80<y<920]+[(60,80),(1490,80),(60,920),(1490,920)]
    vp=''.join('M{:.1f} {:.1f}L{:.1f} {:.1f}'.format(*P(x,y,0),*P(x,y,H)) for x,y in verts)
    out.append(f'<path d="{vp}" stroke="{INK}" stroke-width="1.2" opacity=".28"/>')
    # core shaft faces
    cx,cy,cw,ch=640,390,270,270
    corners=[(cx,cy),(cx+cw,cy),(cx+cw,cy+ch),(cx,cy+ch)]
    for (x1,y1),(x2,y2) in zip(corners,corners[1:]+corners[:1]):
        pts=[P(x1,y1,0),P(x2,y2,0),P(x2,y2,H+40),P(x1,y1,H+40)]
        out.append('<polygon points="'+' '.join(f'{px:.1f},{py:.1f}' for px,py in pts)+f'" fill="rgba(232,38,44,.07)" stroke="{R}" stroke-width="1.5" opacity=".8"/>')
    # upper floor plates (slab edge, mullions, columns, core)
    for i,z in enumerate(LV[1:],1):
        op=.5 if z==H else .32
        out.append(f'<g transform="{M(z)}" opacity="{op}">{plate(f"u{i}",1,False)}</g>')
    # level tags on the right edge
    for i,z in enumerate(LV):
        x,y=P(1490,920,z)
        out.append(f'<text x="{x+18:.1f}" y="{y+5:.1f}" class="bpt" font-size="15">L{i+5:02d}  RL +{18.0+i*3.8:.3f}</text>')
    # tower crane
    mx,my=1720,1040
    mt=H+260
    lat=''
    for z in range(0,mt,36):
        a1=P(mx,my,z); a2=P(mx+40,my,z+36); b1=P(mx+40,my,z); b2=P(mx,my,z+36)
        lat+=f'M{a1[0]:.1f} {a1[1]:.1f}L{a2[0]:.1f} {a2[1]:.1f}M{b1[0]:.1f} {b1[1]:.1f}L{b2[0]:.1f} {b2[1]:.1f}'
    for dx in (0,40):
        p1=P(mx+dx,my,0); p2=P(mx+dx,my,mt); lat+=f'M{p1[0]:.1f} {p1[1]:.1f}L{p2[0]:.1f} {p2[1]:.1f}'
    j1=P(mx-1100,my,mt); j2=P(mx+380,my,mt); j3=P(mx-1100,my,mt+34); j4=P(mx+380,my,mt+34); top=P(mx+20,my,mt+120)
    lat+=f'M{j1[0]:.1f} {j1[1]:.1f}L{j2[0]:.1f} {j2[1]:.1f}M{j3[0]:.1f} {j3[1]:.1f}L{j4[0]:.1f} {j4[1]:.1f}M{top[0]:.1f} {top[1]:.1f}L{j1[0]:.1f} {j1[1]:.1f}M{top[0]:.1f} {top[1]:.1f}L{j2[0]:.1f} {j2[1]:.1f}'
    for k in range(0,1480,60):
        q1=P(mx-1100+k,my,mt); q2=P(mx-1070+k,my,mt+34); q3=P(mx-1040+k,my,mt)
        lat+=f'M{q1[0]:.1f} {q1[1]:.1f}L{q2[0]:.1f} {q2[1]:.1f}L{q3[0]:.1f} {q3[1]:.1f}'
    hook1=P(mx-700,my,mt); hook2=P(mx-700,my,H+140)
    lat+=f'M{hook1[0]:.1f} {hook1[1]:.1f}L{hook2[0]:.1f} {hook2[1]:.1f}'
    out.append(f'<path d="{lat}" stroke="{R}" stroke-width="1.6" fill="none" opacity=".75"/>')
    hb=P(mx-700,my,H+140); out.append(f'<rect x="{hb[0]-9:.1f}" y="{hb[1]:.1f}" width="18" height="14" fill="{R}" opacity=".8"/>')
    # bounds
    pts=[P(x,y,z) for x in (-60,1600,mx+400,mx-1100) for y in (-40,1100) for z in (0,mt+130)]
    xs=[q[0] for q in pts]; ys=[q[1] for q in pts]
    vb=f'{min(xs)-40:.0f} {min(ys)-40:.0f} {max(xs)-min(xs)+80:.0f} {max(ys)-min(ys)+80:.0f}'
    tower=f'<svg class="bptower" viewBox="{vb}" aria-hidden="true">{"".join(out)}</svg>'
    return f'''<div class="bp" aria-hidden="true">
<div class="bpgrid"></div>

<div class="bpcalcs">{chips}</div>
<div class="bpfade"></div>
</div>'''
