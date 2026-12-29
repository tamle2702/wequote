"""V9 client dashboard, used by v9_patch.py step 10. Rebuilds the signed-in screens around the parts that already work
(answer box, scope approval, comparison, chat, documents, checkout), so nothing a client can do today is lost.
Words and layout are here; looks are in client_dash.css."""
import re


def build(acct):
    """acct = the ACCOUNT block of the page. Returns the same block with new signed-in screens."""
    def cut(start, end, src=None):
        src = acct if src is None else src
        if src.count(start) < 1: raise SystemExit('client_dash: start not found: ' + start[:90])
        a = src.index(start); b = src.find(end, a + len(start))
        if b < 0: raise SystemExit('client_dash: end not found: ' + end[:90])
        return src[a:b]

    dash = '<sc-if value="{{ acIsDash }}" hint-placeholder-val="{{ false }}">'
    head = acct[:acct.index(dash)]

    urgent = cut('<sc-if value="{{ acCanUrgent }}"', '<div class="card acLineCard"')
    stops = cut('<div class="acLineBig">', '\n<div style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; justify-content: center">')
    scope_ok = cut('<sc-if value="{{ acScopeNeeds }}"', '<sc-if value="{{ acHasCmp }}"')
    compare = cut('<sc-if value="{{ acHasCmp }}"', '<sc-if value="{{ acFbTradeOpen }}"')
    fb_trade = cut('<sc-if value="{{ acFbTradeOpen }}"', '<div class="card" style="padding: 20px">\n<h2 class="h" style="font-size: 22px; margin: 0 0 4px">Questions and updates')
    msgs = cut('<sc-for list="{{ acMsgs }}"', '</div>\n<sc-if value="{{ acCanAnswer }}"')
    answer = cut('<sc-if value="{{ acCanAnswer }}"', '\n</div>\n</div>\n<div>\n<div class="card acChatC"')
    chat = cut('<div class="card acChatC" id="acChat"', '<div class="card" style="padding: 20px">\n<div class="acKV">')
    scope_done = cut('<sc-if value="{{ acScopeDone }}"', '</div>\n</div>\n</sc-if>\n</sc-if>\n\n<sc-if value="{{ acTabIsBuy }}"')
    fb_gen = cut('<sc-if value="{{ acFbGenIdle }}"', '\n</div>\n</div>\n</div>\n</sc-if>\n\n<sc-if value="{{ acHasTrade }}"')
    naming = cut('<sc-if value="{{ acFoldNaming }}"', '<sc-if value="{{ acFoldIsOne }}"')
    buy = cut('<div class="acBuy">', '</sc-if>\n\n<sc-if value="{{ acTabIsAccount }}"')
    account = cut('<div class="acCols">', '</sc-if>\n</sc-if>\n', acct[acct.index('<sc-if value="{{ acTabIsAccount }}"'):])
    end = acct[acct.index(account) + len(account):]            # closes the Account tab, the dashboard and the page wrapper
    end = end[len('</sc-if>\n</sc-if>\n'):]

    # smaller wording and markup changes inside the reused parts
    answer = answer.replace('<sc-if value="{{ acCanAnswer }}" hint-placeholder-val="{{ false }}"><div class="acBox">',
        '<sc-if value="{{ acCanAnswer }}" hint-placeholder-val="{{ false }}"><section class="cdAsk"><div class="cdKind">Question for you</div><h2>{{ cdQ }}</h2><p class="cdBy">{{ cdQBy }}</p><div class="acBox">', 1)
    answer = answer.replace('<div style="font-size: 14px; font-weight: 500; color: #E8262C; letter-spacing: 0; margin-bottom: 6px">Your answer</div>\n', '', 1)
    answer = answer.replace('Type your answer, or record a voice note. Say which areas, drawings or specs it applies to.', 'Type your answer. Say which areas or drawings it applies to.', 1)
    answer = re.sub(r'</div></sc-if>\s*$', '</div></section></sc-if>', answer)
    scope_ok = scope_ok.replace('NEEDS YOUR OK', 'Needs your OK').replace('✓ Scope is right, send RFQs', 'Scope is right, send it out').replace('background: #1C7C3C; color: #FFFFFF', 'background: #E8262C; color: #FFFFFF')
    compare = compare.replace('YOUR COMPARED QUOTES', 'Your compared quotes').replace('RECOMMENDED', 'Our pick')
    urgent = urgent.replace('<span style="font-size: 20px">⚑</span>', '')
    msgs = msgs.replace('{{ acMsgs }}', '{{ cdMsgs }}')
    fb = lambda t: t.replace('HOW DID WE DO?', 'How did we do?').replace('<span style="font-size: 26px">🙏</span>', '')
    chat = chat.replace('>Project chat</h2>', '>Message WeQuote</h2>', 1)
    account = re.sub(r'<button class="btn" onClick="\{\{ acSignOut \}\}".*?</button>', '', account)

    shell = '''
<div class="cd {{ cdCls }}">
<header class="cdTop"><button class="cdLogo" onClick="{{ goHomeTop }}" aria-label="WeQuote website"><svg viewBox="0 0 300 118" aria-hidden="true"><path d="M24 0H276A24 24 0 0 1 300 24V70A24 24 0 0 1 276 94H70L44 116L48 94H24A24 24 0 0 1 0 70V24A24 24 0 0 1 24 0Z" fill="#E8262C"/><text x="150" y="66" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="56" letter-spacing="-2" fill="#fff"><tspan font-weight="500">We</tspan>Quote</text></svg></button>
<nav class="cdNav" aria-label="Dashboard"><sc-for list="{{ cdNav }}" as="t" hint-placeholder-count="3"><button onClick="{{ t.go }}" aria-current="{{ t.cur }}">{{ t.label }}<sc-if value="{{ t.has }}" hint-placeholder-val="{{ false }}"><i>{{ t.n }}</i></sc-if></button></sc-for></nav>
<div class="cdMe"><button class="btn cdNew" onClick="{{ goQuote }}">New tender</button><button class="cdOut" onClick="{{ acSignOut }}">Sign out</button></div></header>
'''
    home = '''
<sc-if value="{{ cdHome }}" hint-placeholder-val="{{ true }}">
<section class="cdHero"><div class="cdSky"></div><p>{{ acToday }}</p><h1 class="h">{{ acHi }}, {{ acFirst }}.<span>{{ cdLine }}</span></h1></section>
<section class="cdNeed"><sc-for list="{{ cdNeeds }}" as="w" hint-placeholder-count="2"><button class="cdCard" onClick="{{ w.open }}"><span class="cdKind">{{ w.kind }}</span><b>{{ w.say }}</b><span class="cdFor">{{ w.title }}</span><em>{{ w.act }}</em></button></sc-for>
<sc-if value="{{ acNoWaiting }}" hint-placeholder-val="{{ false }}"><div class="cdCard cdClear"><b>All clear. We’re chasing, you’re building.</b><span class="cdFor">We’ll put it here the moment something needs you.</span></div></sc-if></section>
<div class="cdMain"><section>
<div class="cdH"><h2>Your projects</h2><div class="cdFold"><sc-for list="{{ acFoldChips }}" as="f" hint-placeholder-count="3"><button onClick="{{ f.pick }}" aria-pressed="{{ f.on }}">{{ f.name }} <i>{{ f.n }}</i></button></sc-for><button class="add" onClick="{{ acFoldNewOpen }}">New folder</button></div></div>
''' + naming + '''
<sc-if value="{{ acFoldIsOne }}" hint-placeholder-val="{{ false }}"><p class="cdNote">{{ acFoldInfo }} <button class="acLink" onClick="{{ acFoldRemove }}">Remove folder</button></p></sc-if>
<sc-if value="{{ acFoldEmpty }}" hint-placeholder-val="{{ false }}"><p class="cdNote">Nothing in this folder yet. Use the folder menu on any project to put it here.</p></sc-if>
<sc-if value="{{ acHasSug }}" hint-placeholder-val="{{ false }}"><p class="cdNote cdSug"><span>{{ cdSug }}</span><span><button class="acLink" onClick="{{ acSugYes }}">Put them together</button><button class="acLink cdNo" onClick="{{ acSugNo }}">No thanks</button></span></p></sc-if>
<sc-for list="{{ cdProjects }}" as="p" hint-placeholder-count="2"><article class="cdProj"><header><div><h3>{{ p.name }}</h3><p>{{ p.site }}</p></div><div class="cdPA"><button onClick="{{ p.chat }}">Messages<sc-if value="{{ p.isNew }}" hint-placeholder-val="{{ false }}"><i>{{ p.nNew }}</i></sc-if></button><label><select value="{{ p.fv }}" onChange="{{ p.move }}" aria-label="{{ p.moveLabel }}"><sc-for list="{{ p.opts }}" as="o" hint-placeholder-count="3"><option value="{{ o.v }}">{{ o.l }}</option></sc-for></select></label></div></header>
<sc-for list="{{ p.trades }}" as="t" hint-placeholder-count="3"><button class="cdRow" onClick="{{ t.open }}"><span class="cdT"><b>{{ t.name }}</b><small style="color: {{ t.fg }}">{{ t.stage }}</small></span><span class="cdQ"><b>{{ t.big }}</b><small>{{ t.small }}</small></span><span class="cdSteps"><sc-for list="{{ t.steps }}" as="x" hint-placeholder-count="4"><span class="{{ x.c }}" style="--f: {{ x.f }}"><svg viewBox="0 0 48 40" aria-hidden="true"><path class="o" d="{{ x.o }}"></path><path class="l" d="{{ x.l }}"></path></svg><i></i><b>{{ x.t }}</b><small>{{ x.s }}</small></span></sc-for></span></button></sc-for></article></sc-for>
</section><aside>
<div class="cdH"><h2>Lately</h2></div><p class="cdSum">{{ cdWork }}</p>
<ol class="cdFeed"><sc-for list="{{ cdFeed }}" as="f" hint-placeholder-count="5"><li><button onClick="{{ f.open }}"><small>{{ f.when }}, {{ f.trade }}</small>{{ f.text }}</button></li></sc-for></ol>
<div class="cdSmall"><sc-if value="{{ acAskNotify }}" hint-placeholder-val="{{ false }}"><p>Want to know when something changes? <button class="acLink" onClick="{{ acTabAccount }}">Choose your alerts</button></p></sc-if>''' + fb(fb_gen).replace('<h3 class="h" style="font-size: 18px; margin: 0 0 6px">Tell us how we\'re doing</h3><div style="font-size: 14px; color: #444441; line-height: 1.55; margin-bottom: 12px">Good or bad, it helps us get better. Takes 30 seconds.</div><button class="btn" onClick="{{ acFbGenStart }}" style="background: #FFFFFF; color: #121212; border: 1px solid #D2D2CD; min-height: 44px; padding: 10px 18px; font-size: 15px">Give feedback</button>', '<p>How are we doing? <button class="acLink" onClick="{{ acFbGenStart }}">Give feedback</button></p>') + '''</div>
</aside></div>
</sc-if>
'''
    trade = '''
<sc-if value="{{ cdTrade }}" hint-placeholder-val="{{ false }}">
<section class="cdTH"><button class="cdBack" onClick="{{ acCloseTrade }}">← All projects</button>
<div class="cdTT"><div><h1 class="h">{{ acT.name }}</h1><p>{{ acT.proj }}</p></div><div class="cdBig"><p><b>{{ cdT.big }}</b>{{ cdT.small }}</p></div></div>
<span class="cdSteps big"><sc-for list="{{ cdSteps }}" as="x" hint-placeholder-count="4"><span class="{{ x.c }}" style="--f: {{ x.f }}"><svg viewBox="0 0 48 40" aria-hidden="true"><path class="o" d="{{ x.o }}"></path><path class="l" d="{{ x.l }}"></path></svg><i></i><b>{{ x.t }}</b><small>{{ x.s }}</small></span></sc-for></span>
</section>
''' + compare + '''
<div class="cdMain cdTM"><div>
''' + answer + '\n' + scope_ok + '''
<section class="cdLog"><div class="cdH"><h2>What’s happened</h2></div><p class="cdSum">{{ cdReach }}</p><div class="acThread">''' + msgs + '''</div></section>
''' + scope_done + fb(fb_trade) + '''
</div><aside>''' + chat + urgent + '''</aside></div>
</sc-if>
'''
    other = '''
<sc-if value="{{ acTabIsBuy }}" hint-placeholder-val="{{ false }}"><section class="cdPage"><h1 class="h">Order more quotes</h1>
''' + buy + '''</section></sc-if>
<sc-if value="{{ acTabIsAccount }}" hint-placeholder-val="{{ false }}"><section class="cdPage"><h1 class="h">Your account</h1>
''' + account + '''</section></sc-if>
<footer class="cdFoot"><span>Sample data. No real sign-in, emails or payments.</span><span><a href="mailto:hello@wequote.com.au">hello@wequote.com.au</a><button onClick="{{ goLTerms }}">Terms</button><button onClick="{{ goLPrivacy }}">Privacy</button></span></footer>
</div>
</sc-if>
'''
    return head + dash + shell + home + trade + other + end


# ---------------------------------------------------------------- values the new screens need
VALUES = r"""
    // V9 client dashboard: progress as four named steps, plain-word status, and a feed of what WeQuote has done
    const cdNb = (t) => t.replace(/([A-Z]{1,2})-(\d)/g, '$1\u2011$2'); // drawing numbers stay on one line
    const cdDue = (txt) => { const m = /(\d{1,2}) ([A-Z][a-z]{2})/.exec(txt || ''); if (!m) return null; const now = new Date(), d = new Date(m[1] + ' ' + m[2] + ' ' + now.getFullYear()); now.setHours(0, 0, 0, 0); if (d - now < -200 * 864e5) d.setFullYear(d.getFullYear() + 1); if (d - now > 200 * 864e5) d.setFullYear(d.getFullYear() - 1); return Math.round((d - now) / 864e5); };
    // four named steps for every trade, with one building that goes up on the step we're at
    const cdArt = [['M3 39V28M41 39V28M3 31H41'], ['M4 39V21H28V39M4 30H28M12 21V39M20 21V39M35 39V8M39 39V8M35 39l4-6l-4-6l4-6l-4-6l4-7M6 8H46V12H42V8M37 1L6 8M37 1L46 8M35 8L37 1L39 8M14 8V14M11 14H17V17H11z'], ['M7 39V10L35 3V39z'], ['M7 39V10L35 3V39z']];
    const cdWin = [15, 22, 29].map((y) => [12, 19, 26].map((x) => 'M' + x + ' ' + y + 'h4v4h-4z').join('')).join('');
    const cdSteps = (t) => {
      const at = !t.invited ? 0 : t.phase < 4 ? 1 : t.phase === 4 ? 2 : 3, q = t.quotes + ' of ' + t.invited + ' quotes in';
      return [
        [at ? 'Scope approved' : t.scopeOk ? 'Scope approved' : 'Approve the scope', at ? 'By you' : t.scopeOk ? 'Going out next' : 'Waiting on you'],
        [at ? q : 'Quotes', at === 1 ? 'We’re chasing the rest' : at ? 'Closed ' + (t.closes || '').split(',')[0] : 'We ask, chase and call'],
        [['Compare', 'Compare', 'Comparing now', 'Compared'][at], 'Same scope, side by side'],
        [at === 3 ? 'Report ready' : 'Report', at === 3 ? 'Open it below' : 'You pick the subbie']
      ].map((x, i) => ({ t: x[0], s: x[1], c: (i < at || at === 3 ? 'ok' : i === at ? 'now' : 'to') + (i === at ? ' at a' + i : '') + (i === at && !t.scopeOk ? ' you' : ''), f: i < at ? 1 : i === at && i === 1 ? Math.max(.06, t.quotes / t.invited) : 0, o: i === at ? cdArt[i][0] : '', l: i === at && i > 1 ? cdWin : '' }));
    };
    const cdWhen = (t) => { const n = cdDue(t.closes); return n == null ? 'Deadline being confirmed' : n < 0 ? 'Closed ' + t.closes.split(',')[0] : n === 0 ? 'Due today' : n === 1 ? 'Due tomorrow' : 'Due ' + t.closes.split(',')[0] + ', in ' + n + ' days'; };
    const cdStage = (t) => { const pl = pillOf(t); if (!t.scopeOk) return ['Check the scope', '#C81A20']; if (pl[2] === '#C81A20') return pl.filter((x, i) => i !== 1); return [['Checking your deadline', 'Drafting the scope', 'Sent to subbies', 'Chasing the rest', 'Comparing quotes', 'Report ready'][t.phase], t.phase === 5 ? '#1F7A4D' : '#5E5E5A']; };
    const cdNum = (t) => { if (t.phase === 5) return ['Open the report', t.quotes + ' quotes compared']; if (!t.scopeOk) return ['Not sent yet', 'Waiting on your OK']; const w = cdWhen(t).split(', '); return [w[0], w[1] || '']; };
    const cdAll = []; projects.forEach((p, a) => p.trades.forEach((t, b) => cdAll.push({ p: p, t: t, open: openTrade(a, b) })));
    const cdAgo = (m) => { const n = cdDue(m); return n == null ? 0 : n; };
    const cdFeed = cdAll.reduce((l, x) => l.concat(x.t.msgs.filter((m) => m.who === 'wq').map((m) => ({ text: m.text, when: m.meta.split(/,| · /)[0], trade: x.t.name, open: x.open, n: /today/i.test(m.meta) ? 0 : cdAgo(m.meta) }))), []).sort((a, b) => b.n - a.n).slice(0, 5);
    const cdTot = (i) => cdAll.reduce((n, x) => n + x.t.ch[i], 0), cdPl = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
    const cdW = ['Nothing', 'One thing', 'Two things', 'Three things', 'Four things'][waiting.length] || waiting.length + ' things', cdN = cdNumT();
    function cdNumT() { return !T ? ['', ''] : T.phase === 5 ? [T.quotes + ' quotes', 'on the same scope'] : cdNum(T); }
    const cdTabGo = (k) => () => this.setState({ acTab: k, acProj: null, acTrade: null, acErr: '' }, () => { try { window.scrollTo(0, 0); } catch (e) {} });
    const cd = {
      cdCls: T && tab === 'projects' ? 'isT' : tab === 'projects' ? 'isH' : 'isP', cdHome: tab === 'projects' && !T, cdTrade: tab === 'projects' && !!T,
      cdNav: [['projects', 'Projects', waiting.length], ['buy', 'Order', 0], ['account', 'Account', 0]].map((x) => ({ label: x[1], n: x[2], has: x[2] > 0, cur: tab === x[0] ? 'page' : 'false', go: cdTabGo(x[0]) })),
      cdLine: waiting.length ? cdW + (waiting.length === 1 ? ' needs you.' : ' need you.') : inProg ? 'Nothing needs you today.' : 'Ready for the next one.',
      cdNeeds: waiting.map((w) => { const q = w.kind === 'Subbie question'; return { kind: q ? 'A subbie asked' : 'Before we send it out', say: q ? cdNb(w.sub) : 'Is this scope right?', title: w.title.replace(' · ', ', '), act: q ? 'Answer' : 'Check the scope', open: w.open }; }),
      cdSug: sug ? sug.key.split('|').map((id) => { const p = projects.find((x) => x.id === id); return p.name.replace(' · ', ', '); }).join(' and ') + ' look like the same job.' : '',
      cdProjects: rows.filter((r) => r.isHead).map((r) => { const pi2 = projects.findIndex((p) => p.id === r.id); return { name: r.name.replace(' · ', ', '), site: r.site + ', ' + r.id, chat: r.chat, isNew: r.chatNew, nNew: r.chatN, fv: r.fv, move: r.move, moveLabel: r.moveLabel, opts: r.opts,
        trades: projects[pi2].trades.map((t, ti2) => { const st = cdStage(t), n = cdNum(t); return { name: t.name, stage: st[0], fg: st[1], steps: cdSteps(t), big: n[0], small: n[1], open: openTrade(pi2, ti2) }; }) }; }),
      cdWork: cdTot(0) ? cdPl(cdTot(0), 'RFQ') + ', ' + cdPl(cdTot(2), 'reminder') + ' and ' + cdPl(cdTot(3), 'call') + ' so far. You made none of them.' : 'We’ll list every email, reminder and call here.',
      cdMsgs: T ? msgs.filter((m, i) => !(T.msgs[i].q && T.msgs[i].open)).reverse() : [], cdFeed: cdFeed, cdSteps: T ? cdSteps(T) : [], cdT: { big: cdN[0], small: cdN[1] },
      cdQ: qMsg ? cdNb(qMsg.text) : '', cdQBy: qMsg ? (qMsg.label || 'A subbie').replace(', asked', ' asked') + ', ' + qMsg.meta + '. They don’t see your name or details.' : '',
      cdReach: T ? (T.ch[0] ? cdPl(T.ch[0], 'subbie') + ' emailed, ' + cdPl(T.ch[2], 'reminder') + ' and ' + cdPl(T.ch[3], 'follow-up call') + '. Names and prices come in your report.' : 'Nothing has gone to subbies yet.') : ''
    };
"""

# sample dates move with today, so the demo never looks out of date (it was written as if today were Mon 14 Dec 2026)
DATES = r"""
  acShift(x) {
    const now = new Date(); now.setHours(0, 0, 0, 0);
    const base = new Date(2026, 11, 14), wk = Math.floor((now - base) / 6048e5), md = (now.getMonth() + 1) * 100 + now.getDate(), xmas = md >= 1221 || md <= 110;
    const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], W = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const one = (t) => t.replace(/\b((?:Mon|Tue|Wed|Thu|Fri|Sat|Sun) )?(\d{1,2}) (Nov|Dec)( 2026)?\b/g, (m, w, d, mo, y) => { const a = new Date(2026, mo === 'Nov' ? 10 : 11, +d), n = wk + (xmas ? (a > base ? 1 : -1) : 0); a.setDate(a.getDate() + n * 7); return (w ? W[a.getDay()] + ' ' : '') + a.getDate() + ' ' + M[a.getMonth()] + (y ? ' ' + a.getFullYear() : ''); });
    return JSON.parse(JSON.stringify(x), (k, v) => (typeof v === 'string' ? one(v) : v));
  }
"""
