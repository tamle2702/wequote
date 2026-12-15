# Part 2: Trades page, nav links, home page trade sections, pricing cards, FAQ/about/chat copy.
import re, sys
sys.path.insert(0, '/tmp/w71/src')
from v71_quiz import rep, between
from trades import T, CATS

N = len(T)

PAGE = r'''<sc-if value="{{ isTradesPg }}" hint-placeholder-val="{{ false }}">
<section class="trHero"><div class="pgBanGrid"></div><div class="pgIn" style="position: relative; padding-top: 70px; padding-bottom: 56px">
<div class="trKick">TRADES WE PRICE · MELBOURNE COMMERCIAL</div>
<h1 class="h trH1">__N__ trades.<br>One place to get them all priced.</h1>
<p class="trSub">From the strip-out to the final clean. Pick every trade on your tender, and we find the subbies, chase them and hand you 3+ quotes per trade, compared.</p>
<div class="trStats"><div><b>__NP__</b><span>priced online, pay at checkout</span></div><div><b>__NR__</b><span>specialist trades, price confirmed in 2 business hours</span></div><div><b>Any</b><span>other trade: type it in and we’ll find subbies</span></div></div>
</div></section>
<section class="pgIn" style="padding-top: 34px; padding-bottom: 70px">
<div class="trBar">
<div class="tSearch" style="flex: 1 1 340px"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8A5A58" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input class="tIn" type="search" autocomplete="off" placeholder="Search all trades" value="{{ tpQ }}" onInput="{{ setTpQ }}" aria-label="Search all trades"></div>
<div class="trCart"><span>{{ tpCartLine }}</span><button class="btn" onClick="{{ tpGo }}" style="background: #E8262C; color: #FFFFFF; min-height: 46px; padding: 11px 20px; font-size: 15px">{{ tpGoLabel }}</button></div>
</div>
<div class="tCats" style="border: 0; padding: 14px 0 6px"><sc-for list="{{ tpCats }}" as="c" hint-placeholder-count="6"><button class="tCat" onClick="{{ c.pick }}" aria-pressed="{{ c.on }}" style="background: {{ c.bg }}; color: {{ c.fg }}; border-color: {{ c.bd }}">{{ c.name }} <span style="opacity: .7">{{ c.n }}</span></button></sc-for></div>
<div class="trGrid">
<sc-for list="{{ tpGroups }}" as="g" hint-placeholder-count="6">
<div class="card trCard">
<div class="trCH"><span class="trNo">{{ g.no }}</span><h2 class="h" style="font-size: 22px; margin: 0">{{ g.name }}</h2></div>
<div class="trCN">{{ g.note }}</div>
<sc-for list="{{ g.items }}" as="t" hint-placeholder-count="5">
<button class="trRow" onClick="{{ t.toggle }}" aria-pressed="{{ t.on }}" style="background: {{ t.bg }}"><span class="trAdd" style="background: {{ t.addBg }}; color: {{ t.addFg }}; border-color: {{ t.addBd }}">{{ t.mark }}</span><span style="font-weight: 700">{{ t.name }}</span><span class="trP" style="color: {{ t.prFg }}">{{ t.price }}</span></button>
</sc-for>
</div>
</sc-for>
</div>
<sc-if value="{{ tpNone }}" hint-placeholder-val="{{ false }}"><div class="card" style="padding: 22px; margin-top: 16px"><div style="font-weight: 800; font-size: 18px">Can’t see “{{ tpQShow }}”?</div><div style="color: #5A4A49; margin: 4px 0 12px">Add it to your quote anyway. We’ll find subbies for it and confirm the price within 2 business hours.</div><button class="btn" onClick="{{ tpAddCustom }}" style="background: #1A1A1A; color: #FFFFFF">+ Add “{{ tpQShow }}”</button></div></sc-if>
<div class="trHow">
<div><b>Priced online</b><span>Tick the trade, see the price, pay at checkout. If we can’t meet your deadline we refund in full.</span></div>
<div><b>Price on request</b><span>Specialist trades (asbestos, lifts, facades and the like) need a look at the scope first. Nothing is charged until you OK the price.</span></div>
<div><b>Licensed trades</b><span>Electrical, plumbing, mechanical, fire and gas subbies are checked against their Victorian licence or registration before we invite them.</span></div>
</div>
<p style="font-size: 13.5px; color: #8A5A58; margin: 18px 0 0">Prices are proposed and shown + GST. WeQuote isn’t registered for GST yet, so no GST is charged until it is. 3+ priced trades on one tender: $295 trades drop to $250 and $395 trades to $350.</p>
</section>
__FOOTER__
</sc-if>'''

HOME_BAND = r'''
<!-- TRADES BAND (V7.1) -->
<section id="trades" class="mSec" style="max-width: 1200px; margin: 0 auto; padding: 84px 28px 10px">
<div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 18px; margin-bottom: 26px">
<div><div style="font-weight: 800; color: #E8262C; font-size: 14px; letter-spacing: .1em; margin-bottom: 12px">TRADES</div><h2 class="h mH2" style="font-size: 54px; line-height: 1; margin: 0">__N__ trades. One booking.</h2>
<p style="font-size: 18px; line-height: 1.6; color: #4A3D3C; margin: 12px 0 0; max-width: 620px">Price the whole tender in one go, from strip-out to the final clean. Missing a trade? Type it in and we’ll still find the subbies.</p></div>
<button class="btn" onClick="{{ goTrades }}" style="background: #1A1A1A; color: #FFFFFF">See all __N__ trades →</button>
</div>
<div class="trBand"><sc-for list="{{ tpCatTiles }}" as="c" hint-placeholder-count="9"><button class="trTile" onClick="{{ c.open }}"><span class="trNo">{{ c.no }}</span><span class="h" style="font-size: 20px; line-height: 1.1">{{ c.name }}</span><span style="font-size: 13.5px; color: #5A4A49; line-height: 1.45">{{ c.eg }}</span><span class="trTN">{{ c.n }} trades →</span></button></sc-for></div>
</section>
'''

CSS = r'''<style>
.trHero{position:relative;background:#1A1A1A;color:#FFFFFF;overflow:hidden}.trHero .pgBanGrid{opacity:.5}
.trKick{font:800 13px 'JetBrains Mono',monospace;letter-spacing:.1em;color:#FF8A86;margin-bottom:14px}
.trH1{font-size:64px;line-height:.98;margin:0 0 16px;max-width:900px}.trSub{font-size:19px;line-height:1.6;color:rgba(255,255,255,.8);max-width:660px;margin:0 0 30px}
.trStats{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;max-width:900px}.trStats div{border:1.5px solid rgba(255,255,255,.18);border-radius:18px;padding:16px 18px;display:flex;flex-direction:column;gap:4px}.trStats b{font-family:var(--fd),sans-serif;font-size:34px;color:#FFFFFF}.trStats span{font-size:14px;color:rgba(255,255,255,.75);line-height:1.4}
.trBar{display:flex;flex-wrap:wrap;gap:12px;align-items:center}.trCart{display:flex;align-items:center;gap:12px;background:#FFFFFF;border:1.5px solid #F1DAD9;border-radius:18px;padding:6px 6px 6px 16px;font-weight:700;font-size:14.5px;color:#3F3434}
.trGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:16px;margin-top:10px;align-items:start}
.trCard{padding:20px 16px 12px}.trCH{display:flex;align-items:center;gap:10px;padding:0 4px}.trNo{font:800 12px 'JetBrains Mono',monospace;color:#E8262C;background:#FFE9E8;border-radius:8px;padding:4px 7px}
.trCN{font-size:13px;color:#8A7473;margin:6px 4px 10px;line-height:1.45}
.trRow{cursor:pointer;width:100%;display:grid;grid-template-columns:30px minmax(0,1fr) auto;gap:10px;align-items:center;text-align:left;border:0;border-radius:12px;padding:8px 6px;min-height:44px;font:500 15px var(--fb),sans-serif;color:#1A1A1A}.trRow:hover{background:#FFF4F3 !important}
.trAdd{width:26px;height:26px;border-radius:8px;border:1.5px solid;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:15px}
.trP{font-weight:800;font-size:13.5px;white-space:nowrap}
.trHow{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px;margin-top:26px}.trHow div{background:#FFF6F5;border-radius:18px;padding:18px 20px;display:flex;flex-direction:column;gap:6px}.trHow b{font-size:16px}.trHow span{font-size:14.5px;line-height:1.55;color:#4A3D3C}
.trBand{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}
.trTile{cursor:pointer;display:flex;flex-direction:column;gap:8px;text-align:left;background:rgba(255,255,255,.92);border:1.5px solid #F1DAD9;border-radius:22px;padding:18px 18px 16px;font-family:var(--fb),sans-serif;color:#1A1A1A;min-height:150px}.trTile:hover{border-color:#E8262C;transform:translateY(-2px)}.trTile{transition:transform .2s,border-color .2s}.trTile .trNo{align-self:flex-start}
.trTN{margin-top:auto;font-weight:800;font-size:13.5px;color:#E8262C}
@media (max-width:760px){.trH1{font-size:40px}.trSub{font-size:16.5px}.trGrid{grid-template-columns:minmax(0,1fr)}.trCart{width:100%;justify-content:space-between;box-sizing:border-box}.trBand{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.trTile{min-height:0;padding:14px}.trTile .h{font-size:16px !important}}
</style>
'''

PAGE_VALS = r'''
  trPageVals() {
    const s = this.state, q = (s.tpQ || '').trim().toLowerCase(), cat = s.tpCat || 'all', on = (c) => !!s.trades[c];
    const toggle = (c) => () => { const tr = Object.assign({}, this.state.trades); if (tr[c]) delete tr[c]; else tr[c] = true; this.setState({ trades: tr, notSure: false }); };
    const words = q.split(/\s+/).filter(Boolean);
    const match = (t) => !words.length || words.every((w) => (t.name + ' ' + (t.kw || '') + ' ' + t.code).toLowerCase().indexOf(w) >= 0);
    const NOTE = { prep: 'Get the site ready and safe.', struct: 'Slabs, steel, masonry and repairs.', env: 'Keep the weather out.', walls: 'Fitout walls, ceilings and fire stopping.', join: 'Built-ins, doors and washrooms.', fin: 'Everything you see and walk on.', serv: 'Licensed trades, priced from your services drawings.', ext: 'Outside the building line.', close: 'Ready to hand over.' };
    const groups = TCATS.map((c, i) => ({ c: c, i: i })).filter((x) => cat === 'all' || x.c.id === cat).map((x) => {
      const items = TRADES.filter((t) => t.cat === x.c.id && match(t)).map((t) => { const o = on(t.code); return { name: t.name, on: o, mark: o ? '✓' : '+', bg: o ? '#FFF1F0' : 'transparent', addBg: o ? RED : '#FFFFFF', addFg: o ? '#FFFFFF' : '#1A1A1A', addBd: o ? RED : '#E6D3D2',
        price: t.req ? 'On request' : t.code === 'CONREC' ? 'from $195' : '$' + t.base, prFg: t.req ? '#8A5A58' : '#1A1A1A', toggle: toggle(t.code) }; });
      return { no: String(x.i + 1).padStart(2, '0'), name: x.c.name, note: NOTE[x.c.id] || '', items: items };
    }).filter((g) => g.items.length);
    const chip = (id, name, n) => { const o = cat === id; return { name: name, n: n, on: o, bg: o ? '#1A1A1A' : '#FFFFFF', fg: o ? '#FFFFFF' : '#1A1A1A', bd: o ? '#1A1A1A' : '#EBD3D2', pick: () => this.setState({ tpCat: id }) }; };
    const sel = this.sel();
    const EG = { prep: 'Demolition, scaffolding, core drilling, skips', struct: 'Concreting, structural steel, blockwork, rectification', env: 'Roofing, waterproofing, glazing, render', walls: 'Plasterboard, grid ceilings, partitions, fire stopping', join: 'Joinery, carpentry, doors, washrooms', fin: 'Painting, flooring, tiling, signage, blinds', serv: 'Electrical, mechanical, fire, plumbing, data', ext: 'Landscaping, paving, line marking, fencing', close: 'Builders clean, furniture install' };
    return {
      isTradesPg: s.screen === 'trades', goTrades: () => this.toScreen('trades', { menuOpen: false }), cTrades: s.screen === 'trades' ? '#E8262C' : '#1A1A1A',
      tpQ: s.tpQ || '', tpQShow: (s.tpQ || '').trim(), setTpQ: (e) => this.setState({ tpQ: e.target.value }),
      tpCats: [chip('all', 'All', TRADES.length)].concat(TCATS.map((c) => chip(c.id, c.name, TRADES.filter((t) => t.cat === c.id).length))),
      tpGroups: groups, tpNone: !!q && !groups.length,
      tpAddCustom: () => { const nm = (this.state.tpQ || '').trim().replace(/^./, (x) => x.toUpperCase()); const c = 'CUST' + ((this.state.custom || []).length + 1); const tr = Object.assign({}, this.state.trades); tr[c] = true; this.setState({ custom: (this.state.custom || []).concat([{ code: c, name: nm, cat: 'custom', base: 0, req: true, price: 'Price on request', kw: '' }]), trades: tr, tpQ: '' }); },
      tpCartLine: sel.length ? sel.length + (sel.length === 1 ? ' trade picked' : ' trades picked') : 'Tap + to add trades',
      tpGoLabel: sel.length ? 'Get my price →' : 'Start a quote →',
      tpGo: () => this.toScreen('quote', { step: sel.length ? 1 : 0, notSure: false, tOpen: false, menuOpen: false }),
      tpCatTiles: TCATS.map((c, i) => ({ no: String(i + 1).padStart(2, '0'), name: c.name, eg: EG[c.id] || '', n: TRADES.filter((t) => t.cat === c.id).length, open: () => this.toScreen('trades', { tpCat: c.id, tpQ: '', menuOpen: false }) }))
    };
  }
'''

MARQ = ['Demolition &amp; strip-out', 'Plasterboard &amp; ceilings', 'Joinery &amp; shopfitting', 'Painting', 'Electrical', 'Mechanical &amp; air con', 'Floor coverings', 'Glazing &amp; shopfronts', 'Fire sprinklers', 'Waterproofing', 'Tiling', 'Signage', 'Epoxy flooring', 'Builders clean', 'Concrete rectification']

def patch(src):
    nP = sum(1 for t in T if t[4] != 'req'); nR = N - nP
    # footer copy from About page
    a = src.index('<sc-if value="{{ isAbout }}"'); fs = src.index('<section style="background: #E8262C; color: #FFFFFF"><div class="pgIn" style="padding-top: 34px;', a); fe = src.index('</section>', fs) + len('</section>')
    footer = src[fs:fe]
    page = PAGE.replace('__N__', str(N)).replace('__NP__', str(nP)).replace('__NR__', str(nR)).replace('__FOOTER__', footer)
    src = src[:a] + page + src[a:]
    # nav (desktop, mobile menu, footers)
    src = rep(src, '<button class="nl nb" onClick="{{ goPricing }}">Pricing</button>', '<button class="nl nb" onClick="{{ goTrades }}" style="color: {{ cTrades }}">Trades</button>\n<button class="nl nb" onClick="{{ goPricing }}">Pricing</button>')
    src = rep(src, '<button onClick="{{ goHomeTop }}">Home</button><button onClick="{{ goHow }}">How it works</button><button onClick="{{ goPricing }}">Pricing</button>', '<button onClick="{{ goHomeTop }}">Home</button><button onClick="{{ goHow }}">How it works</button><button onClick="{{ goTrades }}">Trades</button><button onClick="{{ goPricing }}">Pricing</button>')
    src = src.replace('<div class="pgFootLinks"><button onClick="{{ goHomeTop }}">Home</button><button onClick="{{ goAbout }}">Who we are</button>', '<div class="pgFootLinks"><button onClick="{{ goHomeTop }}">Home</button><button onClick="{{ goTrades }}">Trades</button><button onClick="{{ goAbout }}">Who we are</button>')
    # marquee
    m = ''.join('<span>%s</span><span>●</span>' % x for x in MARQ)
    src = between(src, '<div class="marq h" style="font-size: 22px">', '</div>\n</div>\n\n<!-- PROBLEM', '<div class="marq h" style="font-size: 22px">\n' + m + '\n' + m + '\n')
    # home trades band before HOW IT WORKS
    src = rep(src, '<!-- HOW IT WORKS -->', HOME_BAND.replace('__N__', str(N)) + '\n<!-- HOW IT WORKS -->')
    # pricing cards
    src = rep(src, '<div style="font-weight: 800; font-size: 14px; color: #8A5A58; letter-spacing: .06em">FITOUT TRADES</div>', '<div style="font-weight: 800; font-size: 14px; color: #8A5A58; letter-spacing: .06em">FITOUT &amp; BUILDING TRADES</div>')
    src = rep(src, '<div style="line-height: 1.9; margin-bottom: 24px">Painting<br>Plasterboard &amp; ceilings<br>Floor coverings<br>Wall &amp; floor tiling</div>', '<div style="line-height: 1.9; margin-bottom: 24px">Painting, plaster &amp; ceilings<br>Joinery, carpentry &amp; doors<br>Flooring, tiling &amp; glazing<br>Demolition, roofing + 20 more</div>')
    src = rep(src, '<div style="font-weight: 700; color: #8A5A58; margin-bottom: 16px">Simpler scopes, same 3+ quotes</div>\n<div style="line-height: 1.9; margin-bottom: 24px">Builders clean<br>Final or staged</div>', '<div style="font-weight: 700; color: #8A5A58; margin-bottom: 16px">Simpler scopes, same 3+ quotes</div>\n<div style="line-height: 1.9; margin-bottom: 24px">Builders clean<br>Blinds, line marking, insulation<br>Skips, hoardings, sealants</div>')
    src = rep(src, '<div style="font-weight: 800; font-size: 14px; color: #8A5A58; letter-spacing: .06em">CONCRETE RECTIFICATION</div>', '<div style="font-weight: 800; font-size: 14px; color: #8A5A58; letter-spacing: .06em">SERVICES &amp; SPECIALIST</div>')
    src = rep(src, '<div style="font-weight: 700; color: #8A5A58; margin-bottom: 16px">Site-inspected quotes</div>\n<div style="line-height: 1.9; margin-bottom: 24px">Or $195 for a budget price<br>from your photos</div>\n<button class="btn" onClick="{{ pickCon }}" style="background: #1A1A1A; color: #FFFFFF; width: 100%; margin-top: auto">Price rectification</button>',
              '<div style="font-weight: 700; color: #8A5A58; margin-bottom: 16px">$350 each when you book 3+ on one tender</div>\n<div style="line-height: 1.9; margin-bottom: 24px">Electrical, data &amp; security<br>Mechanical, plumbing &amp; fire<br>Structural steel, concrete repair</div>\n<button class="btn" onClick="{{ goTrades }}" style="background: #1A1A1A; color: #FFFFFF; width: 100%; margin-top: auto">See all trades</button>')
    # copy updates
    src = rep(src, 'Commercial projects across Melbourne, starting with painting, plasterboard and ceilings, floor coverings, tiling, builders cleans and concrete rectification. More trades are on the way.',
              'Commercial projects across Melbourne. We price %d trades, from strip-out and structure to finishes, services and the final clean. %d specialist trades (like asbestos, lifts and facades) are priced on request, and if your trade isn’t listed you can type it in and we’ll still find subbies.' % (N, nR))
    src = rep(src, '<div class="pgFact"><b>Starter trades</b><span>Painting, plasterboard and ceilings, floor coverings, tiling, builders cleans, concrete rectification</span></div>',
              '<div class="pgFact"><b>Trades</b><span>%d commercial trades, from demolition to the final clean, plus anything else you need</span></div>' % N)
    src = re.sub(r"if \(/\(trade\|paint\|plaster\|floor\|tiling\|tile\|clean\|concrete\|rectif\|cover\)/\.test\(t\)\) return \{ text: '[^']*' \};",
                 "if (/(trade|paint|plaster|floor|tiling|tile|clean|concrete|rectif|cover|joinery|electric|mechanical|hvac|fire|plumb|ceiling|demol|glaz|steel|waterproof|sign)/.test(t)) return { text: 'We price %d commercial trades across Melbourne: strip-out and site works, concrete and structure, roofing and waterproofing, walls and ceilings, joinery and doors, floors and finishes, licensed services (electrical, mechanical, plumbing, fire, data), external works and builders cleans. Specialist trades like asbestos, lifts and facades are priced on request. Not on the list? I can ask Tam.' };" % N, src, count=1)
    # pages logic
    src = rep(src, "  tradeVals() {", PAGE_VALS.lstrip('\n') + "  tradeVals() {")
    src = rep(src, '</helmet>', CSS + '</helmet>')
    return src

if __name__ == '__main__':
    s = open(sys.argv[1], encoding='utf-8').read()
    open(sys.argv[2], 'w', encoding='utf-8').write(patch(s))
    print('pages ok')
