# "Live blueprint" page background (Tam 07/12: grid behind text, make it more impressive
# without hiding the words). Fixed layer: drifting drafting grid, structural grid with
# bubbles, laser scan line that lights up the column nodes as it passes, dimension strings
# that draw themselves, rotating survey reticle. All low contrast; nothing sits on top of text.
R = '#E8262C'; INK = '#1A1A1A'
T = 11.0            # laser cycle (s)
SCAN = 0.75         # share of the cycle the laser is moving


def _pass_delay(f):
    """negative delay so a node flashes when the laser reaches height fraction f"""
    t = (f + 0.04) / 1.08 * SCAN * T
    return round(t - T, 3)


def _svg(W, H, step, cls, letters='ABCDEFGHJK', reticle=(0.86, 0.78), rr=86, top=96, conv=(0.62, 0.30), qo=.55):
    o = []
    xs = [step * i + step * .5 for i in range(int(W / step) + 1) if step * i + step * .5 < W - 20]
    ys = [top + 60 + step * i for i in range(int(H / step) + 1) if top + 60 + step * i < H - 20]
    # structural grid lines (dash-dot)
    d = ''.join(f'M{x:.0f} {top + 14}V{H}' for x in xs) + ''.join(f'M40 {y:.0f}H{W}' for y in ys)
    o.append(f'<path d="{d}" stroke="{INK}" stroke-opacity=".085" stroke-width="1" stroke-dasharray="14 5 2 5" fill="none"/>')
    # grid bubbles
    for i, x in enumerate(xs):
        o.append(f'<circle cx="{x:.0f}" cy="{top}" r="11" fill="#FBF7F4" stroke="{R}" stroke-opacity=".45" stroke-width="1.2"/>'
                 f'<text x="{x:.0f}" y="{top + 4.5}" text-anchor="middle" class="bgt" fill="{R}" fill-opacity=".7">{letters[i % len(letters)]}</text>')
    for j, y in enumerate(ys):
        o.append(f'<circle cx="22" cy="{y:.0f}" r="11" fill="#FBF7F4" stroke="{R}" stroke-opacity=".45" stroke-width="1.2"/>'
                 f'<text x="22" y="{y + 4.5:.0f}" text-anchor="middle" class="bgt" fill="{R}" fill-opacity=".7">{j + 1}</text>')
    # columns + nodes lit by the laser
    for y in ys:
        dl = _pass_delay(y / H)
        for x in xs:
            o.append(f'<rect x="{x - 5:.0f}" y="{y - 5:.0f}" width="10" height="10" fill="none" stroke="{INK}" stroke-opacity=".16" stroke-width="1.2"/>'
                     f'<path class="bgn" style="animation-delay:{dl}s" d="M{x - 9:.0f} {y:.0f}H{x + 9:.0f}M{x:.0f} {y - 9:.0f}V{y + 9:.0f}" stroke="{R}" stroke-width="2"/>')
    # dimension strings (top + right), drawing themselves in turn
    k = 0
    yd = top + 30
    for a, b in zip(xs, xs[1:]):
        dly = k * 0.9; k += 1
        mm = f'{round((b - a) / step * 8400):,}'.replace(',', ' ')
        o.append(f'<g class="bgd" style="animation-delay:{dly:.1f}s"><path d="M{a:.0f} {yd}H{b:.0f}M{a - 4:.0f} {yd + 4}L{a + 4:.0f} {yd - 4}M{b - 4:.0f} {yd + 4}L{b + 4:.0f} {yd - 4}" stroke="{R}" stroke-width="1.2" pathLength="1" stroke-dasharray="1" class="bgdl"/>'
                 f'<text x="{(a + b) / 2:.0f}" y="{yd - 5}" text-anchor="middle" class="bgt2">{mm}</text></g>')
    xd = W - 14
    for a, b in zip(ys, ys[1:]):
        dly = k * 0.9; k += 1
        o.append(f'<g class="bgd" style="animation-delay:{dly:.1f}s"><path d="M{xd} {a:.0f}V{b:.0f}M{xd - 4} {a + 4:.0f}L{xd + 4} {a - 4:.0f}M{xd - 4} {b + 4:.0f}L{xd + 4} {b - 4:.0f}" stroke="{R}" stroke-width="1.2" pathLength="1" stroke-dasharray="1" class="bgdl"/></g>')
    # three quotes -> one answer: red route between nodes
    gi = lambda fx, fy: (min(xs, key=lambda v: abs(v - W * fx)), min(ys, key=lambda v: abs(v - H * fy)))
    ax, ay = gi(conv[0], conv[1])
    qs = [gi(conv[0] - .22, conv[1] - .2), gi(conv[0] + .2, conv[1] - .26), gi(conv[0] - .14, conv[1] + .2)]
    for i, (qx, qy) in enumerate(qs):
        o.append(f'<path class="bgq" style="animation-delay:{i * .6:.1f}s" d="M{qx:.0f} {qy:.0f}H{ax:.0f}V{ay:.0f}" pathLength="1" stroke-dasharray="1" fill="none" stroke="{R}" stroke-opacity="{qo}" stroke-width="1.6"/>'
                 f'<g class="bgqd" style="animation-delay:{i * .6:.1f}s"><circle cx="{qx:.0f}" cy="{qy:.0f}" r="6" fill="{R}" fill-opacity=".55"/><text x="{qx + 10:.0f}" y="{qy - 10:.0f}" class="bgt2" style="fill:{R};fill-opacity:.75">QUOTE {i + 1}</text></g>')
    o.append(f'<g class="bga"><circle cx="{ax:.0f}" cy="{ay:.0f}" r="13" fill="none" stroke="{R}" stroke-width="2" stroke-opacity=".7"/><circle cx="{ax:.0f}" cy="{ay:.0f}" r="5" fill="{R}"/><text x="{ax + 20:.0f}" y="{ay + 4:.0f}" class="bgt2" style="fill:{R};fill-opacity:.85;font-weight:700">1 ANSWER</text></g>')
    # survey reticle
    cx, cy = W * reticle[0], H * reticle[1]
    ticks = ''.join(f'<path d="M0 {-rr}V{-rr + (14 if i % 6 == 0 else 6)}" transform="rotate({i * 5})"/>' for i in range(72))
    o.append(f'<g transform="translate({cx:.0f} {cy:.0f})" fill="none" stroke="{INK}" stroke-opacity=".2" stroke-width="1">'
             f'<g class="bgrot">{ticks}<circle r="{rr}"/><path d="M0 {-rr - 10}l-6 -10h12z" fill="{R}" fill-opacity=".55" stroke="none"/></g>'
             f'<circle r="{rr * .55:.0f}" stroke-dasharray="3 5"/><path d="M{-rr - 24} 0H{rr + 24}M0 {-rr - 24}V{rr + 24}" stroke="{R}" stroke-opacity=".35"/>'
             f'<circle r="4" fill="{R}" fill-opacity=".6" stroke="none" class="bgping"/></g>'
             f'<text x="{cx:.0f}" y="{cy + rr + 40:.0f}" text-anchor="middle" class="bgt2">SET-OUT PT 01 · E 320 145.200 · N 5 813 920.400</text>')
    return f'<svg class="bgsvg {cls}" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">{"".join(o)}</svg>'


def bg_layer():
    return ('<div class="bp" aria-hidden="true"><div class="bpgrid"></div>'
            + _svg(1440, 900, 180, 'bgL', top=150, conv=(0.62, 0.62)) + _svg(390, 844, 92, 'bgP', reticle=(0.5, 0.84), rr=60, top=124, conv=(0.62, 0.6), qo=.3)
            + '<div class="bplaser"><span>LASER SCAN · ±2 mm</span></div><div class="bpcalm"></div></div>')


CSS = f'''
.bgsvg{{position:absolute;inset:0;width:100%;height:100%}}
.bgP{{display:none}}
.bgt{{font:700 11px 'JetBrains Mono',monospace}}
.bgt2{{font:500 10px 'JetBrains Mono',monospace;fill:{INK};fill-opacity:.42;letter-spacing:.04em}}
.bgn{{opacity:.0;transform-box:fill-box;transform-origin:center;animation:bgNode {T}s linear infinite}}
@keyframes bgNode{{0%{{opacity:.95;transform:scale(1.7)}}6%{{opacity:.55;transform:scale(1)}}30%{{opacity:.12}}100%{{opacity:.12}}}}
.bgd{{opacity:0;animation:bgDim 16s ease-in-out infinite}}
.bgdl{{animation:bgDraw 16s ease-in-out infinite;animation-delay:inherit}}
@keyframes bgDim{{0%{{opacity:0}}4%{{opacity:1}}70%{{opacity:1}}80%,100%{{opacity:0}}}}
@keyframes bgDraw{{0%{{stroke-dashoffset:1}}10%,100%{{stroke-dashoffset:0}}}}
.bgq{{stroke-dashoffset:1;animation:bgQ 12s ease-in-out infinite}}
@keyframes bgQ{{0%,8%{{stroke-dashoffset:1;opacity:1}}30%{{stroke-dashoffset:0;opacity:1}}85%{{stroke-dashoffset:0;opacity:1}}95%,100%{{stroke-dashoffset:0;opacity:0}}}}
.bgqd{{opacity:0;animation:bgQd 12s ease-in-out infinite}}
@keyframes bgQd{{0%{{opacity:0}}6%,85%{{opacity:1}}95%,100%{{opacity:0}}}}
.bga{{opacity:0;transform-box:fill-box;transform-origin:center;animation:bgA 12s ease-in-out infinite}}
@keyframes bgA{{0%,40%{{opacity:0;transform:scale(.6)}}46%{{opacity:1;transform:scale(1.15)}}50%,85%{{opacity:1;transform:scale(1)}}95%,100%{{opacity:0}}}}
.bgrot{{animation:bgRot 60s linear infinite}}
@keyframes bgRot{{to{{transform:rotate(360deg)}}}}
.bgping{{transform-box:fill-box;transform-origin:center;animation:bgPing 2.4s ease-out infinite}}
@keyframes bgPing{{0%{{transform:scale(1);opacity:.7}}100%{{transform:scale(5);opacity:0}}}}
.bplaser{{position:absolute;left:0;right:0;top:0;height:120px;margin-top:-120px;pointer-events:none;
 background:linear-gradient(180deg,rgba(232,38,44,0) 0%,rgba(232,38,44,.07) 85%,rgba(232,38,44,.14) 100%);
 border-bottom:1.5px solid rgba(232,38,44,.75);box-shadow:0 1px 14px rgba(232,38,44,.45);
 animation:bgScan {T}s linear infinite}}
.bplaser span{{position:absolute;right:56px;bottom:6px;font:700 10px 'JetBrains Mono',monospace;letter-spacing:.08em;color:{R};opacity:.8}}
@keyframes bgScan{{0%{{transform:translateY(-4vh);opacity:1}}{SCAN * 100:.0f}%{{transform:translateY(104vh);opacity:1}}{SCAN * 100 + .1:.1f}%,100%{{transform:translateY(104vh);opacity:0}}}}
.bpcalm{{position:absolute;inset:0;background:radial-gradient(ellipse 62% 58% at 42% 50%,rgba(251,247,244,.55) 0%,rgba(251,247,244,0) 100%)}}
@media (max-width:760px){{.bgL{{display:none}}.bgP{{display:block}}.bplaser span{{right:30px}}.bpcalm{{background:rgba(251,247,244,.35)}}}}
@media (prefers-reduced-motion:reduce){{.bgn,.bgd,.bgdl,.bgrot,.bgping,.bplaser,.bgq,.bgqd,.bga{{animation:none}}.bgq{{stroke-dashoffset:0}}.bgqd,.bga{{opacity:1}}.bplaser{{display:none}}.bgd{{opacity:1}}.bgn{{opacity:.12}}}}
'''
