#!/usr/bin/env python3
"""Website V8 = V7.1 (+ PR #3 documents & project chat) + link to the WeQuote Portal (team side).
Usage: python3 -I website-demo/v8/source/v8_patch.py website-demo/v7-1/V7-1.dc.html website-demo/v8/V8.dc.html
Anchor patches; fails loudly if an anchor is missing or not unique."""
import re, sys
src, out = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read()

def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        sys.exit('anchor found %d times (want %d): %s' % (n, count, old[:90]))
    s = s.replace(old, new)

# 1. bridge helpers + replay on login
rep("  acSample() {", r"""  // V8: link with the WeQuote Portal (team side). Demo: shared browser event log (assets/wq-bridge.js). Live: same Apps Script backend.
  wqEmit(kind, P, T, text, files) {
    try {
      if (!window.WQBridge || !P) return;
      const u = this.state.acUser || {};
      const e = window.WQBridge.push({ from: 'client', kind: kind, web: P.id, project: P.name, trade: T ? T.name : '', code: T ? (T.code || '') : '', name: u.name || 'Client', company: u.company || '', text: text || '', files: (files || []).map((f) => ({ name: f.name, link: f.link || '' })) });
      if (this.wqSeen) this.wqSeen[e.id] = 1;
    } catch (err) {}
  }
  wqMsg(e, unread) {
    if (e.from === 'team') return { who: 'wq', unread: !!unread, text: e.text, files: e.files || [], label: String((e.name || 'Tam').split(' ')[0]).toUpperCase() + ' · WEQUOTE', meta: 'Just now · from the WeQuote Portal' };
    return { who: 'you', text: e.text, files: e.files || [], meta: 'Earlier · sent to the WeQuote team' };
  }
  wqApply(evs) {
    const ps = this.state.acProjects; if (!ps || !ps.length) return;
    let n = 0;
    const out = ps.map((p, i) => { const mine = evs.filter((e) => e.from === 'team' && e.kind === 'chat' && e.web === p.id); if (!mine.length) return p; n += mine.length; return Object.assign({}, p, { chat: (p.chat || []).concat(mine.map((e) => this.wqMsg(e, this.state.acProj !== i))) }); });
    if (n) { this.setState({ acProjects: out }); this.acFlash(n === 1 ? 'New message from the WeQuote team' : n + ' new messages from the WeQuote team'); }
  }
  acSample() {
    const ps = this.acSample0();
    try { if (window.WQBridge) { const ev = window.WQBridge.read().filter((e) => e.kind === 'chat'); ps.forEach((p) => { const mine = ev.filter((e) => e.web === p.id); if (mine.length) p.chat = (p.chat || []).concat(mine.map((e) => this.wqMsg(e, e.from === 'team'))); }); ev.forEach((e) => { if (this.wqSeen) this.wqSeen[e.id] = 1; }); } } catch (err) {}
    return ps;
  }
  acSample0() {""")

# 2. start watching; deep links (#login, ?demo=client)
rep("  componentDidMount() {", r"""  componentDidMount() {
    try { if (window.WQBridge) { this.wqSeen = {}; window.WQBridge.read().forEach((e) => { this.wqSeen[e.id] = 1; }); window.WQBridge.watch((evs) => this.wqApply(evs), this.wqSeen); } } catch (e) {}
    try {
      if (/[?&]demo=client/.test(location.search)) setTimeout(() => { try { this.setState({ showIntro: false }); this.acctVals().acTryDemo(); } catch (e) {} }, 60);
      else if (location.hash === '#login') setTimeout(() => this.toScreen('acct', { showIntro: false, acView: 'signin', acErr: '' }), 60);
    } catch (e) {}""")

# 3. project chat: send to the team instead of the canned auto-reply
s2 = re.sub(r"this\.setState\(\{ acChatTxt: '', acChatAtts: \[\], acChatLink: '', acChatLinkOpen: false, acChatTyping: true \}\);\s*clearTimeout\(this\.acChatT\); this\.acChatT = setTimeout\(\(\) => \{.*?\}, 2600\);",
            "this.setState({ acChatTxt: '', acChatAtts: [], acChatLink: '', acChatLinkOpen: false, acChatTyping: false }); this.wqEmit('chat', P, null, txt, atts); this.acFlash('Sent to the WeQuote team. Replies land here.');",
            s, count=1, flags=re.S)
if s2 == s: sys.exit('chat anchor missing')
s = s2
rep("p.chat.push({ who: 'you', text: txt, files: atts, meta: 'Just now' }); return p; });",
    "p.chat.push({ who: 'you', text: txt, files: atts, meta: 'Just now · sent to the WeQuote team' }); return p; });")

# 4. other client events -> team portal (urgent, scope, answers, documents)
rep("upd(pi, ti, (t) => { t.urgent = { when: when, why: why };",
    "this.wqEmit('urgent', P, T, why + (note ? '. ' + note : '')); upd(pi, ti, (t) => { t.urgent = { when: when, why: why };")
rep("acApproveScope: () => { upd(pi, ti, (t) => {", "acApproveScope: () => { this.wqEmit('scope_ok', P, T, 'Scope approved'); upd(pi, ti, (t) => {")
rep("if (v.length < 8) return err('Tell us what should change, so we can fix it.');",
    "if (v.length < 8) return err('Tell us what should change, so we can fix it.'); this.wqEmit('scope_change', P, T, v);")
rep("const voice = atts.some((a) => a.voice), files = atts.filter((a) => !a.voice).map((a) => a.name);",
    "const voice = atts.some((a) => a.voice), files = atts.filter((a) => !a.voice).map((a) => a.name); this.wqEmit('answer', P, T, (qMsg && qMsg.text ? 'Q: ' + qMsg.text + '\\nA: ' : '') + (ans || (voice ? 'Voice note (kept with WeQuote)' : 'File attached')), atts.filter((a) => !a.voice));")
rep("const addDocs = (items) => {\n      if (!T || !items.length) return;",
    "const addDocs = (items) => {\n      if (!T || !items.length) return; this.wqEmit('docs', P, T, 'Added ' + (items.length === 1 ? 'a document' : items.length + ' documents') + (T.scopeOk ? ' after scope approval (check for addendum)' : ' before RFQs go out'), items);")

# 5. footer: team login -> portal
rep('<button onClick="{{ goAcct }}">Client login</button></div>',
    '<button onClick="{{ goAcct }}">Client login</button><button onClick="{{ goTeam }}">WeQuote team</button></div>', count=s.count('<button onClick="{{ goAcct }}">Client login</button></div>'))
rep("goAcct: () => this.toScreen('acct',", "goTeam: () => { try { window.location.href = 'portal/index.html'; } catch (e) {} }, goAcct: () => this.toScreen('acct',")

# 6. (Tam, 16 Dec) "Sign in" wording, Dashboard next to Home, WeQuote team next to FAQ
rep("acNavLabel: user ? 'Dashboard' : 'Log in', acNavShort: user ? 'My jobs' : 'Log in', acLogBg: user || s.screen === 'acct' ? '#1A1A1A' : '#FFFFFF', acLogFg: user || s.screen === 'acct' ? '#FFFFFF' : '#1A1A1A',",
    "acNavLabel: user ? 'Sign out' : 'Sign in', acNavShort: user ? 'Sign out' : 'Sign in', acSignedIn: !!user, acLogBg: !user && s.screen === 'acct' ? '#1A1A1A' : '#FFFFFF', acLogFg: !user && s.screen === 'acct' ? '#FFFFFF' : '#1A1A1A', acNavBtn: () => (user ? this.acctVals().acSignOut() : this.toScreen('acct', { menuOpen: false, acView: 'signin', acNew: false, acErr: '', acProj: null, acTrade: null })),")
rep('<button class="btn acLogBtn" onClick="{{ goAcct }}"', '<button class="btn acLogBtn" onClick="{{ acNavBtn }}"')
rep('<button class="nl nb" onClick="{{ goHomeTop }}" style="color: {{ cHome }}">Home</button>',
    '<button class="nl nb" onClick="{{ goHomeTop }}" style="color: {{ cHome }}">Home</button> <sc-if value="{{ acSignedIn }}" hint-placeholder-val="{{ false }}"><button class="nl nb" onClick="{{ goAcct }}" style="color: {{ cAcct }}">Dashboard</button></sc-if>')
rep('<div class="mMenu">\n<button onClick="{{ goHomeTop }}">Home</button>',
    '<div class="mMenu">\n<button onClick="{{ goHomeTop }}">Home</button><sc-if value="{{ acSignedIn }}" hint-placeholder-val="{{ false }}"><button onClick="{{ goAcct }}">Dashboard</button></sc-if>')
rep('<button onClick="{{ goFaq }}">FAQ</button><button onClick="{{ goPay }}">Pay an invoice</button><button onClick="{{ goAcct }}">{{ acNavLabel }}</button>',
    '<button onClick="{{ goFaq }}">FAQ</button><button onClick="{{ goTeam }}">WeQuote team</button><button onClick="{{ goPay }}">Pay an invoice</button><button onClick="{{ acNavBtn }}">{{ acNavLabel }}</button>')
old_f = '<button onClick="{{ goFaq }}">FAQ</button><button onClick="{{ goPay }}">Pay an invoice</button><button onClick="{{ goAcct }}">Client login</button><button onClick="{{ goTeam }}">WeQuote team</button>'
rep(old_f, '<button onClick="{{ goFaq }}">FAQ</button><button onClick="{{ goTeam }}">WeQuote team</button><button onClick="{{ goPay }}">Pay an invoice</button><button onClick="{{ goAcct }}">Client sign in</button>', count=s.count(old_f))
rep("'Log in to WeQuote'", "'Sign in to WeQuote'")
rep("acCodeBtn: isNew ? 'Continue' : 'Log in',", "acCodeBtn: isNew ? 'Continue' : 'Sign in',")

# 7. (Tam, 17 Dec) home page redesign, V8.2: cinematic film hero (5 chapters, film mode), page slides over it,
#    living skyline band, sticky "How it works" with living clips, sunset close, floating pill header on home.
#    V8.3: the "Quote of the week" opening is a film title card that hits into the film; the header is see-through
#    glass (dark over the film and dark sections, light over paper).
#    Markup: source/home_v8.html, styles: source/home_v8.css. Media: site-build/media/ (free Pexels footage, cut by
#    make_media.py, credits in CREDITS.md). Motion: site-build/wq-motion.js (added to the page by export_site.py).
import os
_here = os.path.dirname(os.path.abspath(__file__))
_home = open(os.path.join(_here, 'home_v8.html'), encoding='utf-8').read()
_css = open(os.path.join(_here, 'home_v8.css'), encoding='utf-8').read()
_a = s.index('<!-- HERO -->')
_b = s.index('<sc-if value="{{ isTradesPg }}"')
_old = s[_a:_b]
_fa = _old.index('<div><sc-if value="{{ isLogoStack }}"')
_fb = _old.rindex('</div>\n</section>')
_footer = _old[_fa:_fb].rstrip()
if _footer.endswith('</div>'):
    _footer = _footer[:-6]  # drop the closing tag of the old footer wrapper
_faq = '\n'.join(re.findall(r'<details><summary>.*?</details>', _old[_old.index('<!-- FAQ -->'):]))
if _faq.count('<details>') != 6:
    sys.exit('FAQ items not found')
_faq = re.sub(r'<p style="[^"]*">', '<p>', _faq)
s = s[:_a] + _home.replace('%%FOOTER%%', _footer).replace('%%FAQ%%', _faq) + '</sc-if>\n' + s[_b:]
rep('<header style="position: sticky;', '<header class="{{ hdrCls }}" style="position: sticky;')
rep("isHome: s.screen === 'home',", "isHome: s.screen === 'home', hdrCls: s.screen === 'home' ? (s.menuOpen ? 'wqHdr wqFloat wqOpen' : 'wqHdr wqFloat') : 'wqHdr',")
# (Tam, 17 Dec) the glass header keeps the three key tabs visible on tablet widths too (class nk, see home_v8.css)
for _t in ('goHow }}">How it works', 'goTrades }}" style="color: {{ cTrades }}">Trades', 'goPricing }}">Pricing'):
    rep('<button class="nl nb" onClick="{{ ' + _t, '<button class="nl nb nk" onClick="{{ ' + _t)
rep('</helmet>', '<style>\n' + _css + '</style>\n</helmet>')
rep('family=Hanken+Grotesk:wght@400..800', 'family=Hanken+Grotesk:wght@200..800')

# 8. (Tam, 18 Dec) the opening quote should suit the film and say what we do. Tam's line: "you don't need 20 phone
#    calls, you only need the call from WeQuote". New QUOTES entry, made the default (the old quotes stay selectable).
#    Tam picked: "We make the 20 phone calls. You take the one that matters." (\u00a0 avoids a lone last word).
_Q9 = ('9 · One call', 'We make the 20 phone calls. You take the one that\\u00a0matters.', 'Every tender, every trade')
rep("      '8 · Allow for': ['Allow for: whatever the architect draws next week.', 'Provisional sums, explained']\n",
    "      '8 · Allow for': ['Allow for: whatever the architect draws next week.', 'Provisional sums, explained'],\n"
    "      '%s': ['%s', '%s']\n" % _Q9)
rep('"default":"5 · Measure twice","options":["1 · Tender closes 2 pm"', '"default":"%s","options":["1 · Tender closes 2 pm"' % _Q9[0])
rep('"8 · Allow for"]', '"8 · Allow for","%s"]' % _Q9[0])
rep("this.props.weekQuote ?? '5 · Measure twice'", "this.props.weekQuote ?? '%s'" % _Q9[0])

open(out, 'w', encoding='utf-8').write(s)
print('V8 written:', out)
