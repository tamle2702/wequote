import re
P='/mnt/user-data/outputs/artifacts/945274f9-43fd-4116-951f-7039e69a0d24/project/'
q=open(P+'Quiz.dc.html').read()
BUB='M24 0H276A24 24 0 0 1 300 24V70A24 24 0 0 1 276 94H70L44 116L48 94H24A24 24 0 0 1 0 70V24A24 24 0 0 1 24 0Z'
def word(fill, x=150): return f'<text x="{x}" y="66" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="56" letter-spacing="-2" fill="{fill}"><tspan font-weight="500">We</tspan>Quote</text>'
def stack(w, main, back, mid, txt):
    h=round(w*150/340)
    return f'<svg width="{w}" height="{h}" viewBox="0 0 340 150" role="img" aria-label="WeQuote"><g transform="translate(34 4)"><path d="{BUB}" fill="none" stroke="{back}" stroke-width="4"/></g><g transform="translate(18 18)"><path d="{BUB}" fill="{mid}"/></g><g transform="translate(2 32)"><path d="{BUB}" fill="{main}"/>{word(txt)}</g></svg>'
def bubble(w, main, txt):
    h=round(w*118/300)
    return f'<svg width="{w}" height="{h}" viewBox="0 0 300 118" role="img" aria-label="WeQuote"><path d="{BUB}" fill="{main}"/>{word(txt)}</svg>'
def qb(w, ink, red):
    h=round(w*100/330)
    return f'<svg width="{w}" height="{h}" viewBox="0 0 330 100" role="img" aria-label="WeQuote"><text x="0" y="76" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="74" letter-spacing="-3" fill="{ink}" textLength="98" lengthAdjust="spacingAndGlyphs">We</text><circle cx="134" cy="49" r="25" fill="none" stroke="{red}" stroke-width="12"/><path d="M146 66L170 90L166 60Z" fill="{red}"/><circle cx="134" cy="49" r="6" fill="{red}"/><text x="172" y="76" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="74" letter-spacing="-3" fill="{ink}" textLength="154" lengthAdjust="spacingAndGlyphs">uote</text></svg>'
def logo(w, onRed=False):
    if onRed: a,b,c=stack(w,'#FFFFFF','#FFFFFF','rgba(255,255,255,0.45)','#E8262C'),bubble(round(w*.9),'#FFFFFF','#E8262C'),qb(w,'#FFFFFF','#FFFFFF')
    else: a,b,c=stack(w,'#E8262C','#E8262C','#FFD3D4','#FFFFFF'),bubble(round(w*.9),'#E8262C','#FFFFFF'),qb(w,'#1A1A1A','#E8262C')
    return (f'<sc-if value="{{{{ isLogoStack }}}}" hint-placeholder-val="{{{{ true }}}}">{a}</sc-if>'
            f'<sc-if value="{{{{ isLogoBubble }}}}" hint-placeholder-val="{{{{ false }}}}">{b}</sc-if>'
            f'<sc-if value="{{{{ isLogoQ }}}}" hint-placeholder-val="{{{{ false }}}}">{c}</sc-if>')

import sys; sys.path.insert(0,'/tmp/v5'); from plan import bg_layer
import hero_anim
css=open('/tmp/v5/css.txt').read()+hero_anim.CSS
home=open('/tmp/v5/home.html').read().replace('@@HERO@@',hero_anim.HERO).replace('@@LOGO_HEAD@@',logo(150)).replace('@@LOGO_FOOT@@',logo(220,True))
intro=f'''<sc-if value="{{{{ showIntro }}}}" hint-placeholder-val="{{{{ false }}}}">
<div class="intro" aria-hidden="true">
<sc-if value="{{{{ isLogoStack }}}}" hint-placeholder-val="{{{{ true }}}}">
<svg class="ib ib1" viewBox="0 0 300 118"><path d="{BUB}" fill="none" stroke="#FFFFFF" stroke-width="4"/></svg>
<svg class="ib ib2" viewBox="0 0 300 118"><path d="{BUB}" fill="rgba(255,255,255,0.45)"/></svg>
</sc-if>
<svg class="ib ib3" viewBox="0 0 300 118"><path d="{BUB}" fill="#FFFFFF"/><g class="iword">{word('#E8262C')}</g></svg>
<div class="itag">{{{{ slogan }}}}</div>
</div>
</sc-if>'''
# header shared
header=f'''<header style="position: sticky; top: 0; z-index: 40; background: rgba(255,255,255,.95); backdrop-filter: blur(12px); border-bottom: 1.5px solid #F6E3E2">
<div style="max-width: 1200px; margin: 0 auto; padding: 16px 28px 12px; display: flex; align-items: center; justify-content: space-between; gap: 16px">
<button onClick="{{{{ goHome }}}}" aria-label="WeQuote home" style="background: none; border: 0; padding: 0; cursor: pointer; display: flex; align-items: center">{logo(150)}</button>
<nav style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap">
<sc-if value="{{{{ isHome }}}}" hint-placeholder-val="{{{{ true }}}}"><a class="nl" href="#how">How it works</a><a class="nl" href="#pricing">Pricing</a><a class="nl" href="#faq">FAQ</a></sc-if>
<sc-if value="{{{{ isQuote }}}}" hint-placeholder-val="{{{{ false }}}}"><button class="ghost" onClick="{{{{ goHome }}}}">← Back to site</button></sc-if>
<button class="btn" onClick="{{{{ goQuote }}}}" style="background: #E8262C; color: #FFFFFF; padding: 12px 22px; min-height: 46px; font-size: 15px">Get a price</button>
</nav>
</div>
<sc-if value="{{{{ isQuote }}}}" hint-placeholder-val="{{{{ false }}}}"><div style="height: 6px; background: #FFE3E2"><div class="bar" style="height: 6px; background: #E8262C; width: {{{{ progress }}}}"></div></div></sc-if>
</header>'''
# quiz main
m0=q.index('<main'); m1=q.index('</main>')+len('</main>')
qmain=q[m0:m1]
qmain=qmain.replace('<main style="flex: 1; width: 100%; max-width: 880px; margin: 0 auto; padding: 36px 24px 80px">','<main style="flex: 1; width: 100%; max-width: 880px; margin: 0 auto; padding: 40px 24px 80px">\n<div style="display: inline-block; font-size: 13px; font-weight: 700; color: #B3141A; background: #FFE9E8; border-radius: 999px; padding: 6px 12px; margin-bottom: 14px">DEMO · nothing is sent</div>')
quiz='<sc-if value="{{ isQuote }}" hint-placeholder-val="{{ false }}">\n<div style="min-height: 100vh">'+qmain+'</div>\n</sc-if>'
h0=q.index('<style>')+len('<style>'); h1=q.index('</style>')
style=q[h0:h1]+css
body=f'''<div class="wq" style="min-height: 100vh; color: #1A1A1A; position: relative">
{intro}
{bg_layer()}
<div style="position: relative; z-index: 1">
{header}
<sc-if value="{{{{ isHome }}}}" hint-placeholder-val="{{{{ true }}}}">
{home}
</sc-if>
{quiz}
</div>
</div>'''
x0=q.index('<x-dc>')
head=q[:x0].replace('<title>WeQuote – get a price</title>','<title>WeQuote – subcontractor quotes, sourced and levelled</title>')
helmet=q[q.index('<helmet>'):q.index('<style>')].replace('family=Plus+Jakarta+Sans:wght@400;500;600;700;800','family=Plus+Jakarta+Sans:wght@400;500;600;700;800&amp;family=JetBrains+Mono:wght@500;700')
s0=q.index('<script type="text/x-dc"'); script=q[s0:]
props='{"logo":{"editor":"enum","default":"Three-quote stack","options":["Three-quote stack","Wordmark bubble","Q speech bubble"]},"slogan":{"editor":"enum","default":"Three quotes. Zero chasing.","options":["Three quotes. Zero chasing.","Every quote, dead level.","Your subbie quotes, sorted.","We chase. You choose.","Cheapest on paper isn&#39;t cheapest on site."]},"$preview":{"width":1440,"height":6200}}'
script=re.sub(r"data-props='[^']*'", "data-props='"+props+"'", script,1)
logic=open('/tmp/v5/logic.js').read()
# inject extra state + methods
script=script.replace("constructor(props) { super(props); this.state = Object.assign({}, FRESH, { trades: {}, dueBy: {}, fu: {}, files: [] }); }",
 "constructor(props) { super(props); this.state = Object.assign({}, FRESH, { trades: {}, dueBy: {}, fu: {}, files: [], screen: 'home', showIntro: true, view: 'raw', days: 8 }); }\n"+logic)
script=script.replace("    return {\n      progress:","    const home = this.homeVals();\n    return Object.assign(home, {\n      progress:",1)
script=script.replace("      nextLabel: name === 'result' ? '' : (isLast ? 'See my price →' : 'Next →')\n    };","      nextLabel: name === 'result' ? '' : (isLast ? 'See my price →' : 'Next →')\n    });")
script=script.replace("restart: () => this.setState(Object.assign({}, FRESH, { trades: {}, dueBy: {}, fu: {}, files: [] })),","restart: () => { this.setState(Object.assign({}, FRESH, { trades: {}, dueBy: {}, fu: {}, files: [], screen: 'home' })); try { window.scrollTo(0, 0); } catch (e) {} },")
out=head+'<x-dc>\n'+helmet+'<style>'+style+'</style>\n</helmet>\n'+body+'\n</x-dc>\n\n'+script
open(P+'V5.dc.html','w').write(out)
print(len(out))
