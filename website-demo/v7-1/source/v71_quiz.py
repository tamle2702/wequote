# Part 1: trade catalogue, quiz trade picker (searchable dropdown), pricing for $395 and on-request trades.
import json, re, sys
sys.path.insert(0, '/tmp/w71/src')
from trades import CATS, T, POPULAR, PACKS

def rep(src, old, new, count=1):
    n = src.count(old)
    if n < 1:
        raise SystemExit('ANCHOR NOT FOUND: ' + old[:90])
    if count == 1 and n != 1:
        raise SystemExit('ANCHOR NOT UNIQUE (%d): %s' % (n, old[:90]))
    return src.replace(old, new) if count != 1 else src.replace(old, new, 1)

def between(src, start, end, new, keep_end=True):
    a = src.index(start); b = src.index(end, a)
    return src[:a] + new + (src[b:] if keep_end else src[b + len(end):])

def price_label(t):
    code, name, cat, base, tier = t[:5]
    if tier == 'req': return 'Price on request'
    if code == 'CONREC': return '$395 site visit · $195 from photos'
    return '$%d' % base

def js_catalogue():
    rows = []
    for t in T:
        code, name, cat, base, tier, kw = t[:6]
        rows.append({'code': code, 'name': name, 'cat': cat, 'base': base, 'req': tier == 'req', 'core': tier == 'core',
                     'price': price_label(t), 'kw': kw, 'pop': code in POPULAR})
    out = 'const TRADES = [\n' + ',\n'.join('  ' + json.dumps(r, ensure_ascii=False) for r in rows) + '\n];\n'
    out += 'const TCATS = ' + json.dumps([{'id': c[0], 'name': c[1]} for c in CATS], ensure_ascii=False) + ';\n'
    out += 'const TPACKS = ' + json.dumps([{'name': p[0], 'codes': p[1]} for p in PACKS], ensure_ascii=False) + ';\n'
    out += 'const TDISC = (t, many) => (many && t.base === 295 ? 250 : many && t.base === 395 && t.code !== \'CONREC\' ? 350 : t.base);\n'
    return out

QUIZ_MARKUP = r'''<!-- 1 TRADES -->
<sc-if value="{{ isTrades }}" hint-placeholder-val="{{ true }}">
<section class="pop">
<h1 class="h" style="font-size: 44px; line-height: 1.02; margin: 0 0 10px">Which trades do you need priced?</h1>
<p style="margin: 0 0 22px; font-size: 17px; color: #5A4A49">Search {{ tCount }} commercial trades or browse by category. Book 3 or more priced trades on one tender and $295 trades drop to $250, $395 trades to $350.</p>
<div class="tPick">
<div class="tSearch">
<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8A5A58" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
<input class="tIn" type="search" autocomplete="off" placeholder="Search trades, e.g. joinery, sprinklers, epoxy" value="{{ tq }}" onInput="{{ setTq }}" onFocus="{{ openT }}" aria-label="Search trades" aria-controls="tList" aria-expanded="{{ tOpen }}">
<button class="tAll" onClick="{{ toggleT }}" aria-expanded="{{ tOpen }}" aria-controls="tList">{{ tAllLabel }}</button>
</div>
<sc-if value="{{ tOpen }}" hint-placeholder-val="{{ false }}">
<div class="tDrop" id="tList">
<div class="tCats"><sc-for list="{{ tCatChips }}" as="c" hint-placeholder-count="6"><button class="tCat" onClick="{{ c.pick }}" aria-pressed="{{ c.on }}" style="background: {{ c.bg }}; color: {{ c.fg }}; border-color: {{ c.bd }}">{{ c.name }} <span style="opacity: .7">{{ c.n }}</span></button></sc-for></div>
<div class="tScroll" role="listbox" aria-multiselectable="true" aria-label="Trades">
<sc-for list="{{ tGroups }}" as="g" hint-placeholder-count="3">
<div class="tGH">{{ g.name }}<span>{{ g.n }}</span></div>
<sc-for list="{{ g.items }}" as="t" hint-placeholder-count="4">
<button class="tOpt" role="option" aria-selected="{{ t.on }}" onClick="{{ t.toggle }}" style="background: {{ t.bg }}">
<span class="tBox" style="background: {{ t.boxBg }}; border-color: {{ t.boxBd }}">{{ t.tick }}</span>
<span class="tNm"><span style="font-weight: 700">{{ t.name }}</span><sc-if value="{{ t.pop }}" hint-placeholder-val="{{ false }}"><span class="tPop">Popular</span></sc-if></span>
<span class="tPr" style="color: {{ t.prFg }}">{{ t.price }}</span>
</button>
</sc-for>
</sc-for>
<sc-if value="{{ tNone }}" hint-placeholder-val="{{ false }}"><div class="tEmpty">No trade matches “{{ tqShow }}” yet.</div></sc-if>
<sc-if value="{{ tCanCustom }}" hint-placeholder-val="{{ false }}"><button class="tCustom" onClick="{{ addCustom }}"><b>+ Add “{{ tqShow }}” as a trade</b><span>Not on our list? We’ll still find subbies. Price confirmed within 2 business hours, nothing charged for it now.</span></button></sc-if>
</div>
<div class="tDropF"><span>{{ tSelLine }}</span><button class="btn" onClick="{{ closeT }}" style="background: #1A1A1A; color: #FFFFFF; min-height: 44px; padding: 10px 22px; font-size: 15px">Done</button></div>
</div>
</sc-if>
</div>
<sc-if value="{{ tClosed }}" hint-placeholder-val="{{ true }}">
<div class="tPopRow"><span class="tPopL">Popular:</span><sc-for list="{{ tPopular }}" as="p" hint-placeholder-count="8"><button class="tQuick" onClick="{{ p.toggle }}" aria-pressed="{{ p.on }}" style="background: {{ p.bg }}; color: {{ p.fg }}; border-color: {{ p.bd }}">{{ p.mark }} {{ p.name }}</button></sc-for></div>
</sc-if>
<sc-if value="{{ tHasSel }}" hint-placeholder-val="{{ false }}">
<div class="tSelBox">
<div class="tSelH"><span>Your trades · {{ tSelN }}</span><button class="acLink" onClick="{{ clearT }}">Clear all</button></div>
<div class="tChips"><sc-for list="{{ tSel }}" as="c" hint-placeholder-count="3"><span class="tChip" style="background: {{ c.bg }}"><span>{{ c.name }}</span><b>{{ c.price }}</b><button onClick="{{ c.remove }}" aria-label="{{ c.rmLabel }}">×</button></span></sc-for></div>
</div>
</sc-if>
<div class="tPkH">Or start from a typical package, then add or remove trades</div>
<div class="tPks">
<sc-for list="{{ tPacks }}" as="p" hint-placeholder-count="4"><button class="tPk" onClick="{{ p.pick }}" style="border-color: {{ p.bd }}"><span class="h" style="font-size: 19px">{{ p.name }}</span><span style="font-size: 13.5px; color: #5A4A49; line-height: 1.45">{{ p.list }}</span><span class="tPkN">{{ p.n }} trades</span></button></sc-for>
<button class="tPk" onClick="{{ toggleNotSure }}" style="border-color: {{ nsBd }}; background: {{ nsBg }}; color: {{ nsFg }}"><span class="h" style="font-size: 19px">Not sure yet</span><span style="font-size: 13.5px; line-height: 1.45; opacity: .85">Upload the drawings and we’ll suggest the trades to price.</span><span class="tPkN">{{ nsMark }}</span></button>
</div>
</section>
</sc-if>

'''

CSS = r'''<style>
.tPick{position:relative}.tSearch{display:flex;align-items:center;gap:10px;background:#FFFFFF;border:2px solid #EBD3D2;border-radius:18px;padding:6px 6px 6px 16px;box-shadow:0 8px 28px rgba(232,38,44,.08)}.tSearch:focus-within{border-color:#E8262C}
.tIn{flex:1;min-width:0;border:0;outline:0;background:transparent;font:600 17px var(--fb),sans-serif;color:#1A1A1A;padding:12px 0;min-height:44px}
.tAll{cursor:pointer;border:0;border-radius:13px;background:#1A1A1A;color:#FFFFFF;font:800 14px var(--fb),sans-serif;padding:12px 16px;min-height:44px;white-space:nowrap}
.tDrop{margin-top:10px;background:#FFFFFF;border:1.5px solid #EBD3D2;border-radius:20px;box-shadow:0 24px 60px rgba(26,26,26,.12);overflow:hidden}
.tCats{display:flex;gap:6px;overflow-x:auto;padding:12px 12px 10px;border-bottom:1px solid #F4E4E3;scrollbar-width:thin}
.tCat{cursor:pointer;flex:0 0 auto;border:1.5px solid;border-radius:999px;padding:8px 13px;font:700 13px var(--fb),sans-serif;min-height:38px;white-space:nowrap}
.tScroll{max-height:380px;overflow-y:auto;padding:4px 8px 8px}
.tGH{position:sticky;top:0;z-index:1;background:#FFFFFF;display:flex;justify-content:space-between;font:800 12px 'JetBrains Mono',monospace;letter-spacing:.08em;text-transform:uppercase;color:#E8262C;padding:12px 10px 6px}.tGH span{color:#B79C9B}
.tOpt{cursor:pointer;width:100%;display:grid;grid-template-columns:26px minmax(0,1fr) auto;gap:12px;align-items:center;text-align:left;border:0;border-radius:12px;padding:10px;min-height:46px;font:500 15px var(--fb),sans-serif;color:#1A1A1A}.tOpt:hover{background:#FFF4F3 !important}
.tBox{width:22px;height:22px;border:2px solid;border-radius:7px;display:flex;align-items:center;justify-content:center;color:#FFFFFF;font-weight:900;font-size:14px;box-sizing:border-box}
.tNm{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center}.tPop{font:800 10.5px var(--fb),sans-serif;letter-spacing:.05em;text-transform:uppercase;background:#FFE9E8;color:#B3141A;border-radius:999px;padding:3px 7px}
.tPr{font-weight:800;font-size:14px;white-space:nowrap;text-align:right}
.tEmpty{padding:18px 12px 6px;color:#7A6463;font-size:15px}
.tCustom{cursor:pointer;width:100%;text-align:left;display:flex;flex-direction:column;gap:3px;margin:8px 0 4px;border:2px dashed #E8262C;background:#FFF6F5;border-radius:14px;padding:14px;font:500 14px var(--fb),sans-serif;color:#1A1A1A}.tCustom b{color:#B3141A;font-size:15.5px}.tCustom span{color:#5A4A49}
.tDropF{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 12px 10px 18px;border-top:1px solid #F4E4E3;background:#FFFAF9;font-weight:700;font-size:14px;color:#5A4A49}
.tPopRow{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:14px}.tPopL{font-weight:800;font-size:13px;color:#8A5A58;letter-spacing:.04em;margin-right:2px}
.tQuick{cursor:pointer;border:1.5px solid;border-radius:999px;padding:9px 14px;font:700 14px var(--fb),sans-serif;min-height:42px}
.tSelBox{margin-top:18px;background:#FFFFFF;border:1.5px solid #F1DAD9;border-radius:20px;padding:16px 18px}
.tSelH{display:flex;justify-content:space-between;align-items:center;font-weight:800;font-size:15px;margin-bottom:10px}
.tChips{display:flex;flex-wrap:wrap;gap:8px}.tChip{display:inline-flex;align-items:center;gap:8px;border-radius:999px;padding:6px 6px 6px 14px;font-size:14.5px;font-weight:600;color:#1A1A1A}.tChip b{font-size:13px;color:#B3141A}.tChip button{cursor:pointer;width:30px;height:30px;border-radius:999px;border:0;background:#FFFFFF;color:#1A1A1A;font-size:18px;line-height:1}
.tPkH{margin:26px 0 10px;font-weight:800;font-size:15px;color:#3F3434}
.tPks{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}
.tPk{cursor:pointer;display:flex;flex-direction:column;gap:6px;text-align:left;background:#FFFFFF;border:2px solid;border-radius:20px;padding:16px 18px;font-family:var(--fb),sans-serif;color:#1A1A1A;min-height:120px}.tPk:hover{border-color:#E8262C !important}
.tPkN{margin-top:auto;font:800 12px 'JetBrains Mono',monospace;letter-spacing:.06em;color:#E8262C;text-transform:uppercase}
@media (max-width:760px){.tIn{font-size:16px}.tAll{padding:10px 12px;font-size:13px}.tScroll{max-height:56vh}.tOpt{grid-template-columns:24px minmax(0,1fr);row-gap:2px}.tPr{grid-column:2;text-align:left;font-size:13px}.tPks{grid-template-columns:minmax(0,1fr)}.tPk{min-height:0}}
</style>
'''

TRADE_VALS = r'''
  tradeVals() {
    const s = this.state, q = (s.tq || '').trim().toLowerCase(), cat = s.tCat || 'all', custom = s.custom || [];
    const ALL = TRADES.concat(custom), on = (c) => !!s.trades[c];
    const toggle = (c) => () => { const tr = Object.assign({}, this.state.trades); if (tr[c]) delete tr[c]; else tr[c] = true; this.setState({ trades: tr, notSure: false }); };
    const words = q.split(/\s+/).filter(Boolean);
    const match = (t) => !words.length || words.every((w) => (t.name + ' ' + (t.kw || '') + ' ' + t.code + ' ' + ((TCATS.find((c) => c.id === t.cat) || {}).name || '')).toLowerCase().indexOf(w) >= 0);
    const priced = this.sel().filter((t) => !t.req), many = priced.length >= 3;
    const pr = (t) => (t.req ? 'Price on request' : t.code === 'CONREC' ? t.price : '$' + TDISC(t, many && on(t.code)) + ' + GST');
    const item = (t) => { const o = on(t.code); return { code: t.code, name: t.name, pop: !!t.pop, on: o, tick: o ? '✓' : '', price: pr(t), prFg: t.req ? '#8A5A58' : '#1A1A1A', bg: o ? '#FFF1F0' : '#FFFFFF', boxBg: o ? RED : '#FFFFFF', boxBd: o ? RED : '#D9C3C2', toggle: toggle(t.code) }; };
    const groups = TCATS.filter((c) => cat === 'all' || c.id === cat).map((c) => { const items = TRADES.filter((t) => t.cat === c.id && match(t)).map(item); return { name: c.name, n: items.length, items: items }; }).filter((g) => g.items.length);
    const cg = custom.filter(match).map(item); if (cg.length) groups.push({ name: 'Your own trades', n: cg.length, items: cg });
    const exact = ALL.some((t) => t.name.toLowerCase() === q);
    const chip = (id, name, n) => { const o = cat === id; return { name: name, n: n, on: o, bg: o ? '#1A1A1A' : '#FFFFFF', fg: o ? '#FFFFFF' : '#1A1A1A', bd: o ? '#1A1A1A' : '#EBD3D2', pick: () => this.setState({ tCat: id }) }; };
    const sel = this.sel();
    const tSel = sel.map((t) => ({ name: t.name, price: t.req ? 'on request' : (t.code === 'CONREC' ? 'from $195' : '$' + TDISC(t, many)), bg: t.req ? '#F4EEEE' : '#FFE9E8', rmLabel: 'Remove ' + t.name, remove: toggle(t.code) }));
    const packs = TPACKS.map((p) => { const all = p.codes.every((c) => on(c)); return { name: p.name, n: p.codes.length, list: p.codes.map((c) => (TRADES.find((t) => t.code === c) || {}).name).join(', '), bd: all ? RED : '#F1DAD9',
      pick: () => { const tr = Object.assign({}, this.state.trades); p.codes.forEach((c) => { tr[c] = true; }); this.setState({ trades: tr, notSure: false }); this.acFlash ? this.acFlash(p.name + ' package added. Remove anything you don’t need.') : null; } }; });
    const pop = TRADES.filter((t) => t.pop).map((t) => { const o = on(t.code); return { name: t.name, on: o, mark: o ? '✓' : '+', bg: o ? RED : '#FFFFFF', fg: o ? '#FFFFFF' : '#1A1A1A', bd: o ? RED : '#EBD3D2', toggle: toggle(t.code) }; });
    const nReq = sel.filter((t) => t.req).length;
    return {
      tCount: TRADES.length, tq: s.tq || '', tqShow: (s.tq || '').trim(), tOpen: !!s.tOpen, tClosed: !s.tOpen,
      setTq: (e) => this.setState({ tq: e.target.value, tOpen: true }), openT: () => this.setState({ tOpen: true }), closeT: () => this.setState({ tOpen: false, tq: '' }),
      toggleT: () => this.setState({ tOpen: !this.state.tOpen }), tAllLabel: s.tOpen ? 'Close ▴' : 'Browse all ▾',
      tCatChips: [chip('all', 'All', TRADES.length + custom.length)].concat(TCATS.map((c) => chip(c.id, c.name, TRADES.filter((t) => t.cat === c.id).length))),
      tGroups: groups, tNone: !!q && !groups.length, tCanCustom: q.length >= 3 && !exact,
      addCustom: () => { const nm = (this.state.tq || '').trim().replace(/^./, (x) => x.toUpperCase()); const c = 'CUST' + ((this.state.custom || []).length + 1); const tr = Object.assign({}, this.state.trades); tr[c] = true;
        this.setState({ custom: (this.state.custom || []).concat([{ code: c, name: nm, cat: 'custom', base: 0, req: true, price: 'Price on request', kw: '' }]), trades: tr, tq: '', notSure: false }); },
      tSelLine: sel.length ? sel.length + (sel.length === 1 ? ' trade' : ' trades') + ' picked' + (nReq ? ' · ' + nReq + ' on request' : '') : 'Tick as many as you like',
      tPopular: pop, tHasSel: sel.length > 0, tSelN: sel.length + (nReq ? ' (' + nReq + ' price on request)' : ''), tSel: tSel,
      clearT: () => this.setState({ trades: {} }), tPacks: packs,
      toggleNotSure: () => this.setState({ notSure: !this.state.notSure, trades: {}, tOpen: false }), nsBd: s.notSure ? RED : '#F1DAD9', nsBg: s.notSure ? RED : '#FFFFFF', nsFg: s.notSure ? '#FFFFFF' : '#1A1A1A', nsMark: s.notSure ? '✓ Selected' : 'We suggest trades'
    };
  }
'''

PRICE_NEW = r'''  price() {
    const s = this.state, sel = this.sel(), many = sel.filter((t) => !t.req).length >= 3;
    return sel.map((t) => {
      let base = t.base, sub = '';
      if (t.req) { const due0 = s.split && s.dueBy[t.code] ? s.dueBy[t.code] : s.due; return { t: t, base: 0, sub: (t.cat === 'custom' ? 'Your trade · ' : 'Specialist trade · ') + 'price confirmed within 2 business hours, not charged now', due: due0, n: this.wd(due0), k: 'std', tr: TIERS.std, call: false, req: true, total: 0 }; }
      if (t.code === 'CONREC') { if (s.fu.CONREC === 'photo') { base = 195; sub = 'Budget price from photos'; } else sub = 'Site-inspected price'; }
      if (t.code === 'CLEAN') sub = s.fu.CLEAN === 'staged' ? 'Staged cleans' : 'Final clean';
      if (t.code === 'FLOOR') sub = s.fu.FLOOR === 'yes' ? 'Finishes schedule supplied' : 'No finishes schedule yet: we’ll confirm selections with you';
      if (t.cat === 'serv') sub = (sub ? sub + ' · ' : '') + 'Licensed trade, priced from your services drawings';
      if (many && TDISC(t, true) !== t.base && t.code !== 'CONREC') { base = TDISC(t, true); sub = (sub ? sub + ' · ' : '') + '3+ trades rate (usually $' + t.base + ')'; }
      const due = s.split && s.dueBy[t.code] ? s.dueBy[t.code] : s.due;
      const n = this.wd(due), k = this.tier(n) || 'std', tr = TIERS[k];
      return { t: t, base: base, sub: sub, due: due, n: n, k: k, tr: tr, call: k === 'call', req: false, total: k === 'call' ? 0 : base + tr.sur };
    });
  }
'''

def patch(src):
    # catalogue
    src = between(src, 'const TRADES = [', 'const TYPES = [', js_catalogue())
    # sel includes custom trades
    src = rep(src, "  sel() { return TRADES.filter((t) => this.state.trades[t.code]); }",
              "  sel() { return TRADES.concat(this.state.custom || []).filter((t) => this.state.trades[t.code]); }")
    # pricing
    src = between(src, '  price() {', '  ok(name) {', PRICE_NEW)
    src = rep(src, "    const priced = lines.filter((l) => !l.call), anyCall = lines.some((l) => l.call), allCall = lines.length > 0 && priced.length === 0;",
              "    const priced = lines.filter((l) => !l.call && !l.req), anyCall = lines.some((l) => l.call), anyReq = lines.some((l) => l.req), allCall = lines.length > 0 && priced.length === 0, allReq = allCall && !anyCall;")
    src = rep(src, "    const running = sel.reduce((a, t) => a + (t.base === 295 && sel.length >= 3 ? 250 : (t.code === 'CONREC' && s.fu.CONREC === 'photo' ? 195 : t.base)), 0);",
              "    const manyR = sel.filter((t) => !t.req).length >= 3;\n    const running = sel.reduce((a, t) => a + (t.req ? 0 : (t.code === 'CONREC' ? (s.fu.CONREC === 'photo' ? 195 : 395) : TDISC(t, manyR))), 0);")
    src = rep(src, "    if (sel.length >= 3) notes.push('3+ trades on one tender: $295 trades charged at $250 each.');",
              "    if (manyR) notes.push('3+ priced trades on one tender: $295 trades charged at $250 and $395 trades at $350 each.');\n    if (anyReq) notes.push('Trades marked “price on request” aren’t charged now. We confirm their price within 2 business hours and add them only once you OK it.');")
    src = rep(src, "      base: this.money(l.base), sur: l.call ? 'Under 3 days' : (l.tr.name + (l.tr.sur ? ' +$' + l.tr.sur : ' +$0')),",
              "      base: l.req ? 'On request' : this.money(l.base), sur: l.req ? 'Not charged now' : l.call ? 'Under 3 days' : (l.tr.name + (l.tr.sur ? ' +$' + l.tr.sur : ' +$0')),")
    src = rep(src, "      surColour: l.call ? INK : (l.tr.sur ? RED : '#1C7C3C'), total: l.call ? 'Call us' : this.money(l.total), totColour: l.call ? '#7A6463' : INK",
              "      surColour: l.req ? '#7A6463' : l.call ? INK : (l.tr.sur ? RED : '#1C7C3C'), total: l.req ? 'We confirm' : l.call ? 'Call us' : this.money(l.total), totColour: l.call || l.req ? '#7A6463' : INK")
    src = rep(src, "      resultTitle: s.notSure ? 'We’ll suggest your trades' : (allCall ? 'Let’s talk about that deadline' : 'Here’s your price'),",
              "      resultTitle: s.notSure ? 'We’ll suggest your trades' : (allReq ? 'We’ll confirm your price' : allCall ? 'Let’s talk about that deadline' : 'Here’s your price'),")
    src = rep(src, "      total: s.notSure ? 'After review' : (allCall ? 'Call us' : this.money(total) + (anyCall ? ' + call' : '')),",
              "      total: s.notSure ? 'After review' : (allReq ? 'We confirm' : allCall ? 'Call us' : this.money(total) + (anyCall ? ' + call' : '') + (anyReq ? ' + TBC' : '')),")
    src = rep(src, "      submitLabel: allCall ? 'Request a call back' : (s.notSure ? 'Send me suggested trades' : 'Continue to payment \\u2192'),",
              "      submitLabel: allReq ? 'Send for pricing' : allCall ? 'Request a call back' : (s.notSure ? 'Send me suggested trades' : 'Continue to payment \\u2192'),")
    src = rep(src, "      doneText: s.notSure ? 'We\\u2019ll review your drawings and come back with suggested trades and a fixed price.' : (allCall ?",
              "      doneText: s.notSure ? 'We\\u2019ll review your drawings and come back with suggested trades and a fixed price.' : allReq ? 'We\\u2019ll confirm the price for your trades within 2 business hours. Nothing is charged until you OK it.' : (allCall ?")
    # payment only takes priced lines
    src = rep(src, "      const ls = this.price().filter((l) => !l.call);", "      const ls = this.price().filter((l) => !l.call && !l.req);")
    # markup
    src = between(src, '<!-- 1 TRADES -->', '<!-- 2 PROJECT TYPE -->', QUIZ_MARKUP)
    # trade vals into quiz + all screens
    src = rep(src, "    const home = this.homeVals();\n", "    const home = Object.assign(this.homeVals(), this.tradeVals(), this.trPageVals());\n")
    src = rep(src, "  tile(on) {", TRADE_VALS.lstrip('\n') + "  tile(on) {")
    # css
    src = rep(src, '</helmet>', CSS + '</helmet>')
    return src

if __name__ == '__main__':
    a, b = sys.argv[1], sys.argv[2]
    s = open(a, encoding='utf-8').read()
    open(b, 'w', encoding='utf-8').write(patch(s))
    print('quiz ok')
