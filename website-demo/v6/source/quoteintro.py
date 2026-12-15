# Opening = "Quote of the week" on a construction grid (Tam 09/12/2026).
# Grid draws in fast, a funny industry quote reveals word by word, logo + slogan sit
# small at the bottom, then it fades to the site. Click/tap or Skip ends it early.
# The weekly quote is a Tweak (weekQuote); texts live in logic.js QUOTES.
R = '#E8262C'
OUT = 5.4  # s, intro starts fading


def grid_svg():
    W, H, s = 1440, 900, 120
    xs = list(range(60, W, s)); ys = list(range(90, H, s))
    v = ''.join(f'<path class="qgv" style="animation-delay:{abs(x - W / 2) / W * .35:.2f}s" d="M{x} 40V{H}"/>' for x in xs)
    h = ''.join(f'<path class="qgh" style="animation-delay:{abs(y - H / 2) / H * .35:.2f}s" d="M30 {y}H{W}"/>' for y in ys)
    L = 'ABCDEFGHJKLM'
    b = ''.join(f'<g class="qgb" style="animation-delay:{.25 + i * .03:.2f}s"><circle cx="{x}" cy="24" r="12"/><text x="{x}" y="28.5">{L[i % len(L)]}</text></g>' for i, x in enumerate(xs))
    b += ''.join(f'<g class="qgb" style="animation-delay:{.25 + j * .03:.2f}s"><circle cx="16" cy="{y}" r="12"/><text x="16" y="{y + 4.5}">{j + 1}</text></g>' for j, y in enumerate(ys))
    n = ''.join(f'<rect class="qgn" style="animation-delay:{.3 + ((i * 7 + j * 3) % 10) * .03:.2f}s" x="{x - 5}" y="{y - 5}" width="10" height="10"/>' for i, x in enumerate(xs) for j, y in enumerate(ys))
    dim = (f'<g class="qgd"><path d="M{xs[1]} 58H{xs[-2]}M{xs[1] - 4} 62L{xs[1] + 4} 54M{xs[-2] - 4} 62L{xs[-2] + 4} 54"/>'
           f'<text x="{W / 2}" y="52">{(xs[-2] - xs[1]) // s * 8400:,} mm</text></g>')
    return (f'<svg class="qgrid" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'
            f'<g fill="none" stroke="rgba(255,255,255,.09)" stroke-width="1" stroke-dasharray="14 5 2 5">{v}{h}</g>'
            f'<g fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.2">{n}</g>{b}{dim}</svg>')


def html(logo_svg):
    return f'''<div class="intro qintro" onClick="{{{{ skipIntro }}}}">
{grid_svg()}
<div class="qwrap">
<div class="qtag">QUOTE OF THE WEEK · {{{{ qWeek }}}}</div>
<div class="qmark">“</div>
<div class="qtext"><sc-for list="{{{{ qWords }}}}" as="w" hint-placeholder-count="8"><span class="qw" style="animation-delay: {{{{ w.d }}}}">{{{{ w.t }}}} </span></sc-for></div>
<div class="qby" style="animation-delay: {{{{ qByDelay }}}}">— {{{{ qBy }}}}</div>
</div>
<div class="qfoot">{logo_svg}<span>{{{{ slogan }}}}</span></div>
<button class="qskip" onClick="{{{{ skipIntro }}}}">Skip →</button>
</div>'''


CSS = f'''
.qintro{{pointer-events:auto !important;cursor:pointer;animation:introOut .6s ease {OUT}s forwards !important;flex-direction:column}}
.qgrid{{position:absolute;inset:0;width:100%;height:100%}}
.qgv{{transform-box:fill-box;transform-origin:50% 50%;animation:qgV .55s cubic-bezier(.6,0,.2,1) both}}
.qgh{{transform-box:fill-box;transform-origin:50% 50%;animation:qgH .55s cubic-bezier(.6,0,.2,1) both}}
@keyframes qgV{{from{{transform:scaleY(0)}}}}@keyframes qgH{{from{{transform:scaleX(0)}}}}
.qgb{{opacity:0;animation:fadeIn .3s ease forwards}}
.qgb circle{{fill:#0B0C0F;stroke:{R};stroke-opacity:.7;stroke-width:1.3}}
.qgb text{{fill:{R};font:700 12px 'JetBrains Mono',monospace;text-anchor:middle}}
.qgn{{opacity:0;animation:qgN 1.6s ease forwards}}
@keyframes qgN{{0%{{opacity:0}}20%{{opacity:1;stroke:{R}}}100%{{opacity:.8}}}}
.qgd{{opacity:0;animation:fadeIn .4s ease .5s forwards;stroke:{R};stroke-opacity:.6;stroke-width:1.2}}
.qgd text{{stroke:none;fill:rgba(255,255,255,.45);font:500 11px 'JetBrains Mono',monospace;text-anchor:middle}}
.qwrap{{position:relative;max-width:820px;width:86vw;padding:34px 40px 30px;background:radial-gradient(ellipse 80% 75% at 50% 50%,rgba(11,12,15,.92) 30%,rgba(11,12,15,0) 100%);text-align:left}}
.qtag{{display:inline-block;font:700 12px 'JetBrains Mono',monospace;letter-spacing:.12em;color:{R};border:1px solid rgba(232,38,44,.55);background:rgba(232,38,44,.1);border-radius:999px;padding:7px 12px;opacity:0;animation:fadeIn .35s ease .3s forwards}}
.qmark{{font:800 140px/0.8 'Plus Jakarta Sans',sans-serif;color:{R};height:70px;margin:18px 0 0 -6px;opacity:0;transform-origin:left bottom;animation:qMark .45s cubic-bezier(.2,1.4,.4,1) .45s forwards}}
@keyframes qMark{{from{{opacity:0;transform:scale(.3) rotate(-12deg)}}to{{opacity:1;transform:none}}}}
.qtext{{color:#fff;font:800 56px/1.12 'Plus Jakarta Sans',sans-serif;letter-spacing:-.02em;margin-top:6px}}
.qw{{display:inline-block;white-space:pre;opacity:0;animation:qWord .38s cubic-bezier(.2,.9,.3,1) forwards}}
@keyframes qWord{{from{{opacity:0;transform:translateY(14px);filter:blur(4px)}}to{{opacity:1;transform:none;filter:none}}}}
.qby{{margin-top:18px;font:600 15px 'JetBrains Mono',monospace;color:rgba(255,255,255,.6);opacity:0;animation:fadeIn .4s ease forwards}}
.qfoot{{position:absolute;left:0;right:0;bottom:34px;display:flex;align-items:center;justify-content:center;gap:14px;color:#fff;font:700 16px 'Plus Jakarta Sans',sans-serif;opacity:0;animation:fadeIn .5s ease .7s forwards}}
.qfoot svg{{width:120px;height:auto}}
.qskip{{position:absolute;right:22px;top:22px;background:rgba(255,255,255,.08);color:rgba(255,255,255,.8);border:1px solid rgba(255,255,255,.2);border-radius:999px;padding:9px 16px;font:700 13px 'Plus Jakarta Sans',sans-serif;cursor:pointer}}
@media (max-width:760px){{.qwrap{{padding:20px 18px;width:92vw}}.qtext{{font-size:30px}}.qmark{{font-size:100px;height:50px}}.qby{{font-size:12.5px}}.qfoot{{bottom:26px;font-size:14px}}.qfoot svg{{width:96px}}}}
@media (prefers-reduced-motion:reduce){{.qgv,.qgh,.qgb,.qgn,.qgd,.qtag,.qmark,.qw,.qby,.qfoot{{animation:none !important;opacity:1}}}}
.hqotw{{margin-top:26px;max-width:520px;border:1px dashed rgba(232,38,44,.6);border-radius:16px;padding:12px 16px;background:rgba(232,38,44,.07)}}
.hqotw b{{display:block;font:700 11px 'JetBrains Mono',monospace;letter-spacing:.1em;color:#FF8A8D;margin-bottom:4px}}
.hqotw span{{color:rgba(255,255,255,.88);font-weight:600;font-size:15px;line-height:1.45}}
.hqotw i{{display:block;font-style:normal;color:rgba(255,255,255,.5);font-size:12.5px;margin-top:4px}}
'''

HERO_CARD = '<div class="hqotw"><b>QUOTE OF THE WEEK</b><span>“{{ qText }}”</span><i>— {{ qBy }}</i></div>'
