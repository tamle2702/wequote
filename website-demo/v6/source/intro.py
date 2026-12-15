# Opening: a point -> measured line -> estimating grid -> collapses -> WeQuote logo
CX,CY=720,450
css=[]; g=[]
S=0.55
def anim(cls,kf,dur,delay,ease='cubic-bezier(.6,0,.2,1)'):
    dur=round(dur*S,3); delay=round(delay*S,3)
    css.append(f'@keyframes {cls}{{{kf}}}.{cls}{{animation:{cls} {dur}s {ease} {delay}s both}}')
TB='transform-box:view-box;transform-origin:720px 450px'
css.append(f'.iq *{{{TB}}}')
# 1) the point
anim('iqDot','0%{transform:scale(0);opacity:0}15%{transform:scale(1.4);opacity:1}25%{transform:scale(1)}82%{transform:scale(1);opacity:1}92%{transform:scale(2.6);opacity:1}100%{transform:scale(0);opacity:0}',2.5,0.05)
g.append(f'<circle class="iqDot" cx="{CX}" cy="{CY}" r="7" fill="#E8262C"/>')
anim('iqRing','0%{transform:scale(.2);opacity:0}20%{opacity:.9}100%{transform:scale(3.2);opacity:0}',.9,0.1,'ease-out')
g.append(f'<circle class="iqRing" cx="{CX}" cy="{CY}" r="18" fill="none" stroke="#E8262C" stroke-width="2"/>')
# 2) the measured line stretches out both ways, with ticks and a running dimension
STRETCH='0%{transform:scale(0,1);opacity:1}100%{transform:scale(1,1);opacity:1}'
COLLAPSE_H='0%{transform:scale(1,1);opacity:1}100%{transform:scale(0,1);opacity:0}'
anim('iqMain',STRETCH,.6,.3); anim('iqMainX',COLLAPSE_H,.45,1.95)
g.append(f'<g class="iqMainX"><g class="iqMain"><line x1="{CX-560}" y1="{CY}" x2="{CX+560}" y2="{CY}" stroke="#E8262C" stroke-width="2.4"/>'
         +''.join(f'<line x1="{x}" y1="{CY-(12 if (x-CX)%140==0 else 6)}" x2="{x}" y2="{CY+(12 if (x-CX)%140==0 else 6)}" stroke="#FF8A8D" stroke-width="1.2"/>' for x in range(CX-560,CX+561,35))
         +f'<line x1="{CX-560}" y1="{CY-22}" x2="{CX-560}" y2="{CY+22}" stroke="#FFFFFF" stroke-width="2"/><line x1="{CX+560}" y1="{CY-22}" x2="{CX+560}" y2="{CY+22}" stroke="#FFFFFF" stroke-width="2"/></g></g>')
css.append('@property --kim{syntax:"<integer>";inherits:false;initial-value:0}')
anim('iqCount','0%{--kim:0}100%{--kim:45000}',.6,.3,'cubic-bezier(.6,0,.2,1)')
anim('iqDim','0%{opacity:0}10%{opacity:1}85%{opacity:1}100%{opacity:0}',1.5,.3,'linear')
css.append('.iqCount{counter-reset:kim var(--kim)}.iqCount::after{content:counter(kim) " mm"}')
g.append(f'<foreignObject class="iqDim" x="{CX-200}" y="{CY-74}" width="400" height="44"><div xmlns="http://www.w3.org/1999/xhtml" class="iqCount" style="font: 700 26px JetBrains Mono, monospace; color: #FFFFFF; text-align: center; letter-spacing: .04em"></div></foreignObject>')
# 3) the grid: verticals then horizontals shoot out from the line, nodes light, estimate tags pop
COLLAPSE='0%{transform:scale(1);opacity:1}100%{transform:scale(0);opacity:0}'
anim('iqGridX',COLLAPSE,.45,1.95)
grid=''
xs=[CX+k*140 for k in range(-4,5)]; ys=[CY+k*110 for k in range(-3,4)]
for i,x in enumerate(xs):
    d=.75+abs(i-4)*.06; anim(f'iqV{i}','0%{transform:scale(1,0);opacity:0}100%{transform:scale(1,1);opacity:1}',.45,d)
    grid+=f'<line class="iqV{i}" x1="{x}" y1="{CY-360}" x2="{x}" y2="{CY+360}" stroke="rgba(255,255,255,.55)" stroke-width="1" stroke-dasharray="{"" if x==CX else "10 5 2 5"}"/>'
for j,y in enumerate(ys):
    if y==CY: continue
    d=.95+abs(j-3)*.07; anim(f'iqH{j}','0%{transform:scale(0,1);opacity:0}100%{transform:scale(1,1);opacity:1}',.45,d)
    grid+=f'<line class="iqH{j}" x1="{CX-600}" y1="{y}" x2="{CX+600}" y2="{y}" stroke="rgba(255,255,255,.55)" stroke-width="1" stroke-dasharray="10 5 2 5"/>'
nodes=''
for i,x in enumerate(xs):
    for j,y in enumerate(ys):
        k=(i*3+j*5)%7
        nodes+=f'<rect class="iqN{k}" x="{x-4}" y="{y-4}" width="8" height="8" fill="#E8262C"/>'
for k in range(7):
    anim(f'iqN{k}','0%{opacity:0}30%{opacity:1}60%{opacity:.4}100%{opacity:1}',.5,1.1+k*.05,'linear')
# grid bubbles
bub=''
for i,x in enumerate(xs):
    anim(f'iqB{i}','0%{opacity:0;transform:scale(.4)}100%{opacity:1;transform:scale(1)}',.3,.9+abs(i-4)*.06,'ease-out')
    bub+=f'<g class="iqB{i}" style="transform-box:fill-box;transform-origin:center"><circle cx="{x}" cy="{CY-392}" r="15" fill="#0C0D10" stroke="#FFFFFF" stroke-width="1.4"/><text x="{x}" y="{CY-387}" font-family="JetBrains Mono, monospace" font-size="14" font-weight="700" text-anchor="middle" fill="#FFFFFF">{"ABCDEFGHJ"[i]}</text></g>'
# construction: columns at every node + U-shaped building footprint draws on
cols=''.join(f'<rect x="{x-9}" y="{y-9}" width="18" height="18" fill="#0C0D10" stroke="#FFFFFF" stroke-width="1.6"/>' for x in xs for y in ys)
anim('iqCols','0%{opacity:0}100%{opacity:1}',.35,1.15,'ease-out')
U=[(xs[1],ys[1]),(xs[7],ys[1]),(xs[7],ys[5]),(xs[5],ys[5]),(xs[5],ys[3]),(xs[3],ys[3]),(xs[3],ys[5]),(xs[1],ys[5])]
ud='M'+'L'.join(f'{x} {y}' for x,y in U)+'Z'
anim('iqU','0%{stroke-dashoffset:1}100%{stroke-dashoffset:0}',.6,1.2)
anim('iqUf','0%{opacity:0}100%{opacity:1}',.4,1.5,'ease-out')
tg=(f'<g class="iqCols">{cols}</g><path class="iqUf" d="{ud}" fill="rgba(232,38,44,.22)"/>'
    f'<path class="iqU" d="{ud}" pathLength="1" stroke-dasharray="1" fill="none" stroke="#E8262C" stroke-width="5" stroke-linejoin="round"/>')
g.append(f'<g class="iqGridX">{grid}{nodes}{bub}{tg}</g>')
# 4) flash as everything snaps back into the point, then the logo
anim('iqFlash','0%{transform:scale(0);opacity:0}40%{opacity:.9}100%{transform:scale(1);opacity:0}',.9,2.3,'ease-out')
g.append(f'<circle class="iqFlash" cx="{CX}" cy="{CY}" r="420" fill="none" stroke="#E8262C" stroke-width="3"/>')
INTRO_SVG=f'<svg class="iq" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position: absolute; inset: 0; width: 100%; height: 100%">{"".join(g)}</svg>'
INTRO_CSS='\n'.join(css)
