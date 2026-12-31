#!/usr/bin/env python3
"""Website V9 = V8 pages and logic + a new home page, one typeface and one palette across every page.
Usage: python3 -I website-demo/v9/source/v9_patch.py website-demo/v8/V8.dc.html website-demo/v9/V9.dc.html
Anchor patches; fails loudly if an anchor is missing or not unique."""
import os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
s = open(sys.argv[1], encoding='utf-8').read()
rd = lambda n: open(os.path.join(HERE, n), encoding='utf-8').read()
ns = {}
exec(compile(rd('home_gen.py'), 'home_gen.py', 'exec'), ns)

def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        sys.exit('anchor found %d times (want %d): %s' % (n, count, old[:90]))
    s = s.replace(old, new)

# 1. home page markup (keeps V8's FAQ answers and footer links)
a = s.index('<!-- HOME (V8.2'); b = s.index('<sc-if value="{{ isTradesPg }}"')
old = s[a:b]
faq = '\n'.join(re.findall(r'<details><summary>.*?</details>', old, re.S))
if faq.count('<details>') != 6: sys.exit('FAQ items not found')
fa = old.index('<div class="ehWrap ehFootIn">') + len('<div class="ehWrap ehFootIn">'); fb = old.index('</div></footer>')
s = s[:a] + ns['HTML'].replace('%%FAQ%%', faq).replace('%%FOOTER%%', old[fa:fb].strip()) + '\n</sc-if>\n' + s[b:]

# 2. styles: drop V8's home CSS, add V9's
v8css = open(os.path.join(HERE, '../../v8/source/home_v8.css'), encoding='utf-8').read()
rep('<style>\n' + v8css + '</style>\n', '')
# one corner radius (4 px) on every page; circles, small ticks and chat bubbles keep their own
def corner(m):
    v = m.group(2).strip()
    return m.group(0) if '%' in v or re.fullmatch(r'[0-6]px', v) or ' ' in v else m.group(1) + '4px'
s = re.sub(r'(border-radius:\s*)([^;}"!{]+)', corner, s)
rep('<section style="background: #E8262C; color: #FFFFFF">', '<section class="ftIn9">', 7)
rep('</helmet>', '<style>\n' + rd('home_v9.css') + rd('pages_v9.css') + rd('client_dash.css') + '</style>\n</helmet>')

# 3. one typeface (Host Grotesk). Plus Jakarta Sans stays for the logo; the other two are the subbies' own quotes.
s, n = re.subn(r'<link href="https://fonts\.googleapis\.com/css2[^"]*" rel="stylesheet">',
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link href="https://fonts.googleapis.com/css2?family=Host+Grotesk:wght@300..700&amp;family=Plus+Jakarta+Sans:wght@500;800&amp;family=Nanum+Pen+Script&amp;family=Courier+Prime:wght@400;700&amp;display=swap" rel="stylesheet">', s)
if n != 1: sys.exit('font link: %d' % n)
rep("""const f = String(this.props.fonts ?? 'Crafted').split(' ')[0];""", """return { fontD: "'Host Grotesk', system-ui, sans-serif", fontB: "'Host Grotesk', system-ui, sans-serif", fontDW: '500', fontDL: '-0.035em', fontDV: 'normal' };
    const f = String(this.props.fonts ?? 'Crafted').split(' ')[0];""")
s = s.replace("'JetBrains Mono',monospace", "'Host Grotesk',sans-serif").replace("'JetBrains Mono', monospace", "'Host Grotesk', sans-serif")

# 4. one palette: the pink-tinted neutrals become true neutrals, red stays the only colour
for o, w in {'#F1DAD9': '#DCDCD8', '#EBD3D2': '#D2D2CD', '#E6D3D2': '#D2D2CD', '#EADADA': '#D8D8D3', '#D9C3C2': '#C6C6C1', '#F4E4E3': '#E6E6E2', '#F6E3E2': '#E6E6E2',
             '#F3E3E2': '#E6E6E2', '#FBF7F4': '#FFFFFF', '#FFF6F5': '#F5F5F2', '#FFF8F7': '#F7F7F5', '#FBF1F0': '#F5F5F2', '#FFF4F3': '#F5F5F2', '#FFF1F0': '#F5F5F2',
             '#5A4A49': '#4C4C49', '#7A6463': '#666662', '#8A5A58': '#666662', '#8A7473': '#6A6A66', '#9A8584': '#767672', '#6A5655': '#555552', '#3F3434': '#333331', '#4A3D3C': '#444441',
             '#1A1A1A': '#121212'}.items():
    s = s.replace(o, w).replace(o.lower(), w)

# 5. header: simpler logo mark, fewer tabs (Home and Our values stay in the phone menu and footer)
rep('"default":"Three-quote stack"', '"default":"Wordmark bubble"')
rep("this.props.logo ?? 'Three-quote stack'", "this.props.logo ?? 'Wordmark bubble'")
rep('<button class="nl nb" onClick="{{ goHomeTop }}"', '<button class="nl nb hx" onClick="{{ goHomeTop }}"')
rep('<button class="nl nb" onClick="{{ goValues }}"', '<button class="nl nb hx" onClick="{{ goValues }}"')

# 6. opening: the quote of the week on red, 3.6 s, once per visit (it was 6 s every time)
a = s.index('<div class="intro qintro"'); b = s.index('</sc-if>', a)
s = s[:a] + '<div class="in9" onClick="{{ skipIntro }}"><div class="w9"><p aria-label="{{ qText }}"><sc-for list="{{ qWords }}" as="w" hint-placeholder-count="14"><span aria-hidden="true"><i style="animation-delay: {{ w.d }}">{{ w.t }}</i></span> </sc-for></p></div><button onClick="{{ skipIntro }}">Skip</button></div>' + s[b:]
rep("(0.75 + i * 0.07)", "(0.15 + i * 0.075)")
rep("this.introTimer = setTimeout(() => this.setState({ showIntro: false }), 6000);",
    "this.introTimer = setTimeout(() => this.setState({ showIntro: false }), 3650);\n    try { if (sessionStorage.getItem('wq9')) { clearTimeout(this.introTimer); this.setState({ showIntro: false }); } sessionStorage.setItem('wq9', '1'); } catch (e) {}")

# 7. live price: trades picked on the home page are the same ones the quote form uses
rep("view: 'raw', days: 8 }", "view: 'raw', days: 10 }")
rep("const d = Number(s.days) || 8,", "const d = Number(s.days) || 10,")
rep("    return Object.assign(this.fontVals(),", r"""    const bs = this.sel(), bp = bs.filter((t) => !t.req), bMany = bp.length >= 3, bCall = k === 'call', bReq = bs.length - bp.length;
    const bFlip = (code) => () => this.setState((st) => { const tr = Object.assign({}, st.trades); if (tr[code]) delete tr[code]; else tr[code] = true; return { trades: tr, notSure: false }; });
    const bSum = bp.reduce((n, t) => n + TDISC(t, bMany) + (bCall ? 0 : TIERS[k].sur), 0), bSave = bp.reduce((n, t) => n + t.base - TDISC(t, bMany), 0);
    const b9 = {
      b9Groups: TCATS.map((c) => ({ name: c.name, items: TRADES.filter((t) => t.cat === c.id).map((t) => ({ name: t.name, on: !!s.trades[t.code], cls: s.trades[t.code] ? 'bT on' : 'bT', toggle: bFlip(t.code) })) })),
      b9Packs: TPACKS.map((p) => ({ name: p.name, pick: () => { const tr = {}; p.codes.forEach((c) => { tr[c] = true; }); this.setState({ trades: tr, notSure: false }); } })),
      b9Lines: bs.map((t) => ({ name: t.name, price: t.req ? 'On request' : this.money(TDISC(t, bMany) + (bCall ? 0 : TIERS[k].sur)), rm: bFlip(t.code), rmLabel: 'Remove ' + t.name })),
      b9None: !bs.length, b9Any: !!bs.length, b9Count: bs.length ? bs.length + (bs.length === 1 ? ' trade' : ' trades') : 'Prices per trade',
      b9Tier: k === 'std' ? 'Standard. No surcharge.' : k === 'exp' ? 'Express. +$100 per trade.' : k === 'rush' ? 'Rush. +$200 per trade, best efforts.' : 'Too tight to price online. Call us first.',
      b9TotL: bs.length ? 'Total + GST' : 'From, + GST', b9Total: !bs.length ? this.money(195) : !bp.length ? 'On request' : bCall ? 'Call us' : this.money(bSum),
      b9Note: bReq ? (bReq === 1 ? 'One trade is' : bReq + ' trades are') + ' priced on request, within 2 business hours.' : bSave ? 'You’re saving ' + this.money(bSave) + ' with three or more trades.' : bs.length ? 'Add three or more trades and each one gets cheaper.' : 'Three or more trades on one tender: $295 drops to $250, $395 to $350.',
      b9Bar: bs.length + (bs.length === 1 ? ' trade' : ' trades') + (bp.length && !bCall ? ', ' + this.money(bSum) : ''),
      b9See: () => { const e = document.getElementById('slip9'); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'center' }); },
      b9GoL: bs.length ? 'Continue with ' + (bs.length === 1 ? 'this trade' : 'these trades') : 'Get a price',
      b9Go: () => this.toScreen('quote', bs.length ? { step: 1, notSure: false, due: bCall ? '' : this.addWd(d) } : { step: 0 })
    };
    return Object.assign(b9, this.fontVals(),""")
# the running total in the quote form includes the deadline surcharge once a date is known, so it matches the home page
rep("runningTotal: this.money(running),", "runningTotal: this.money(running + (s.due && TIERS[this.tier(this.wd(s.due))] ? (Number(TIERS[this.tier(this.wd(s.due))].sur) || 0) * sel.filter((t) => !t.req).length : 0)),")

# 8. chat button: a plain speech bubble
rep('''aria-label="Chat with WeQuote"><svg width="26" height="22" viewBox="0 0 300 118" aria-hidden="true"><path d="M24 0H276A24 24 0 0 1 300 24V70A24 24 0 0 1 276 94H70L44 116L48 94H24A24 24 0 0 1 0 70V24A24 24 0 0 1 24 0Z" fill="#FFFFFF"/></svg>Chat with WeQuote</button>''',
    '''aria-label="Chat with WeQuote"><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3.5h16a1.5 1.5 0 0 1 1.5 1.5v11a1.5 1.5 0 0 1-1.5 1.5h-9.2L6 21.6v-4.1H4A1.5 1.5 0 0 1 2.500 16V5A1.500 1.500 0 0 1 4 3.500Z" fill="none" stroke="#fff" stroke-width="1.700" stroke-linejoin="round"/></svg></button>''')

# 8b. side panel: one map of the site down the left (side_panel.py + side_panel.css)
ns = {}
exec(compile(rd('side_panel.py'), 'side_panel.py', 'exec'), ns)
ns['add'](s, rep, rd('side_panel.css'))

# 9. client dashboard: same calm look as the team portal (styles are at the end of pages_v9.css)
a = s.index('<!-- ACCOUNT -->'); b = s.index('<div class="acToast"', a); acct = s[a:b]
for o, w in {'font-weight: 800': 'font-weight: 500', 'font-weight: 700': 'font-weight: 500', 'font-weight: 600': 'font-weight: 400', 'letter-spacing: .05em': 'letter-spacing: 0',
             'letter-spacing: .06em': 'letter-spacing: 0', '1.5px solid': '1px solid', 'SUGGESTION · KEEP YOUR JOBS TOGETHER': 'Suggestion', 'NEW TENDER': 'New tender', 'ADD A TRADE': 'Add a trade',
             'TRADE CREDITS · PROPOSED': 'Trade credits, proposed', '💬 ': '', 'YOUR ANSWER': 'Your answer', '{{ o.icon }} {{ o.label }}': '{{ o.label }}', '📎 ': '', '🔗 ': '', '⚑ ': '', 'font-size: 12px': 'font-size: 14px', 'font-size: 12.5px': 'font-size: 14px',
             'font-size: 13px': 'font-size: 14.5px', 'font-size: 13.5px': 'font-size: 14.5px', 'DEMO · sample data. No real sign-in, emails or payments.': 'Demo with sample data. No real sign-in, emails or payments.',
             "G'day {{ acFirst }}.": '{{ acHi }}, {{ acFirst }}.', '<div class="acHelloK">{{ acCompanyLine }}</div>': '<div class="acHelloK">{{ acToday }}</div>'}.items():
    acct = acct.replace(o, w)
s = s[:a] + acct + s[b:]
rep("acFirst: user ? user.first : '', acCompanyLine: user ? (user.company + ' · ' + user.role).toUpperCase() : '',",
    "acFirst: user ? user.first : '', acHi: 'Good ' + (new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'), acToday: new Date().toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' }) + (user ? ', ' + user.company : ''),")
rep("'PAINTER 3 · ASKED BY PHONE'", "'Painter 3, asked by phone'"); rep("'FLOORING 2 · ASKED BY EMAIL'", "'Flooring 2, asked by email'")
rep("kind: 'SCOPE TO APPROVE'", "kind: 'Scope to approve'"); rep("kind: 'SUBBIE QUESTION'", "kind: 'Subbie question'")
rep("{ you: 'YOU', wq: 'WEQUOTE', sys: 'UPDATE', sub: 'SUBBIE' }", "{ you: 'You', wq: 'WeQuote', sys: 'Update', sub: 'Subbie' }")
rep("['flex-end', '#121212', '#FFFFFF', '#FFB4B1', 'YOU'], wq: ['flex-start', '#FFE9E8', '#121212', '#B3141A', 'TAM · WEQUOTE']", "['flex-end', '#121212', '#FFFFFF', '#B9B9B4', 'You'], wq: ['flex-start', '#F1F1EE', '#121212', '#5E5E5A', 'Tam, WeQuote']")
rep("you: ['flex-end', '#121212', '#FFFFFF', '0', '#FFB4B1'], wq: ['flex-start', '#FFE9E8', '#121212', '0', '#B3141A'], sys: ['center', '#F2F7F3', '#1C7C3C', '0', '#1C7C3C']", "you: ['flex-end', '#121212', '#FFFFFF', '0', '#B9B9B4'], wq: ['flex-start', '#F1F1EE', '#121212', '0', '#5E5E5A'], sys: ['center', '#FFFFFF', '#5E5E5A', '0', '#5E5E5A']")
# progress is ink; red only marks what is waiting on the client
rep("bar = (i) => i < t.phase || t.phase === 5 ? '#E8262C' : i === t.phase ? '#F7A3A1' : '#E6E6E2'", "bar = (i) => i < t.phase || t.phase === 5 ? '#121212' : i === t.phase ? '#A9A9A4' : '#E2E2DE'")
rep("ln: i < T.phase ? '#E8262C' : '#DCDCD8', bg: past ? '#E8262C' : '#FFFFFF', bd: past ? '0' : (now ? '6px solid #E8262C' : '3px solid #D2D2CD')", "ln: i < T.phase ? '#121212' : '#DCDCD8', bg: past ? '#121212' : '#FFFFFF', bd: past ? '0' : (now ? '6px solid #E8262C' : '1px solid #B0B0AB')")
rep("['Needs your OK', '#E8262C', '#FFFFFF']", "['Needs your OK', 'transparent', '#C81A20']"); rep("['Question for you', '#E8262C', '#FFFFFF']", "['Question for you', 'transparent', '#C81A20']")
rep("['Done', '#E3F4E8', '#1C7C3C']; if (t.urgent) return ['Urgent · flagged', '#121212', '#FFFFFF']; return [PH[t.phase], '#F5F5F2', '#8A2A27']", "['Done', 'transparent', '#1F7A4D']; if (t.urgent) return ['Urgent, flagged', 'transparent', '#C81A20']; return [PH[t.phase], 'transparent', '#5E5E5A']")
rep("bg: x[1] ? '#E3F4E8' : '#F6EEEE', fg: x[1] ? '#1C7C3C' : '#6A6A66'", "bg: 'transparent', fg: x[1] ? '#1F7A4D' : '#6A6A66'")
rep("fg: x[2], bg: i === 1 && x[0]", "fg: i === 1 && x[0] ? '#E8262C' : '#121212', bg: i === 1 && x[0]")

# 10. client dashboard, second pass: its own top bar, what needs you first, quotes as slips (client_dash.py + client_dash.css)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import client_dash
a = s.index('<!-- ACCOUNT -->'); b = s.index('<!-- PAYMENTS -->', a)
s = s[:a] + client_dash.build(s[a:b]) + s[b:]
rep("    const isNew = !!s.acNew;\n    return Object.assign(foldVals, {", client_dash.VALUES + "    const isNew = !!s.acNew;\n    return Object.assign(foldVals, cd, {")
rep("Report and original quotes are below and in your inbox.", "The report and original quotes are on this page and in your inbox.")
rep("ln: i < T.phase ? '#121212' : '#DCDCD8', bg: past", "ln: past ? '#121212' : '#DCDCD8', bg: past")
rep("(f.link ? '🔗 ' : '📎 ') + f.name", "f.name"); rep("(a.link ? '🔗 ' : '📎 ') + a.name", "a.name"); rep("'🎙️ Voice note'", "'Voice note'")
rep("  acSample() {\n    const ps = this.acSample0();", client_dash.DATES + "  acSample() {\n    const ps = this.acShift(this.acSample0());")
rep("acReceipts: [{ what: 'Office fit-out, Level 3 · services · 2 trades'", "acReceipts: this.acShift([{ what: 'Office fit-out, Level 3 · services · 2 trades'")
rep("date: 'Mon 23 Nov 2026', amt: '$295.00' }] });", "date: 'Mon 23 Nov 2026', amt: '$295.00' }]) });")

# 11. special requests: anything that isn't on the trade list (special.py)
import special
s = special.build(s, sys.exit)
rep('</style>\n</helmet>', special.CSS + '</style>\n</helmet>')

os.makedirs(os.path.dirname(os.path.abspath(sys.argv[2])), exist_ok=True)
open(sys.argv[2], 'w', encoding='utf-8').write(s)
print('V9 written:', sys.argv[2])
